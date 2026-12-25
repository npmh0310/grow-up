import { parseSyncCode } from "./syncCode";
import { sha } from "./syncServer";

/* What a request carries is never trusted: these read it, and answer null or "" for anything else. */

export const bodyOf = (request: Request): Promise<Record<string, unknown> | null> => request.json().catch(() => null);
export const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
/** The hash of the sender's own code in a goal or a pair. */
export const memberOf = (request: Request) => {
  const me = parseSyncCode(request.headers.get("x-member") ?? "");
  return me && sha(me);
};
