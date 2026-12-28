// Who is a "visitor" for the view count (spec P6). Nothing here is ever stored raw: the IP and the user agent go into
// an HMAC whose key is derived from the app secret and the UTC day, so the same reader maps to the same key for one
// day only, and a key from one day cannot be linked to the next. Old keys are deleted after a day (store.ts).
import { createHmac } from "node:crypto";

/** The UTC calendar day, YYYY-MM-DD. The salt and the stored row use this same value. */
export const dayKey = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

const daySalt = (secret: string, day: string): Buffer => createHmac("sha256", secret).update(`views-salt:${day}`).digest();

const mac = (secret: string, day: string, data: string): string =>
  createHmac("sha256", daySalt(secret, day)).update(data).digest("hex").slice(0, 32);

/** One visitor for one day: IP + user agent, keyed with the daily salt. */
export const visitorKey = (ip: string, ua: string, secret: string, day: string): string => mac(secret, day, `v|${ip}|${ua}`);

/** The IP alone (rate limiting: a reader who rotates user agents is still one IP). */
export const ipKey = (ip: string, secret: string, day: string): string => mac(secret, day, `ip|${ip}`);

// Crawlers, link previewers, HTTP libraries and headless browsers. An empty user agent counts as a bot.
const BOT =
  /bot\b|bot\/|bot-|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|curl\/|wget|python-|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy|phantomjs|puppeteer|playwright|selenium|monitor|uptime|feedfetcher|rss|validator|ahrefs|semrush|gptbot|claudebot|bytespider|petalbot/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  const s = (ua ?? "").trim();
  return s === "" || BOT.test(s);
}
