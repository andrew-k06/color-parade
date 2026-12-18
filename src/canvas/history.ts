// Undo/redo over dirty-rect snapshots (PRD 8.8).
// Each entry stores before+after pixels for the modified rect.

import type { DirtyRect } from '../types'

export interface HistoryEntry {
  rect: DirtyRect
  before: ImageData
  after: ImageData
}

const MAX_STEPS = 25
const MAX_BYTES = 120 * 1024 * 1024

export class History {
  private undoStack: HistoryEntry[] = []
  private redoStack: HistoryEntry[] = []
  private bytes = 0

  private entryBytes(e: HistoryEntry): number {
    return e.before.data.byteLength + e.after.data.byteLength
  }

  push(entry: HistoryEntry) {
    this.undoStack.push(entry)
    this.bytes += this.entryBytes(entry)
    for (const e of this.redoStack) this.bytes -= this.entryBytes(e)
    this.redoStack = []
    while (this.undoStack.length > MAX_STEPS || (this.bytes > MAX_BYTES && this.undoStack.length > 1)) {
      const dropped = this.undoStack.shift()!
      this.bytes -= this.entryBytes(dropped)
    }
  }

  get canUndo() {
    return this.undoStack.length > 0
  }
  get canRedo() {
    return this.redoStack.length > 0
  }

  undo(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D): DirtyRect | null {
    const e = this.undoStack.pop()
    if (!e) return null
    ctx.putImageData(e.before, e.rect.x, e.rect.y)
    this.redoStack.push(e)
    return e.rect
  }

  redo(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D): DirtyRect | null {
    const e = this.redoStack.pop()
    if (!e) return null
    ctx.putImageData(e.after, e.rect.x, e.rect.y)
    this.undoStack.push(e)
    return e.rect
  }

  clear() {
    this.undoStack = []
    this.redoStack = []
    this.bytes = 0
  }

  /** test hook */
  get depth() {
    return this.undoStack.length
  }
}
