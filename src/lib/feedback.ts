export const FEEDBACK_MAX = 2000;

/** Trims and checks a feedback body; returns the clean values or an error message to show. */
export function parseFeedback(input: unknown): { message: string; page: string } | { error: string } {
  const body = (input ?? {}) as { message?: unknown; page?: unknown };
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return { error: "Viết vài chữ góp ý trước khi gửi nhé." };
  if (message.length > FEEDBACK_MAX) return { error: `Góp ý tối đa ${FEEDBACK_MAX} ký tự.` };
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : "";
  return { message, page };
}
