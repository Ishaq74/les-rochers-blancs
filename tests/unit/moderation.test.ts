import { describe, expect, it } from "vitest";
import { createModerationPolicy } from "@/core/moderation";

const policy = createModerationPolicy();
const admin = { role: "admin" };
const guest = { role: "user" };

describe("moderation policy", () => {
  it("shows publicly only approved content", () => {
    expect(policy.isPubliclyVisible("pending")).toBe(false);
    expect(policy.isPubliclyVisible("approved")).toBe(true);
    expect(policy.isPubliclyVisible("rejected")).toBe(false);
  });

  it("allows the expected transitions for an administrator", () => {
    expect(policy.canTransition("pending", "approved", admin)).toBe(true);
    expect(policy.canTransition("pending", "rejected", admin)).toBe(true);
    expect(policy.canTransition("approved", "rejected", admin)).toBe(true);
    expect(policy.canTransition("rejected", "approved", admin)).toBe(true);
    expect(policy.canTransition("pending", "pending", admin)).toBe(false);
  });

  it("refuses every transition for a non-administrator", () => {
    expect(policy.canTransition("pending", "approved", guest)).toBe(false);
    expect(() => policy.assertTransition("pending", "approved", guest)).toThrow(/admin/i);
  });

  it("refuses unknown states", () => {
    expect(() => policy.canTransition("unknown" as never, "approved", admin)).toThrow();
  });

  it("keeps admin labels aligned with public visibility", () => {
    expect(policy.labelKey("pending")).toBe("pending");
    expect(policy.labelKey("approved")).toBe("approved");
    expect(policy.labelKey("rejected")).toBe("rejected");
    expect(policy.isPubliclyVisible(policy.labelKey("approved") as "approved")).toBe(true);
  });
});
