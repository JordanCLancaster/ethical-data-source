// Short reports sent from the card inside an AI app (Jordan, 23 Dec: "click a couple responses or type something and then
// hit submit in the card itself", with one yes to the terms the first time, not on every card).
// OFF unless the app is named in CARD_REPORTS, like CARD_REPORTS="claude". While it's off the connector behaves exactly as the read-only version listed with Claude.
//  - A read makes no database write: the card gets a signed ticket (topic, app, time, random number).
//  - The report's id comes from the ticket, so sending the same ticket twice can't make two reports.
//  - The first report carries the consent and 18+ answers. The card then gets a signed receipt (wording version, month and a
//    random number, nothing about the person) to send next time, and each later report's consent record names that receipt. New wording makes the old receipt stop working, so it asks again.
//  - There is no "are you a person" check inside a card, so every card report waits in the review queue before it counts.
import { questionsFor, type Q } from "./survey";
import { VIA } from "./via";

export const CARD_CONSENT_VERSION = "card-consent-v1";
export const CARD_TEXT_MAX = 300;
const TICKET_MS = 24 * 3600 * 1000;
export type CardForm = {
  ticket: string; outcomes: [string, string][]; questions: { id: string; q: string; opts: [string, string][] }[]; textMax: number;
  consent: { version: string; lines: { b: string; t: string }[]; links: { label: string; url: string }[]; age: string; agree: string };
};
export type CardArgs = { ticket?: unknown; outcome?: unknown; answers?: unknown; text?: unknown; age_ok?: unknown; consent_ok?: unknown; receipt?: unknown };

