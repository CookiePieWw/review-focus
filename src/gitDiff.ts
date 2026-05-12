import * as cp from "child_process";

export interface Hunk {
  startLine: number;
  endLine: number;
}

export interface FileHunks {
  filePath: string;
  hunks: Hunk[];
}

function runGit(cmd: string, cwd: string): string {
  try {
    return cp.execSync(cmd, { cwd, encoding: "utf-8", maxBuffer: 10 * 1024 * 1024 });
  } catch {
    return "";
  }
}

function getDiffOutput(workspaceRoot: string): string {
  const unstaged = runGit("git diff -U0", workspaceRoot);
  if (unstaged.trim()) return unstaged;

  const staged = runGit("git diff --cached -U0", workspaceRoot);
  if (staged.trim()) return staged;

  return "";
}

export function parseGitDiff(workspaceRoot: string): FileHunks[] {
  const output = getDiffOutput(workspaceRoot);
  if (!output) return [];


  const files: FileHunks[] = [];
  let currentFile: FileHunks | null = null;

  for (const line of output.split("\n")) {
    const fileMatch = line.match(/^diff --git a\/.+ b\/(.+)$/);
    if (fileMatch) {
      if (currentFile && currentFile.hunks.length > 0) {
        files.push(currentFile);
      }
      currentFile = { filePath: fileMatch[1], hunks: [] };
      continue;
    }

    if (!currentFile) continue;

    const hunkMatch = line.match(
      /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/
    );
    if (hunkMatch) {
      const start = parseInt(hunkMatch[1], 10);
      const count = hunkMatch[2] !== undefined ? parseInt(hunkMatch[2], 10) : 1;

      if (count === 0) {
        // Pure deletion — point to the line where content was removed
        currentFile.hunks.push({ startLine: start, endLine: start });
      } else {
        currentFile.hunks.push({ startLine: start, endLine: start + count - 1 });
      }
    }
  }

  if (currentFile && currentFile.hunks.length > 0) {
    files.push(currentFile);
  }

  return files;
}
