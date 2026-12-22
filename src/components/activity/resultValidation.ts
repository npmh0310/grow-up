export function validateResult(goalId: string, value: string, pace: string): string | null {
  const number = Number(value);
  if (!value.trim() || !Number.isFinite(number)) return "Nhập một số hợp lệ.";
  if (goalId === "g-run") {
    if (number <= 0 || number > 1000) return "Quãng đường cần lớn hơn 0 và không quá 1.000km.";
    if (!/^(?:[1-9]|[1-9]\d):[0-5]\d$/.test(pace.trim())) return "Nhập pace dạng phút:giây, ví dụ 6:30.";
  } else if (!Number.isInteger(number) || number < 0 || number > 240) return "Trang hiện tại cần là số nguyên từ 0 đến 240.";
  return null;
}
