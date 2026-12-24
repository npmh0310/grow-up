import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { newSyncCode } from "@/lib/syncCode";
import { GET, POST } from "./route";

const left = vi.hoisted(() => ({ turns: 1 }));
const create = vi.hoisted(() => vi.fn());
vi.mock("@neondatabase/serverless", () => ({ neon: () => async (parts: TemplateStringsArray) => parts[0].includes("api_use") || (parts[0].startsWith("insert") && left.turns-- > 0) ? [{ count: 1 }] : [] }));
vi.mock("@anthropic-ai/sdk", () => ({ default: class { static APIError = class extends Error {}; beta = { messages: { create } }; } }));

const ask = (body: unknown, code = newSyncCode()) => POST(new Request("http://x", { method: "POST", headers: { authorization: `Bearer ${code}` }, body: JSON.stringify(body) }));
const answers = (text: string, stop_reason = "end_turn") => create.mockResolvedValueOnce({ stop_reason, content: [{ type: "text", text }] });
beforeEach(() => { left.turns = 1; create.mockReset(); vi.stubEnv("DATABASE_URL", "x"); vi.stubEnv("ANTHROPIC_API_KEY", "x"); });
afterEach(() => vi.unstubAllEnvs());

it("is off without a key", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  expect((await ask({ title: "Chạy 10km" })).status).toBe(503);
  expect(await (await GET(new Request("http://x", { headers: { authorization: `Bearer ${newSyncCode()}` } }))).json()).toEqual({ on: false });
});
it("sends only the name and reason, and returns at most five clean tasks", async () => {
  answers(JSON.stringify({ tasks: ["Mua giày", " Mua giày ", "", "A", "B", "C", "D", "E"] }));
  const response = await ask({ title: "Chạy 10km", why: "Khỏe", tasks: ["riêng tư"] });
  expect(await response.json()).toEqual({ tasks: ["Mua giày", "A", "B", "C", "D"] });
  expect(create.mock.calls[0][0].messages).toEqual([{ role: "user", content: JSON.stringify({ title: "Chạy 10km", why: "Khỏe" }) }]);
});
it("never calls the model without a code, a name or a turn left", async () => {
  expect([(await ask({ title: "x" }, "sai")).status, (await ask({ title: " " })).status]).toEqual([401, 400]);
  left.turns = 0;
  expect((await ask({ title: "x" })).status).toBe(429);
  expect(create).not.toHaveBeenCalled();
});
it("refusals, cut-off answers and errors become a message", async () => {
  left.turns = 3;
  vi.spyOn(console, "error").mockImplementation(() => {});
  answers("", "refusal"); expect((await ask({ title: "x" })).status).toBe(422);
  answers('{"tasks":["a'); expect((await ask({ title: "x" })).status).toBe(502);
  create.mockRejectedValueOnce(new Error("down")); expect((await ask({ title: "x" })).status).toBe(502);
});
