// Share button and "ask others" links. Plain links only: no code, pixels or trackers from any social app.
import { icon } from "./icons";

const attr = (s: string) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const SHARE_SLOT = "<!--share-->";
// Private, one-person or thin pages never get a share button.
const NO_SHARE = /^\/(admin|my|account|search|find|api|f|verify|report|offline|research)(\/|$)/;
export const sharable = (path: string) => !NO_SHARE.test(path);

export type Share = { url: string; title: string; text: string; story: string };

const SITE_LINE = "I found a site that counts how things really turned out for people and pets. Has something happened to you? Add it, so the next person knows what to expect.";
// Must fit in one X post (280, less 24 for the link) even with the longest topic title. tests/share.test.mjs checks.
export function topicShareData(origin: string, topic: { t: string; ti: string }): Share {
  const title = topic.ti.trim().replace(/[.?!]+$/, "");
  return {
    url: `${origin}/t/${topic.t.split("/").map(encodeURIComponent).join("/")}?from=share`,
    title: `Has this happened to you? ${title}`,
    text: `Has this happened to you? ${title}. I found a site that counts how it turned out for real people. Can you answer a few quick questions so we can all learn from it?`,
    story: title,
  };
}
// A guide asks the same thing as its topic, but the link opens the guide.
export function guideShareData(origin: string, slug: string, topic: { t: string; ti: string }): Share {
  return { ...topicShareData(origin, topic), url: `${origin}/guides/${slug}?from=share` };
}
export function pageShareData(origin: string, path: string, title: string): Share {
  const url = origin + path;
  if (path === "/") return { url, title: "Ed's Ethical Data Source", text: SITE_LINE, story: "What happened to others when it happened to them?" };
  return { url, title: `${title} | Ed's Ethical Data Source`, text: SITE_LINE, story: title };
}
export function shareButton(s: Share, label = "Share", cls = ""): string {
  return `<button type="button" class="share-open${cls ? " " + cls : ""}" aria-haspopup="dialog" data-share-url="${attr(s.url)}" data-share-title="${attr(s.title)}" data-share-text="${attr(s.text)}" data-share-story="${attr(s.story)}">${icon("share-2")}<span>${attr(label)}</span></button>`;
}
// The small symbol-only button on a page's title line (Jordan, 22 Dec: no big tile on a line of its own).
export function shareIcon(s: Share): string {
  return shareButton(s, "Share", "share-icon").replace("<button ", '<button aria-label="Share this page" title="Share" ').replace(/<span>Share<\/span>/, "");
}
// Quiet version of askedBox for people who found the page on their own, so the questions aren't only at the bottom.
export function askLine(href: string): string {
  return `<p class="ask-line">Been through this? <a href="${attr(href)}">Answer a few questions</a></p>`;
}
// Bottom of a topic page and the page after a report: ask people who've been through it.
export function askOthers(s: Share, heading: string, line: string): string {
  return `<section class="ask-others" aria-labelledby="ask-title"><h2 id="ask-title" class="icon-heading">${icon("users")} ${attr(heading)}</h2><p>${attr(line)}</p><p>${shareButton(s, "Ask others", "share-main")}</p></section>`;
}
// Top of a topic page or guide opened from a shared link.
export function askedBox(s: Share, href = "#survey"): string {
  return `<section class="asked" aria-labelledby="asked-title"><h2 id="asked-title">Someone shared this with you</h2><p>Has it happened to you or someone you know? A few taps can help the next person.</p>
<p class="asked-go"><a class="btn" href="${attr(href)}">Yes, I'll answer</a> ${shareButton(s, "No, but I'll pass it on", "btn out")}</p></section>`;
}
