import { describe, expect, it } from "vitest";
import { assertModerationTransition } from "@/core/moderation";

const admin = { role: "admin" };
const guest = { role: "user" };

describe("moderation policy", () => {
  it("allows the expected transitions for an administrator", () => {
    expect(() => assertModerationTransition("pending", "approved", admin)).not.toThrow();
    expect(() => assertModerationTransition("pending", "rejected", admin)).not.toThrow();
    expect(() => assertModerationTransition("approved", "rejected", admin)).not.toThrow();
    expect(() => assertModerationTransition("rejected", "approved", admin)).not.toThrow();
  });

  it("refuses no-op and illogical transitions", () => {
    expect(() => assertModerationTransition("pending", "pending", admin)).toThrow();
    expect(() => assertModerationTransition("approved", "approved", admin)).toThrow();
  });

  it("refuses every transition for a non-administrator", () => {
    expect(() => assertModerationTransition("pending", "approved", guest)).toThrow(/admin/i);
  });

  it("refuses unknown states", () => {
    expect(() => assertModerationTransition("unknown" as never, "approved", admin)).toThrow();
  });
});
