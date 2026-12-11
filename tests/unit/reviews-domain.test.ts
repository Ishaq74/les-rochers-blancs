import { describe, expect, it } from "vitest";
import {
  averageFrom100,
  canSubmitReview,
  validateRating,
} from "@/modules/reviews/domain";

describe("reviews domain", () => {
  it("accepts only ratings from 1 to 5", () => {
    expect(validateRating(1)).toBe(1);
    expect(validateRating(5)).toBe(5);
    expect(() => validateRating(0)).toThrow(/rating/i);
    expect(() => validateRating(6)).toThrow(/rating/i);
    expect(() => validateRating(2.5)).toThrow(/rating/i);
  });

  it("requires an authenticated account to submit a review", () => {
    expect(canSubmitReview(null)).toBe(false);
    expect(canSubmitReview({ id: "user-1" })).toBe(true);
  });

  it("computes the denormalised average from hundredths", () => {
    expect(averageFrom100([400, 500])).toEqual({ average100: 450, count: 2 });
    expect(averageFrom100([])).toEqual({ average100: 0, count: 0 });
  });
});
