import { expect, it } from "vitest";
import { noteToShow } from "./store";

it("keeps the open note while it is listed, unless a search wants its top result", () => {
  expect(noteToShow(["a", "b"], "b", false)).toBeNull();
  expect(noteToShow(["a", "b"], "b", true)).toBe("a");
  expect(noteToShow(["a", "b"], "z", false)).toBe("a");
  expect(noteToShow([], "b", true)).toBeNull();
});
