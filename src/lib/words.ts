/* Words the app does not carry between people, and why someone may report what they read. */

/** Why a post, a person or a message is reported; the id is what the server keeps. */
export const REASONS = [
  { id: "tuc", label: "Từ tục, xúc phạm" },
  { id: "quay-roi", label: "Quấy rối, đe dọa" },
  { id: "khong-hop", label: "Nội dung không phù hợp" },
  { id: "spam", label: "Spam, quảng cáo" },
] as const;

export const RUDE_REPLY = "Có từ chưa phù hợp. Bạn viết lại nhẹ nhàng hơn nhé.";

// Whole words only, and with their tone marks: "đĩa", "buổi", "đeo" and "cạc" are fine. Mild words ("ngu", "cứt") are left out on purpose.
// shortcut: no spellings without marks or with dots between letters, grow the list when people get around it.
const RUDE = [
  "đụ", "địt", "đéo", "lồn", "cặc", "buồi", "đĩ", "khốn nạn", "đm", "đmm", "đkm", "dcm", "dmm", "dkm", "cmm", "clm", "vcl", "vkl",
  "fuck[a-z]*", "shit[a-z]*", "bitch[a-z]*", "asshole", "bastard", "cunt", "slut", "whore", "pussy", "wanker", "faggot", "retard(?:ed)?", "nigg(?:er|a)s?",
];
const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${RUDE.join("|")})(?![\\p{L}\\p{N}])`, "u");

/** Whether `text` holds a rude word. */
export const isRude = (text: string) => pattern.test(text.normalize("NFC").toLowerCase());
