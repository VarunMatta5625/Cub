import { EditorSelection, EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { expect, it } from "vitest";
import { exitEmptyMarker } from "./commands";

function enter(doc: string) {
  let state = EditorState.create({ doc, selection: EditorSelection.single(doc.length) });
  const view = {
    get state() {
      return state;
    },
    dispatch(spec: Parameters<EditorState["update"]>[0]) {
      state = state.update(spec).state;
    },
  } as unknown as EditorView;
  return { handled: exitEmptyMarker(view), doc: state.doc.toString() };
}

it("leaves an empty quote or to-do on Enter", () => {
  expect(enter("a\n> ")).toEqual({ handled: true, doc: "a\n" });
  expect(enter("a\n- [ ] ")).toEqual({ handled: true, doc: "a\n" });
  expect(enter("a\n  * [x]")).toEqual({ handled: true, doc: "a\n" });
});

it("leaves lines with text to the normal Enter", () => {
  expect(exitEmptyMarker).toBeTypeOf("function");
  expect(enter("- [ ] buy milk").handled).toBe(false);
  expect(enter("- item").handled).toBe(false);
});
