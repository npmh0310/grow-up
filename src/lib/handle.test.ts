import { expect, it } from "vitest";
import { parseHandle, suggestHandle } from "./handle";

it("reads a handle as typed, and refuses what could mislead or break", () => {
  expect([" @Lan.ChayBo ", "lan_2"].map(parseHandle)).toEqual(["lan.chaybo", "lan_2"]);
  for (const bad of ["ab", "lan đỗ", ".lan", "a".repeat(21), "Admin", "lan/x", "", null, 5]) expect(parseHandle(bad)).toBeNull();
});
it("suggests one from a Vietnamese name", () => {
  expect(["Lan Đỗ", "  Nguyễn Thị Ánh! ", "李"].map(suggestHandle)).toEqual(["lan.do", "nguyen.thi.anh", ""]);
});
