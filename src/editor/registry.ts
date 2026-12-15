// What other UI (inspector, export, rename-tag) needs from live editors: their text and a way to flush saves.

import { create } from "zustand";
import type { FormatId } from "./commands";
import type { Saver } from "./autosave";

interface Handle {
  getText: () => string;
  flush: () => Promise<void>;
  jump: (line: number) => void;
  /** Adds markdown as a paragraph of its own, after the line the cursor is on. */
  insert: (markdown: string) => void;
  /** Focus the editor and run a formatting command; false if it did not apply. */
  exec: (id: FormatId) => boolean;
  /** Inserts a LaTeX block at the cursor. */
  insertBlock: (info: string, body: string) => boolean;
  /** The LaTeX block under the cursor, if any. */
  blockAtCursor: () => { info: string; body: string } | null;
}

const editors = new Map<string, Handle>();

export const registerEditor = (noteId: string, h: Handle) => {
  editors.set(noteId, h);
  return () => {
    if (editors.get(noteId) === h) editors.delete(noteId);
  };
};
export const editorText = (noteId: string) => editors.get(noteId)?.getText();
/** Copies an open editor's text into the live store (only the inspector and focus bar read it). */
export const publishLive = (noteId: string) => {
  const t = editorText(noteId);
  if (t !== undefined) useLiveText.getState().set(noteId, t);
};
export const flushNote = (noteId: string) => editors.get(noteId)?.flush() ?? Promise.resolve();
export const flushAll = () => Promise.all([...editors.values(), ...[...unsaved.values()].map((u) => u.saver)].map((h) => h.flush())).then(() => {});

/** Text of a closed editor whose last save failed. It is retried, and handed to the next editor of that note. */
const unsaved = new Map<string, { text: string; saver: Saver }>();
export const keepUnsaved = (noteId: string, text: string, saver: Saver) => void unsaved.set(noteId, { text, saver });
export const dropUnsaved = (noteId: string, saver: Saver) => {
  if (unsaved.get(noteId)?.saver === saver) unsaved.delete(noteId);
};
/** Takes over a failed save: stops its retries and returns the text, or null when there is none. */
export const takeUnsaved = (noteId: string) => {
  const u = unsaved.get(noteId);
  if (!u) return null;
  unsaved.delete(noteId);
  u.saver.cancel();
  return u.text;
};
export const execFormat = (noteId: string, id: FormatId) => editors.get(noteId)?.exec(id) ?? false;
export const insertBlock = (noteId: string, info: string, body: string) => editors.get(noteId)?.insertBlock(info, body) ?? false;
export const blockAtCursor = (noteId: string) => editors.get(noteId)?.blockAtCursor() ?? null;
/** False when the note is not open in an editor. */
export const insertInto = (noteId: string, markdown: string) => {
  const h = editors.get(noteId);
  h?.insert(markdown);
  return !!h;
};
export const jumpTo = (noteId: string, line: number) => editors.get(noteId)?.jump(line);

/** Debounced live text per open note, for stats/outline in the inspector. */
export const useLiveText = create<{ text: Record<string, string>; set: (id: string, t: string) => void; drop: (id: string) => void }>((set) => ({
  text: {},
  set: (id, t) => set((s) => ({ text: { ...s.text, [id]: t } })),
  drop: (id) =>
    set((s) => {
      if (!(id in s.text)) return s;
      const { [id]: _gone, ...text } = s.text;
      return { text };
    }),
}));
