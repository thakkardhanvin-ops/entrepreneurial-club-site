import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { DomUtils, parseDocument } from "htmlparser2";
import { sources } from "./news-sources.mjs";

const FEED_LIMIT = 2 * 1024 * 1024;
const IMAGE_LIMIT = 500 * 1024;
const SOURCE_LIMIT = 10;
const MEDIA_LIMIT = 6;
const DAY = 86_400_000;
const BUSINESS = /\b(?:agri\w*|banks?|banking|budget|business\w*|cabinet|commerce|corporat\w*|credit|customs|economic\w*|economy|employment|entrepreneur\w*|exports?|finance|financial|fiscal|gdp|gst|industr\w*|inflation|infrastructure|invest\w*|labou?r|logistics|manufactur\w*|markets?|msmes?|productivity|revenue|start[- ]?ups?|stocks?|tariffs?|tax\w*|textiles?|trade)\b/i;
const INDIA = /\b(?:india|indian|rbi|sensex|nifty|mumbai|delhi|rupee|sebi|bse|nse)\b/i;
const MARKETS = /\b(?:markets?|stocks?|shares?|equities|exchange traded|nifty|sensex|nasdaq|wall street|s&p 500|treasur(?:ies|y yields?)|bonds?|forex|ipos?|dividends?|gold prices?|crude)\b/i;
const STOP_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "is", "of", "on", "the", "to", "with"]);
const TOPICS = new Set(["markets", "economy", "policy", "research", "tech"]);
const TRACKING = /^(?:utm_.+|fbclid|gclid|mc_cid|mc_eid|_hsenc|_hsmi|[.]?tsrc|syn-[0-9a-f]+)$/i;
const MEDIA_PATH = /^media\/[a-f0-9]{24}\.(?:jpg|png|webp)$/;
const BAD_IMAGE = /(?:favicon|(?:[-_/])(?:logo|default|placeholder|spacer|emblem|seal|social-share)(?:[-_.]|$))/i;

function safeUrl(value, hosts, base) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim(), base);
    if (url.protocol === "http:") url.protocol = "https:";
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !hosts.some((domain) => host === domain || host.endsWith("." + domain))) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function storyUrl(value, hosts, base) {
  const url = safeUrl(value, hosts, base);
  if (!url) return null;
  url.pathname = url.pathname.replace(/\/{2,}/g, "/");
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

function canonicalUrl(value) {
  const url = new URL(value);
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/(?:amp\/?)?$/, "");
  url.searchParams.sort();
  return host + path + url.search;
}

async function request(value, hosts, { accept, max = FEED_LIMIT, timeout = 10_000 } = {}) {
  let url = safeUrl(value, hosts);
  const signal = AbortSignal.timeout(timeout);
  for (let redirects = 0; redirects <= 3 && url; redirects += 1) {
    const response = await fetch(url, {
      signal, redirect: "manual",
      headers: {
        "User-Agent": "YES Business Brief/1.0 (school club RSS reader)",
        Accept: accept ?? "application/rss+xml, application/atom+xml, application/xml, text/xml, application/json",
      },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      url = safeUrl(response.headers.get("location"), hosts, url.href);
      continue;
    }
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > max) {
      await response.body?.cancel();
      throw new Error(response.ok ? "response exceeds download limit" : "HTTP " + response.status);
    }
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.length;
      if (size > max) {
        await reader.cancel();
        throw new Error("response exceeds download limit");
      }
      chunks.push(chunk.value);
    }
    return { bytes: Buffer.concat(chunks), url: url.href, type: response.headers.get("content-type") ?? "" };
  }
  throw new Error("unapproved URL or too many redirects");
}

function decode(bytes, type = "") {
  const declaration = bytes.subarray(0, 200).toString("ascii");
  const encoding = type.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1] ??
    declaration.match(/<\?xml[^>]+encoding\s*=\s*["']([\w-]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(encoding).decode(bytes);
  } catch {
    return bytes.toString("utf8");
  }
}

