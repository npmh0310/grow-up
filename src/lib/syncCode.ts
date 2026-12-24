// No I, L, O or U: they are misread when copied by hand.
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** 24 letters, 120 random bits. Whoever has it can read and change the data. */
export const newSyncCode = () => [...crypto.getRandomValues(new Uint8Array(24))].map((byte) => LETTERS[byte % 32]).join("");
export const showSyncCode = (code: string) => code.match(/.{1,4}/g)!.join("-");
/** What someone typed or pasted as a code, or null. */
export function parseSyncCode(text: string) {
  const code = text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-HJKMNP-TV-Z]{24}$/.test(code) ? code : null;
}
