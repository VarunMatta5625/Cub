import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSaver } from "./autosave";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(failures: number) {
  let text = "a";
  let left = failures;
  const written: string[] = [];
  const errors: boolean[] = [];
  const saver = createSaver({
    read: () => text,
    write: async (t) => {
      if (left-- > 0) throw new Error("database is locked");
      written.push(t);
    },
    onSaved: () => {},
    onError: (_e, giveUp) => errors.push(giveUp),
    maxRetries: 2,
    backoff: () => 100,
  });
  return { saver, written, errors, set: (t: string) => (text = t) };
}

describe("autosave", () => {
  it("is clean after a successful write", async () => {
    const s = setup(0);
    s.saver.touch(250);
    await vi.advanceTimersByTimeAsync(250);
    expect(s.written).toEqual(["a"]);
    expect(s.saver.dirty).toBe(false);
  });

  it("stays dirty when the write fails, and a later flush writes it", async () => {
    const s = setup(1);
    s.saver.touch(0);
    await s.saver.flush();
    expect(s.saver.dirty).toBe(true);
    expect(s.written).toEqual([]);
    await s.saver.flush();
    expect(s.saver.dirty).toBe(false);
    expect(s.written).toEqual(["a"]);
  });

  it("retries on its own", async () => {
    const s = setup(2);
    s.saver.touch(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(s.written).toEqual(["a"]);
    expect(s.saver.dirty).toBe(false);
  });

  it("gives up after the retries are used and stays dirty", async () => {
    const s = setup(99);
    s.saver.touch(0);
    await vi.advanceTimersByTimeAsync(5000);
    expect(s.errors).toEqual([false, false, true]);
    expect(s.saver.dirty).toBe(true);
  });

  it("keeps typing made during a save dirty", async () => {
    const s = setup(0);
    s.saver.touch(0);
    const p = s.saver.flush();
    s.set("ab");
    s.saver.touch(250);
    await p;
    expect(s.saver.dirty).toBe(true);
    await vi.advanceTimersByTimeAsync(250);
    expect(s.written).toEqual(["a", "ab"]);
    expect(s.saver.dirty).toBe(false);
  });
});