const tags = (node, name) => (node?.children ?? []).filter((child) => child.name === name);
const textOf = (node) => node ? DomUtils.textContent(node).trim() : "";
const eachTag = (node, predicate) => DomUtils.findAll(predicate, node?.children ?? []);
const valueOf = (node, names) => names.map((name) => textOf(tags(node, name)[0])).find(Boolean) ?? "";

function plainText(value) {
  const text = value?.includes("<") || value?.includes("&") ? textOf(parseDocument(value)) : value;
  return (text ?? "").replace(/\s+/g, " ").trim();
}

function publishedDate(raw, timeZone) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  let value = raw.trim().replace(/\sIST$/i, " +0530").replace(/(\d)([AP]M)\b/i, "$1 $2");
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (dateOnly) value += "T00:00:00" + timeZone;
  else if (!/(?:Z|GMT|UTC|[+\-]\d{2}:?\d{2}|[ECMP][DS]T)$/i.test(value)) {
    value += value.includes("T") && /^\d{4}-/.test(value) ? timeZone : " " + timeZone;
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return null;
  return { publishedAt: new Date(timestamp).toISOString(), ...(dateOnly ? { dateOnly: true } : {}) };
}

function articleHosts(source, spec) {
  return spec?.channel ? ["youtube.com"] : source.hosts;
}

function linkedImage(value, source, base, alt = "") {
  if (!source.media) return null;
  const url = safeUrl(value, source.media.hosts, base);
  if (!url || BAD_IMAGE.test(url.pathname) ||
      (source.media.imagePath && !url.pathname.includes(source.media.imagePath))) return null;
  return { url: url.href, alt: plainText(alt).slice(0, 180) };
}

function attachment(value, source, base, mime = "") {
  const url = storyUrl(value, [...source.hosts, ...(source.documentHosts ?? [])], base);
  if (!url) return null;
  const path = new URL(url).pathname;
  if (mime === "application/pdf" || /\.pdf$/i.test(path)) return { type: "pdf", url };
  if (/\.(?:csv|xlsx|tsv)$/i.test(path) || /fred\.stlouisfed\.org\/(?:graph\/|series\/)/.test(url)) {
    return { type: "data", url };
  }
  return null;
}

function uniqueAttachments(attachments) {
  return [...new Map(attachments.filter(Boolean).map((item) => [item.url, item])).values()].slice(0, 2);
}

function duration(value) {
  const time = value?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!time) return undefined;
  const minutes = 60 * (Number(time[1]) || 0) + (Number(time[2]) || 0) + (Number(time[3]) > 0 ? 1 : 0);
  return minutes >= 1 && minutes <= 120 ? minutes : undefined;
}

