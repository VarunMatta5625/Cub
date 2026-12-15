import { expect, it } from "vitest";
import { isAbandoned, markStarted, noteToShow } from "./store";

it("keeps the open note while it is listed, unless a search wants its top result", () => {
  expect(noteToShow(["a", "b"], "b", false)).toBeNull();
  expect(noteToShow(["a", "b"], "b", true)).toBe("a");
  expect(noteToShow(["a", "b"], "z", false)).toBe("a");
  expect(noteToShow([], "b", true)).toBeNull();
});

it("treats an empty note, or one holding only the tag added for it, as abandoned", () => {
  markStarted("n1", "\n\n#travel plans#");
  expect(isAbandoned("n1", "\n\n#travel plans#")).toBe(true);
  expect(isAbandoned("n1", "Trip\n\n#travel plans#")).toBe(false);
  expect(isAbandoned("n2", "\n\n#travel plans#")).toBe(false); // typed by hand: kept
  expect(isAbandoned("n2", "  \n")).toBe(true);
});
