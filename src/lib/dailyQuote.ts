import { vietnamDate } from "./dates";

export interface Quote { text: string; from: string }

// Reviewed by hand: proverbs, and lines traceable to a work by the named author. Translations are ours.
// shortcut: 30 lines, so one repeats each month; add more here when that shows.
const foreign: Quote[] = [
  { text: "Hành trình ngàn dặm bắt đầu từ một bước chân", from: "Lão Tử" },
  { text: "Bảy lần ngã, tám lần đứng dậy", from: "Tục ngữ Nhật Bản" },
  { text: "Điều cản đường lại trở thành con đường", from: "Marcus Aurelius" },
  { text: "Bắt đầu là đã xong một nửa", from: "Tục ngữ Hàn Quốc" },
  { text: "Giọt nước rồi cũng làm mòn đá", from: "Ovid" },
  { text: "Từng chút một, chim xây nên tổ", from: "Tục ngữ Pháp" },
  { text: "Không biết mình về bến nào, chẳng ngọn gió nào là thuận", from: "Seneca" },
  { text: "Mắt thì sợ, tay cứ làm", from: "Tục ngữ Nga" },
  { text: "Không góp từng bước nhỏ, chẳng thể đi ngàn dặm", from: "Tuân Tử" },
  { text: "Bụi gom lâu ngày cũng thành núi", from: "Tục ngữ Nhật Bản" },
  { text: "Đường thành hình khi ta bước đi", from: "Antonio Machado" },
  { text: "Đi chậm thì đi khỏe, và đi được xa", from: "Tục ngữ Ý" },
  { text: "Vận may đứng về phía người dám làm", from: "Virgil" },
  { text: "Từng giọt, từng giọt, rồi thành hồ", from: "Tục ngữ Thổ Nhĩ Kỳ" },
  { text: "Việc khó vì ta không dám, chứ không phải không dám vì việc khó", from: "Seneca" },
  { text: "Luyện tập làm nên bậc thầy", from: "Tục ngữ Đức" },
  { text: "Nhát rìu nhỏ cũng hạ được cây sồi lớn", from: "Benjamin Franklin" },
  { text: "Ngồi trên đá lạnh ba năm, đá cũng ấm", from: "Tục ngữ Nhật Bản" },
  { text: "Thành Rome không xây trong một ngày", from: "Tục ngữ phương Tây" },
  { text: "Góp từng chút một, rồi cũng đầy bát", from: "Tục ngữ Swahili" },
];
const vietnamese: Quote[] = [
  "Có chí thì nên",
  "Chân cứng đá mềm",
  "Chớ thấy sóng cả mà ngã tay chèo",
  "Có công mài sắt, có ngày nên kim",
  "Có đi mới đến, có học mới hay",
  "Dao có mài mới sắc, người có học mới khôn",
  "Đi một ngày đàng, học một sàng khôn",
  "Kiến tha lâu cũng đầy tổ",
  "Học phải đi đôi với hành",
  "Thất bại là mẹ thành công",
].map((text) => ({ text, from: "Tục ngữ Việt Nam" }));

/** Two from abroad, then one Vietnamese. */
export const quotes = vietnamese.flatMap((quote, i) => [foreign[i * 2], foreign[i * 2 + 1], quote]);

/** Same quote all day in Vietnam time, the next one the day after. */
export function dailyQuote(date = new Date()): Quote {
  const day = Math.floor(Date.parse(`${vietnamDate(date)}T00:00:00Z`) / 86_400_000);
  return quotes[(day + 1) % quotes.length];
}