function estimatedMinutes(text) {
  const words = (text.match(/\p{L}[\p{L}\p{N}’'-]*/gu) ?? []).length;
  return words >= 150 ? Math.min(120, Math.ceil(words / 225)) : undefined;
}

export function parseFeed(xml, source, spec, base = spec.url) {
  if (/<!DOCTYPE/i.test(xml)) throw new Error("unsupported XML document type");
  const doc = parseDocument(xml, { xmlMode: true, recognizeCDATA: true });
  const root = doc.children.find((node) => node.type === "tag");
  if (!["rss", "feed", "rdf:RDF"].includes(root?.name)) throw new Error("response does not contain RSS or Atom");
  if (spec.channel && valueOf(root, ["yt:channelId"]).replace(/^UC/, "") !== spec.channel.replace(/^UC/, "")) {
    throw new Error("unexpected PIB video channel");
  }

  const entries = root.name === "rss" ? tags(tags(root, "channel")[0], "item") :
    tags(root, root.name === "feed" ? "entry" : "item");
  const hosts = articleHosts(source, spec);
  return entries.slice(0, 70).flatMap((entry) => {
    const title = plainText(valueOf(entry, ["title", "dc:title"]));
    const link = tags(entry, "link").find((node) => !node.attribs.rel || node.attribs.rel === "alternate");
    const article = storyUrl(link?.attribs.href || textOf(link), hosts, base);
    const url = spec.publisherDates ? article?.replace(/\/PressReleaseIframePage\.aspx/i, "/PressReleasePage.aspx") : article;
    const date = publishedDate(valueOf(entry, ["pubDate", "published", "dc:date", "date", "updated"]),
      source.india ? "+05:30" : "+00:00");
    if (!title || title.length > 450 || !url || (!date && !spec.publisherDates)) return [];

    const descriptions = ["description", "summary", "content:encoded", "content"]
      .flatMap((name) => tags(entry, name).map(textOf));
    const mediaGroup = tags(entry, "media:group")[0];
    if (spec.businessOnly && !BUSINESS.test([title, ...descriptions.map(plainText), valueOf(mediaGroup, ["media:description"])].join(" ").slice(0, 1600))) return [];

    const media = eachTag(entry, (node) => ["media:thumbnail", "media:content", "enclosure", "itunes:image"].includes(node.name) ||
      (node.name === "link" && node.attribs.rel === "enclosure"));
    const candidates = media.filter((node) => {
      const { medium, type } = node.attribs;
      return (!medium || medium === "image") && (!type || type.startsWith("image/"));
    }).sort((a, b) => Number(b.name === "media:thumbnail") - Number(a.name === "media:thumbnail"))
      .map((node) => linkedImage(node.attribs.url || node.attribs.href, source, url, node.attribs.alt));
    const body = source.media ? parseDocument(descriptions.find((part) => part.includes("<img")) ?? "") : null;
    for (const node of eachTag(body, (element) => element.name === "img").slice(0, 2)) {
      candidates.push(linkedImage(node.attribs["data-src"] || node.attribs.src, source, url, node.attribs.alt));
    }
    const attachments = uniqueAttachments(media.map((node) =>
      attachment(node.attribs.url || node.attribs.href, source, url, node.attribs.type)));
    const tag = valueOf(entry, ["timeRequired", "schema:timeRequired"]);
    const fullText = plainText(valueOf(entry, ["content:encoded", "content"]));
    const format = spec.channel || new URL(url).pathname.startsWith("/video/") ? "video" : undefined;
    return [{
      title, url, ...date, topic: spec.topic, top: !!spec.top,
      ...(format ? { format } : {}), attachments, candidates: candidates.filter(Boolean).slice(0, 3),
      readMinutes: duration(tag) ?? estimatedMinutes(fullText),
    }];
  });
}

function parseWorldBank(body, source, spec) {
  const records = Object.values(JSON.parse(body).documents ?? {});
  return records.slice(0, 20).flatMap((record) => {
    const title = record?.display_title?.["cdata!"] ?? record?.display_title;
    const url = storyUrl(record?.url, source.hosts);
    const date = publishedDate(record?.docdt?.slice(0, 10), "+00:00");
    if (typeof title !== "string" || !title.trim() || !url || !date) return [];
    return [{
      title: title.trim(), url, ...date, topic: spec.topic, top: !!spec.top,
      attachments: uniqueAttachments([attachment(record.pdfurl, source, url)]), candidates: [],
    }];
  });
}

function titleTokens(title) {
  return title.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function deduplicate(stories) {
  const unique = [];
  const exactUrls = new Set();
  const signatures = [];
  for (const entry of [...stories].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) {
    const url = canonicalUrl(entry.url);
    if (exactUrls.has(url)) continue;
    const parts = titleTokens(entry.title);
    const signature = {
      date: Date.parse(entry.publishedAt), title: parts.join(" "),
      words: new Set(parts.filter((word) => !STOP_WORDS.has(word))),
      numbers: [...new Set(parts.filter((word) => /^\d+$/.test(word)))].sort().join(" "),
    };
    const duplicate = signatures.some((old) => {
      if (Math.abs(old.date - signature.date) > 2 * DAY) return false;
      if (old.title === signature.title) return true;
      if (old.numbers !== signature.numbers || Math.min(old.words.size, signature.words.size) < 4) return false;
      const common = [...signature.words].filter((word) => old.words.has(word)).length;
      return common / (old.words.size + signature.words.size - common) >= 0.8;
    });
    if (duplicate) continue;
    exactUrls.add(url);
    signatures.push(signature);
    unique.push(entry);
  }
  return unique;
}

function fromCache(snapshots, source, now) {
  const latest = snapshots.map((payload) => payload?.snapshots?.[source.id]).filter(Boolean)
    .sort((a, b) => (Date.parse(b.lastSuccess) || 0) - (Date.parse(a.lastSuccess) || 0))[0];
  const items = Array.isArray(latest?.items) ? latest.items.slice(0, SOURCE_LIMIT).flatMap((item) => {
    const hosts = source.fallback?.channel && item?.format === "video" ? ["youtube.com"] : source.hosts;
    const url = storyUrl(item?.url, hosts);
    const date = publishedDate(item?.publishedAt || item?.date, source.india ? "+05:30" : "+00:00");
    if (!url || !date || Date.parse(date.publishedAt) > now + 15 * 60_000 ||
        typeof item?.title !== "string" || !item.title.trim()) return [];
    return [{
      title: item.title.slice(0, 450), url, ...date, dateOnly: !!(item.dateOnly || date.dateOnly),
      topic: TOPICS.has(item.topic) ? item.topic : source.feeds[0].topic,
      top: !!item.top, ...(item.format === "video" ? { format: "video" } : {}),
      readMinutes: Number.isInteger(item.readMinutes) && item.readMinutes > 0 && item.readMinutes <= 120 ? item.readMinutes : undefined,
      image: source.media && MEDIA_PATH.test(item.image?.path ?? "")
        ? { path: item.image.path, alt: String(item.image.alt ?? "").slice(0, 180) } : undefined,
      attachments: uniqueAttachments((Array.isArray(item.attachments) ? item.attachments : [])
        .map((link) => attachment(link?.url, source, url))),
    }];
  }) : [];
  return { lastSuccess: latest?.lastSuccess ?? null, items };
}

async function readFeed(source, spec, now) {
  const { bytes, url, type } = await request(spec.url, [new URL(spec.url).hostname, ...(source.feedHosts ?? [])]);
  const body = decode(bytes, type);
  const parsed = spec.format === "world-bank-documents" ? parseWorldBank(body, source, spec) : parseFeed(body, source, spec, url);
  const undated = parsed.filter((item) => !item.publishedAt).slice(0, 6);
  const resolved = await Promise.allSettled(undated.map(async (item) => {
    const page = await inspectArticle(item, source);
    if (!page.date) throw new Error("release has no publication date");
    return {
      ...item, ...page.date, pageInspected: true,
      candidates: [page.image, ...item.candidates].filter(Boolean),
      attachments: uniqueAttachments([...item.attachments, ...page.attachments]),
      readMinutes: item.readMinutes ?? page.readMinutes,
    };
  }));
  const items = [...parsed, ...resolved.flatMap((result) => result.status === "fulfilled" ? [result.value] : [])]
    .filter((item) => Date.parse(item.publishedAt) <= now + 15 * 60_000);
  if (!items.length) throw new Error("no eligible entries");
  return items;
}

async function refreshSource(source, cached, now, log) {
  const requests = await Promise.allSettled(source.feeds.map((spec) => readFeed(source, spec, now)));
  let items = requests.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const failed = requests.filter((result) => result.status === "rejected");
  for (const { reason } of failed) log(source.name + ": " + reason.message);
  let videoFallback = false;
  if (!items.length && source.fallback) {
    try {
      items = await readFeed(source, source.fallback, now);
      videoFallback = true;
    } catch (error) {
      log(source.name + " video fallback: " + error.message);
    }
  }
  if (!items.length) return { ...cached, status: cached.items.length ? "cached" : "unavailable" };
  const saved = source.fallback && !videoFallback ? cached.items.filter((item) => item.format !== "video") : cached.items;
  const previousItems = new Map(saved.map((item) => [item.url, item]));
  items = items.map((item) => {
    const previous = previousItems.get(item.url);
    if (!previous) return item;
    return {
      ...item, image: previous.image, readMinutes: item.readMinutes ?? previous.readMinutes,
      attachments: uniqueAttachments([...item.attachments, ...previous.attachments]),
    };
  });
  return {
    lastSuccess: new Date(now).toISOString(),
    items: deduplicate([...items, ...saved]).slice(0, SOURCE_LIMIT),
    status: videoFallback ? "video" : failed.length ? "partial" : "fresh",
  };
}

function imageExtension(bytes, type) {
  if (bytes.length < 24) return null;
  if (type.startsWith("image/jpeg") && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (type.startsWith("image/png") && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (type.startsWith("image/webp") && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function inspectArticle(item, source) {
  const page = await request(item.url, source.hosts, {
    accept: "text/html", timeout: 6_000, max: 1_400_000,
  });
  if (!page.type.startsWith("text/html")) throw new Error("article does not contain HTML");
  const doc = parseDocument(decode(page.bytes, page.type));
  const meta = new Map(eachTag(doc, (node) => node.name === "meta")
    .map((node) => [node.attribs.property || node.attribs.name, node.attribs.content]));
  const image = linkedImage(meta.get("og:image:secure_url") || meta.get("og:image") || meta.get("twitter:image"),
    source, page.url, meta.get("og:image:alt"));
  const article = eachTag(doc, (node) => node.name === "article")[0] ??
    eachTag(doc, (node) => node.name === "main")[0];
  const links = eachTag(article, (node) => (
    (node.name === "a" && /pdf|report|data|chart|download/i.test(textOf(node))) || node.name === "iframe"
  )).slice(0, 25);
  const published = source.id === "pib" ? plainText(textOf(doc))
    .match(/Posted On:\s*(\d{1,2}\s+[a-z]{3,9}\s+\d{4}\s+\d{1,2}:\d{2}\s*[AP]M)/i)?.[1] : null;
  const readingText = eachTag(article, (node) => node.name === "p").map(textOf).join(" ");
  return {
    date: publishedDate(meta.get("article:published_time") ?? published, source.india ? "+05:30" : "+00:00"),
    image,
    readMinutes: duration(meta.get("timeRequired") ?? meta.get("schema:timeRequired")) ?? estimatedMinutes(readingText),
    attachments: uniqueAttachments(links.map((node) => attachment(node.attribs.href || node.attribs.src, source, page.url))),
  };
}

async function saveCover(candidate, source, mediaDir) {
  const { bytes, type } = await request(candidate.url, source.media.hosts, {
    accept: "image/jpeg, image/png, image/webp", timeout: 6_000, max: IMAGE_LIMIT,
  });
  const extension = imageExtension(bytes, type);
  if (!extension) throw new Error("unsupported thumbnail");
  const name = createHash("sha256").update(bytes).digest("hex").slice(0, 24) + "." + extension;
  await writeFile(join(mediaDir, name), bytes);
  return { path: "media/" + name, alt: candidate.alt };
}

async function restoreCover(image, mediaDir, previousUrl) {
  const [, name] = image.path.split("/");
  const dest = join(mediaDir, name);
  const local = await readFile(dest).catch(() => null);
  if (local) return image;
  if (!previousUrl) return undefined;
  const remote = new URL(image.path, previousUrl);
  const { bytes, type } = await request(remote.href, [remote.hostname], { max: IMAGE_LIMIT, timeout: 5_000 });
  if (!name.endsWith("." + imageExtension(bytes, type)) ||
      !name.startsWith(createHash("sha256").update(bytes).digest("hex").slice(0, 24))) return undefined;
  await writeFile(dest, bytes);
  return image;
}

async function enrichStory(item, source, mediaDir, previousUrl) {
  const { candidates = [], image: previousImage, pageInspected, ...story } = item;
  let image;
  if (previousImage) image = await restoreCover(previousImage, mediaDir, previousUrl).catch(() => undefined);
  if (!image && source.media) {
    for (const candidate of candidates) {
      image = await saveCover(candidate, source, mediaDir).catch(() => undefined);
      if (image) break;
    }
  }
  if (!image && !pageInspected && source.media?.page && item.format !== "video") {
    const page = await inspectArticle(item, source).catch(() => null);
    if (page?.image) image = await saveCover(page.image, source, mediaDir).catch(() => undefined);
    if (page) {
      story.attachments = uniqueAttachments([...story.attachments, ...page.attachments]);
      story.readMinutes ??= page.readMinutes;
    }
  }
  return image ? { ...story, image } : story;
}

async function bounded(jobs, concurrency) {
  const remaining = jobs.values();
  await Promise.all(Array.from({ length: Math.min(jobs.length, concurrency) }, async () => {
    for (const job of remaining) await job();
  }));
}

function buildViews(rows) {
  const topCounts = new Map();
  const qualifyingTop = deduplicate(rows.filter(({ story }) => story.top).map(({ story }) => story));
  const topUrls = new Set(qualifyingTop.map((story) => story.url));
  const top = rows.filter(({ story, source }) => {
    if (!topUrls.has(story.url)) return false;
    const count = topCounts.get(source.id) ?? 0;
    if (count === 3) return false;
    topCounts.set(source.id, count + 1);
    return true;
  });
  const filters = {
    all: rows, top, markets: rows.filter(({ story }) => story.topic === "markets" || MARKETS.test(story.title)),
    india: rows.filter(({ story, source }) => source.india || INDIA.test(story.title)),
    official: rows.filter(({ source }) => source.official),
  };
  return Object.fromEntries(Object.entries(filters).map(([filter, matching]) =>
    [filter, deduplicate(matching.map(({ story }) => story)).map((story) => story.url)]));
}

export async function refreshBrief({
  catalog = sources, previous = [], previousUrl, directory, now = Date.now(), log = console.log,
}) {
  const mediaDir = join(directory, "media");
  await mkdir(mediaDir, { recursive: true });
  const active = catalog.filter((source) => source.feeds);
  const cached = active.map((source) => fromCache(previous, source, now));
  const results = await Promise.allSettled(active.map((source, index) => refreshSource(source, cached[index], now, log)));
  const snapshots = {};
  const statuses = new Map();
  const mediaJobs = [];
  for (const [index, source] of active.entries()) {
    const result = results[index];
    if (result.status === "rejected") log(source.name + ": " + result.reason.message);
    const { items, lastSuccess, status = cached[index].items.length ? "cached" : "unavailable" } =
      result.status === "fulfilled" ? result.value : cached[index];
    snapshots[source.id] = { lastSuccess, items: [] };
    statuses.set(source.id, status);
    log(source.name + ": " + status + " (" + items.length + " stories)");
    for (const [position, item] of items.entries()) {
      const { candidates, image, pageInspected, ...story } = item;
      snapshots[source.id].items.push(story);
      if (position < MEDIA_LIMIT && (source.media || image)) {
        mediaJobs.push(async () => {
          snapshots[source.id].items[position] = await enrichStory(item, source, mediaDir, previousUrl);
        });
      }
    }
  }
  await bounded(mediaJobs, 8);

  const feeds = catalog.map(({ id, name, mark, group, link, linkOnly, official, copyright }) => ({
    id, name, mark, group, link, official: !!official,
    status: linkOnly ? "link" : statuses.get(id),
    lastSuccess: snapshots[id]?.lastSuccess ?? null,
    ...(copyright ? { copyright } : {}),
  }));
  const rows = active.flatMap((source) => snapshots[source.id].items.map((story) => ({ source, story })))
    .sort((a, b) => Date.parse(b.story.publishedAt) - Date.parse(a.story.publishedAt));
  return { version: 2, checkedAt: new Date(now).toISOString(), feeds, snapshots, views: buildViews(rows) };
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true, options: { "previous-url": { type: "string" } },
  });
  const [output] = positionals;
  if (!output || positionals.length !== 1) throw new Error("Usage: node refresh_business_brief.mjs news/feed.json [--previous-url URL]");
  const previousUrl = values["previous-url"];
  const saved = await Promise.allSettled([
    readFile(output, "utf8").then(JSON.parse),
    previousUrl ? request(previousUrl, [new URL(previousUrl).hostname], { accept: "application/json" })
      .then(({ bytes }) => JSON.parse(bytes.toString("utf8"))) : Promise.resolve(null),
  ]);
  const previous = saved.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []);
  const brief = await refreshBrief({ previous, previousUrl, directory: dirname(output) });
  await writeFile(output + ".tmp", JSON.stringify(brief) + "\n");
  await rename(output + ".tmp", output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
