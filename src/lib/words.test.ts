import { describe, expect, it } from "vitest";
import { isRude } from "./words";

describe("isRude", () => {
  it("finds rude words in Vietnamese and English, in any case and inside a sentence", () => {
    for (const text of ["Địt mẹ mày", "ĐÉO biết", "mày là đồ khốn nạn", "đm, chán quá", "what the FUCK", "you are a bitch!", "shitty day", "con đĩ"]) expect(isRude(text), text).toBe(true);
  });
  it("lets ordinary sentences through, also those that contain a rude word's letters", () => {
    for (const text of ["Chạy 4km, mệt quá", "buổi sáng đi ngủ sớm", "đủ rồi, đeo kính vào", "một cái đĩa", "mua cạc đồ họa", "class assassin Scunthorpe", "Dick Whittington", "xong hết, đụng vào là hỏng", ""]) expect(isRude(text), text).toBe(false);
  });
});
