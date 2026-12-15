import { expect, it } from "vitest";
import { rankByTitle } from "./quickOpen";

const titles = (q: string, ...t: string[]) => rankByTitle(t.map((title) => ({ title })), q).map((n) => n.title);

it("puts title matches before notes that only mention the words, keeping the order within each", () => {
  expect(titles("atlas", "Welcome", "Notes on Atlas", "Atlas", "Atlas plan", "Other")).toEqual(["Atlas", "Atlas plan", "Notes on Atlas", "Welcome", "Other"]);
});

it("leaves the order alone when nothing is typed", () => {
  expect(titles("  ", "b", "a")).toEqual(["b", "a"]);
});
