import { expect, it } from "vitest";
import { splitHits } from "./format";

it("splits a snippet at the hit marks and ignores the break before image text", () => {
  expect(splitHits("a \u{e000}Capture\u{e001} b")).toEqual([
    { hit: false, text: "a " },
    { hit: true, text: "Capture" },
    { hit: false, text: " b" },
  ]);
  expect(splitHits("x \x01Search\n\u{e000}Capture\u{e001}").map((p) => p.hit)).toEqual([false, true, false]);
});
