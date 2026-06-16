import crypto from "node:crypto";
import { Octokit } from "@octokit/rest";

export function getOctokit(): Octokit {
  return new Octokit({ auth: process.env.GITHUB_TOKEN });
}

export function verifyGitHubSignature(rawBody: Buffer, signatureHeader?: string): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return true;
  }
  if (!signatureHeader?.startsWith("sha256=")) {
    return false;
  }
  const expected = `sha256=${crypto.createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  const actualBuffer = Buffer.from(signatureHeader);
  const expectedBuffer = Buffer.from(expected);
  return (
    actualBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  );
}
