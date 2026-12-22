// Building a map's rows by painting rectangles, so a layout reads as what it is rather than as a wall of letters.

export class Painter {
  private readonly grid: string[][]
  constructor(readonly w: number, readonly h: number, fill: string) {
    this.grid = Array.from({ length: h }, () => Array.from({ length: w }, () => fill))
  }
  rect(x: number, y: number, w: number, h: number, ch: string): this {
    for (let j = y; j < y + h; j++) { const row = this.grid[j]; if (row) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) row[i] = ch }
    return this
  }
  set(x: number, y: number, ch: string): this {
    return this.rect(x, y, 1, 1, ch)
  }
  /** A row of characters starting at (x, y). */
  text(x: number, y: number, s: string): this {
    ;[...s].forEach((ch, i) => this.set(x + i, y, ch))
    return this
  }
  rows(): string[] {
    return this.grid.map((r) => r.join(''))
  }
}
