import { describe, expect, it } from "vitest";
import { FEEDBACK_MAX, parseFeedback } from "./feedback";

describe("parseFeedback", () => {
  it("trims the message and keeps the page", () => {
    expect(parseFeedback({ message: "  hay quá ", page: "/preview/today" })).toEqual({ message: "hay quá", page: "/preview/today" });
  });
  it("rejects empty, missing and too-long messages", () => {
    expect(parseFeedback({ message: "   " })).toHaveProperty("error");
    expect(parseFeedback(null)).toHaveProperty("error");
    expect(parseFeedback({ message: "a".repeat(FEEDBACK_MAX + 1) })).toHaveProperty("error");
  });
});
