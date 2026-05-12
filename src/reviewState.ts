import { FileHunks, Hunk, parseGitDiff } from "./gitDiff";

export class ReviewState {
  private files: FileHunks[] = [];
  private fileIndex = 0;
  private hunkIndex = 0;
  private initialized = false;

  initialize(workspaceRoot: string): boolean {
    this.files = parseGitDiff(workspaceRoot);
    this.fileIndex = 0;
    this.hunkIndex = 0;
    this.initialized = this.files.length > 0;
    return this.initialized;
  }

  isActive(): boolean {
    return this.initialized && this.files.length > 0;
  }

  getCurrentHunk(): { filePath: string; hunk: Hunk } | null {
    if (!this.isActive()) return null;
    const file = this.files[this.fileIndex];
    return { filePath: file.filePath, hunk: file.hunks[this.hunkIndex] };
  }

  next(): void {
    if (!this.isActive()) return;
    this.hunkIndex++;
    if (this.hunkIndex >= this.files[this.fileIndex].hunks.length) {
      this.hunkIndex = 0;
      this.fileIndex++;
      if (this.fileIndex >= this.files.length) {
        this.fileIndex = 0;
      }
    }
  }

  prev(): void {
    if (!this.isActive()) return;
    this.hunkIndex--;
    if (this.hunkIndex < 0) {
      this.fileIndex--;
      if (this.fileIndex < 0) {
        this.fileIndex = this.files.length - 1;
      }
      this.hunkIndex = this.files[this.fileIndex].hunks.length - 1;
    }
  }

  getProgress(): { currentIndex: number; totalHunks: number } {
    let currentIndex = 0;
    for (let i = 0; i < this.fileIndex; i++) {
      currentIndex += this.files[i].hunks.length;
    }
    currentIndex += this.hunkIndex;

    let totalHunks = 0;
    for (const file of this.files) {
      totalHunks += file.hunks.length;
    }

    return { currentIndex, totalHunks };
  }

  getAllFiles(): string[] {
    return this.files.map((f) => f.filePath);
  }
}
