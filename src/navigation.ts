import * as vscode from "vscode";
import * as path from "path";
import { Hunk } from "./gitDiff";

let lastNavigatedFile: string | undefined;

export async function navigateToHunk(
  workspaceRoot: string,
  filePath: string,
  hunk: Hunk
): Promise<void> {
  const absolutePath = path.join(workspaceRoot, filePath);
  const fileUri = vscode.Uri.file(absolutePath);

  if (lastNavigatedFile !== filePath) {
    try {
      await vscode.commands.executeCommand("git.openChange", fileUri);
    } catch {
      await vscode.commands.executeCommand(
        "vscode.open",
        fileUri
      );
    }
    lastNavigatedFile = filePath;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  const editor = vscode.window.activeTextEditor;
  if (editor) {
    const start = new vscode.Position(hunk.startLine - 1, 0);
    const end = new vscode.Position(hunk.endLine - 1, 0);
    const range = new vscode.Range(start, end);
    editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
    editor.selection = new vscode.Selection(start, start);
  }
}
