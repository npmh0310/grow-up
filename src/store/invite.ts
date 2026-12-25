import { parseHandle } from "@/lib/handle";
import { parseSyncCode } from "@/lib/syncCode";
import type { AppState } from "./model";

/** The word before the code in a link, and the page that opens it: a goal to do together, or a friend's streak. */
const PAGE = { moi: "/nam-nay", ban: "/ban-be" };
export type InviteKind = keyof typeof PAGE;

/** The code in a pasted invitation, link or bare code. */
export const parseInvite = (kind: InviteKind, text: string) => parseSyncCode(text.match(new RegExp(`${kind}=([^\\s&]+)`))?.[1] ?? text);
/** After "#", so the code never reaches server logs. */
export const inviteLink = (kind: InviteKind, code: string) => `${location.origin}${PAGE[kind]}#${kind}=${code}`;
/** Opens the search for this person. */
export const findLink = (handle: string) => `${location.origin}/ban-be#tim=${handle}`;
export const parseFindLink = (hash: string) => parseHandle(hash.match(/^#tim=([^&]+)/)?.[1]);
/** The name friends already see, so it is asked for once. */
export const myName = (state: AppState) => state.friends.at(-1)?.name ?? state.goals.find((goal) => goal.together)?.together?.name ?? "";
