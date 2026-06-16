import type { PRDiff } from "@greenci/types";

export function estimateComputeMinutes(diff: PRDiff): number {
  let minutes = 2;
  minutes += Math.ceil(diff.filesChanged / 10);
  minutes += diff.hasDependencyChanges ? 3 : 0;
  minutes += Math.ceil(diff.linesChanged / 500);
  return Math.min(minutes, 30);
}

export function isDependencyFile(filename: string): boolean {
  return [
    "package.json",
    "pnpm-lock.yaml",
    "package-lock.json",
    "yarn.lock",
    "requirements.txt",
    "pyproject.toml",
    "poetry.lock",
    "Cargo.toml",
    "Cargo.lock",
    "go.mod",
    "go.sum",
  ].some((dependencyFile) => filename.endsWith(dependencyFile));
}
