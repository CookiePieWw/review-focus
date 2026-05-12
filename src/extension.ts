import * as vscode from "vscode";
import { ReviewState } from "./reviewState";
import { navigateToHunk } from "./navigation";
import { writeStateFile, clearStateFile } from "./stateFile";

let state: ReviewState;
let statusBarItem: vscode.StatusBarItem;

function getWorkspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function updateStatusBar(): void {
  if (!state.isActive()) {
    statusBarItem.hide();
    return;
  }
  const progress = state.getProgress();
  statusBarItem.text = `$(git-compare) ${progress.currentIndex + 1}/${progress.totalHunks} hunks`;
  statusBarItem.tooltip = "Review Focus: navigating git changes";
  statusBarItem.show();
}

async function goToCurrentHunk(): Promise<void> {
  const workspaceRoot = getWorkspaceRoot();
  if (!workspaceRoot) return;

  const current = state.getCurrentHunk();
  if (!current) return;

  await navigateToHunk(workspaceRoot, current.filePath, current.hunk);
  writeStateFile(workspaceRoot, state);
  updateStatusBar();
}

export function activate(context: vscode.ExtensionContext) {
  state = new ReviewState();

  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100
  );
  context.subscriptions.push(statusBarItem);

  const nextCmd = vscode.commands.registerCommand(
    "reviewFocus.nextHunk",
    async () => {
      const workspaceRoot = getWorkspaceRoot();
      if (!workspaceRoot) {
        vscode.window.showWarningMessage("No workspace folder open.");
        return;
      }

      if (!state.isActive()) {
        const hasChanges = state.initialize(workspaceRoot);
        if (!hasChanges) {
          vscode.window.showInformationMessage(
            "Review Focus: no unstaged changes found."
          );
          return;
        }
      } else {
        state.next();
      }

      await goToCurrentHunk();
    }
  );

  const prevCmd = vscode.commands.registerCommand(
    "reviewFocus.prevHunk",
    async () => {
      const workspaceRoot = getWorkspaceRoot();
      if (!workspaceRoot) {
        vscode.window.showWarningMessage("No workspace folder open.");
        return;
      }

      if (!state.isActive()) {
        const hasChanges = state.initialize(workspaceRoot);
        if (!hasChanges) {
          vscode.window.showInformationMessage(
            "Review Focus: no unstaged changes found."
          );
          return;
        }
      } else {
        state.prev();
      }

      await goToCurrentHunk();
    }
  );

  context.subscriptions.push(nextCmd, prevCmd);
}

export function deactivate() {
  const workspaceRoot = getWorkspaceRoot();
  if (workspaceRoot) {
    clearStateFile(workspaceRoot);
  }
  statusBarItem?.dispose();
}