const enc = new TextEncoder();
async function mac(secret: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const nonce = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Our own signing key, derived so that nothing signed here can pass as anything else signed with the server's secret. */
export const cardKey = (serverSecret: string) => mac(serverSecret, "eds-card-key-v1");

export async function makeTicket(secret: string, topic: string, via: string, now = Date.now()): Promise<string> {
  const body = `${topic}|${via}|${now}|${nonce()}`;
  return `${body}|${await mac(secret, `card-ticket:${body}`)}`;
}
// The private code comes from the ticket and our key, so if the answer gets lost on the way back, pressing Submit again can still show it.
const codeFrom = (hex: string) => (hex.match(/../g) ?? []).slice(0, 20).map((x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[parseInt(x, 16) % 32]).join("");
export async function readTicket(secret: string, ticket: unknown, now = Date.now()) {
  const p = (typeof ticket === "string" ? ticket : "").slice(0, 400).split("|");
  if (p.length !== 5) return null;
  const [topic, via, at, n, sig] = p;
  if (!same(await mac(secret, `card-ticket:${topic}|${via}|${at}|${n}`), sig)) return null;
  if (now - Number(at) > TICKET_MS || Number(at) > now + 60_000) return null;
  return { topic, via, at: Number(at), code: codeFrom(await mac(secret, `card-code:${n}`)), consentId: (await mac(secret, `card-consent-id:${n}`)).slice(0, 32), id: `C${(await mac(secret, `card-report:${n}`)).slice(0, 25).toUpperCase()}` };
}
export async function makeReceipt(secret: string, month: string, id = nonce()): Promise<string> {
  const body = `${CARD_CONSENT_VERSION}.${month}.${id}`;
  return `${body}.${await mac(secret, `card-consent:${body}`)}`;
}
export async function readReceipt(secret: string, receipt: unknown): Promise<{ month: string; id: string } | null> {
  const [v, month, id, sig] = (typeof receipt === "string" ? receipt : "").slice(0, 200).split(".");
  if (v !== CARD_CONSENT_VERSION || !/^\d{4}-\d{2}$/.test(month ?? "") || !/^[0-9a-f]{32}$/.test(id ?? "")) return null;
  return same(await mac(secret, `card-consent:${v}.${month}.${id}`), sig ?? "") ? { month, id } : null;
}

/** At most two questions: the ones that decide which cases are alike, and only short ones, so the form stays a few taps. */
export const cardQuestions = (topic: string, lane: string): Q[] => questionsFor(topic, lane).qs.filter((q) => q.key && q.opts.length <= 7).sort((a, b) => a.key! - b.key!).slice(0, 2);

export function cardConsent(via: string, days: number, origin: string): CardForm["consent"] {
  const app = VIA[via] && via !== "ai-app" ? VIA[via] : "this AI app";
  return {
    version: CARD_CONSENT_VERSION,
    lines: [
      { b: "What we keep:", t: "this report, including any health details in it, and which app it came from. Please leave out names, phone numbers and addresses. We remove any we spot." },
      { b: "Who else sees it:", t: `you're sending this through ${app}, so the company that runs it can see it too, and the private code we give you, under its own rules. For a more private report, use our website.` },
      { b: "How we use it:", t: "we count it in public summaries. We never publish your report itself." },
      { b: "Dangerous drugs:", t: "if one is reported, such as street fentanyl, we may tell public health and safety agencies the drug, area and outcome. We never say who you are." },
      { b: "If you change your mind:", t: `delete it any time with the private code you get after sending. It's hidden straight away and erased after ${days} days. Backup copies can take up to six months to clear. Summaries already published stay up.` },
      { b: "Not advice:", t: "reports come from the public and may be wrong. This isn't medical, veterinary or legal advice." },
      { b: "Next time:", t: "this yes also covers reports you send from this card later, until we change this wording. To remember it, the card keeps a random number that is saved with each report you send from it." },
    ],
    links: [{ label: "Terms", url: `${origin}/terms` }, { label: "Privacy Policy", url: `${origin}/privacy` }, { label: "Consent and your data", url: `${origin}/consent` }],
    age: "I'm 18 or older.", agree: "I agree to this whole statement.",
  };
}

async function consentOf(secret: string, sent: unknown, old: { month: string; id: string } | null, month: string, id: string) {
  if (old) return { consent: "receipt" as const, receipt: String(sent), consentMonth: old.month, consentId: old.id };
  return { consent: "given" as const, receipt: await makeReceipt(secret, month, id), consentMonth: month, consentId: id };
}
export type CardCheck = { ok: false; error: string } | { ok: true; topic: string; via: string; id: string; code: string; outcome: string; answers: Record<string, string>; text: string; consent: "given" | "receipt"; receipt: string; consentMonth: string; consentId: string };
/** Everything the server needs to believe before it saves a card report. */
export async function checkCard(secret: string, args: CardArgs, lane: (topic: string) => Promise<string | null>, outcomes: string[], month: string): Promise<CardCheck> {
  const no = (error: string): CardCheck => ({ ok: false, error });
  const t = await readTicket(secret, args.ticket);
  if (!t) return no("This form has expired. Ask about the topic again to get a new one. Nothing was saved.");
  const l = await lane(t.topic);
  if (!l) return no("That topic isn't available any more. Nothing was saved.");
  const outcome = typeof args.outcome === "string" ? args.outcome : "";
  if (!outcomes.includes(outcome)) return no("Please say how it turned out. Nothing was saved.");
  const given = args.answers && typeof args.answers === "object" ? args.answers as Record<string, unknown> : {};
  const answers: Record<string, string> = {};
  for (const q of cardQuestions(t.topic, l)) {
    const v = Object.hasOwn(given, q.id) ? given[q.id] : undefined;
    if (v === undefined || v === "") continue; // optional
    if (typeof v !== "string" || !q.opts.some(([k]) => k === v)) return no(`Please pick one of the answers for "${q.q}" Nothing was saved.`);
    answers[q.id] = v;
  }
  const old = await readReceipt(secret, args.receipt);
  if (!old && (args.age_ok !== true || args.consent_ok !== true)) return no("Please tick both boxes: that you're 18 or older, and that you agree to the statement. Nothing was saved.");
  return { ok: true, topic: t.topic, via: t.via, id: t.id, code: t.code, outcome, answers, text: typeof args.text === "string" ? args.text.slice(0, CARD_TEXT_MAX).trim() : "", ...await consentOf(secret, args.receipt, old, month, t.consentId) };
}
