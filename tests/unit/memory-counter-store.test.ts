import { describe, expect, it } from "vitest";
import { createMemoryCounterStore } from "../fakes/memory-counter-store";

describe("memory counter store", () => {
  it("counts attempts inside the window and resets after it", () => {
    const store = createMemoryCounterStore();
    const now = 1_000;

    expect(store.hit("192.0.2.1", now, 100)).toBe(1);
    expect(store.hit("192.0.2.1", now + 10, 100)).toBe(2);
    expect(store.hit("192.0.2.1", now + 101, 100)).toBe(1);
  });

  it("keeps separate keys independent", () => {
    const store = createMemoryCounterStore();

    expect(store.hit("a", 0, 60)).toBe(1);
    expect(store.hit("b", 0, 60)).toBe(1);
  });
});
