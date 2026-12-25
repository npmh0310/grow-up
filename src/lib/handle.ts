/* The name people are found by: "@lan.chaybo". */

const RESERVED = ["admin", "grow.up", "growup", "grow_up", "ginger", "hotro", "support"];

/** What someone typed as a handle, with or without "@", or null. */
export function parseHandle(value: unknown) {
  const handle = typeof value === "string" ? value.trim().replace(/^@/, "").toLowerCase() : "";
  return /^[a-z0-9][a-z0-9._]{2,19}$/.test(handle) && !RESERVED.includes(handle) ? handle : null;
}
/** A first guess from a Vietnamese name: "Lan Đỗ" gives "lan.do". */
export const suggestHandle = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 20);
