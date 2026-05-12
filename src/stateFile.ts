import * as fs from "fs";
import * as path from "path";
import { ReviewState } from "./reviewState";

export function writeStateFile(
  workspaceRoot: string,
  state: ReviewState
): void {
  const dir = path.join(workspaceRoot, ".vscode");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const current = state.getCurrentHunk();
  const progress = state.getProgress();

  const data = {
    active: state.isActive(),
    timestamp: new Date().toISOString(),
    currentFile: current?.filePath ?? null,
    currentHunk: current
      ? { startLine: current.hunk.startLine, endLine: current.hunk.endLine }
      : null,
    progress: {
      currentIndex: progress.currentIndex,
      totalHunks: progress.totalHunks,
    },
    allFiles: state.getAllFiles(),
  };

  fs.writeFileSync(
    path.join(dir, "review-focus.json"),
    JSON.stringify(data, null, 2)
  );
}

export function clearStateFile(workspaceRoot: string): void {
  const filePath = path.join(workspaceRoot, ".vscode", "review-focus.json");
  if (fs.existsSync(filePath)) {
    const data = { active: false, timestamp: new Date().toISOString() };
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }
}
