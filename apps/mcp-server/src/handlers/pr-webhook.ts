import type { Request, Response } from "express";
import { logBuildEvent } from "@greenci/mongodb";
import type { PRDiff } from "@greenci/types";
import { getOctokit, verifyGitHubSignature } from "../utils/github.js";
import { estimateComputeMinutes, isDependencyFile } from "../utils/diff.js";
import { formatRoutingComment, routeBuild } from "../services/router.js";

interface PullRequestPayload {
  action: string;
  repository: {
    name: string;
    full_name: string;
    owner: { login: string };
  };
  pull_request: {
    number: number;
    title: string;
    html_url: string;
    head: { ref: string; sha: string; repo: { full_name: string } | null };
    base: { ref: string };
  };
  organization?: { login: string };
}

async function analyzePullRequestDiff(owner: string, repo: string, pullNumber: number): Promise<PRDiff> {
  const octokit = getOctokit();
  const files = await octokit.paginate(octokit.pulls.listFiles, {
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });
  const linesAdded = files.reduce((sum, file) => sum + file.additions, 0);
  const linesDeleted = files.reduce((sum, file) => sum + file.deletions, 0);
  return {
    filesChanged: files.length,
    linesAdded,
    linesDeleted,
    linesChanged: linesAdded + linesDeleted,
    hasDependencyChanges: files.some((file) => isDependencyFile(file.filename)),
  };
}

async function annotateWorkflow(
  owner: string,
  repo: string,
  branch: string,
  region: string,
  carbon: number,
): Promise<void> {
  const octokit = getOctokit();
  const tree = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: branch,
    recursive: "true",
  });
  const workflowFiles = tree.data.tree.filter(
    (item) =>
      item.type === "blob" &&
      item.path?.startsWith(".github/workflows/") &&
      /\.(ya?ml)$/.test(item.path),
  );

  for (const file of workflowFiles.slice(0, 1)) {
    if (!file.path) {
      continue;
    }
    const current = await octokit.repos.getContent({ owner, repo, path: file.path, ref: branch });
    if (!("content" in current.data) || Array.isArray(current.data)) {
      continue;
    }
    const decoded = Buffer.from(current.data.content, "base64").toString("utf8");
    if (decoded.includes("# GreenCI: routed to")) {
      continue;
    }
    const next = decoded.replace(
      /^(\s*)runs-on:\s*(.+)$/m,
      `$1# GreenCI: routed to ${region} (${carbon} gCO₂/kWh)\n$1runs-on: $2`,
    );
    if (next === decoded) {
      continue;
    }
    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path: file.path,
      message: `Annotate workflow with GreenCI carbon route`,
      content: Buffer.from(next).toString("base64"),
      branch,
      sha: current.data.sha,
    });
  }
}

export async function handleGitHubWebhook(req: Request, res: Response): Promise<void> {
  const signature = req.header("x-hub-signature-256");
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  if (!verifyGitHubSignature(rawBody, signature)) {
    res.status(401).json({ error: "Invalid webhook signature" });
    return;
  }

  const payload = JSON.parse(rawBody.toString("utf8")) as PullRequestPayload;
  if (!payload.pull_request || !["opened", "synchronize"].includes(payload.action)) {
    res.json({ ok: true, ignored: true });
    return;
  }

  const owner = payload.repository.owner.login;
  const repo = payload.repository.name;
  const pullNumber = payload.pull_request.number;
  const diff = await analyzePullRequestDiff(owner, repo, pullNumber);
  const estimatedMinutes = estimateComputeMinutes(diff);
  const { rankings, chosen, defaultRegion, saving } = await routeBuild("aws", estimatedMinutes);
  const defaultCarbon = rankings.find((region) => region.regionId === defaultRegion)?.carbonIntensity ?? saving.defaultIntensity;

  await annotateWorkflow(owner, repo, payload.pull_request.head.ref, chosen.regionId, chosen.carbonIntensity);

  const comment = formatRoutingComment({
    chosenRegion: chosen.regionId,
    chosenCarbon: chosen.carbonIntensity,
    defaultRegion,
    defaultCarbon,
    carbonSavedKg: saving.carbonSavedKg,
    milesSavedEquiv: saving.milesSavedEquiv,
    rankings,
  });

  const octokit = getOctokit();
  await octokit.issues.createComment({
    owner,
    repo,
    issue_number: pullNumber,
    body: comment,
  });

  await logBuildEvent({
    repoOwner: owner,
    repoName: repo,
    prNumber: pullNumber,
    prTitle: payload.pull_request.title,
    prUrl: payload.pull_request.html_url,
    commitSha: payload.pull_request.head.sha,
    defaultRegion,
    chosenRegion: chosen.regionId,
    defaultCarbon,
    chosenCarbon: chosen.carbonIntensity,
    carbonSavedKg: saving.carbonSavedKg,
    milesSavedEquiv: saving.milesSavedEquiv,
    estimatedMinutes,
    orgId: payload.organization?.login ?? "org_demo",
  });

  res.json({
    ok: true,
    estimatedMinutes,
    chosenRegion: chosen.regionId,
    carbonSavedKg: saving.carbonSavedKg,
  });
}
