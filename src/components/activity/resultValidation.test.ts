import { describe, expect, it } from "vitest";
import { validateResult } from "./resultValidation";
describe("Measured results", () => {
  it("rejects nonfinite, negative and malformed run results", () => {
    for (const [distance, pace] of [["", "6:00"], ["Infinity", "6:00"], ["-1", "6:00"], ["3", "6:99"], ["3", "0:00"]]) expect(validateResult("g-run", distance, pace)).not.toBeNull();
    expect(validateResult("g-run", "3.5", "6:30")).toBeNull();
    expect(validateResult("g-read", "12.5", "")).not.toBeNull();
    expect(validateResult("g-read", "240", "")).toBeNull();
  });
});
