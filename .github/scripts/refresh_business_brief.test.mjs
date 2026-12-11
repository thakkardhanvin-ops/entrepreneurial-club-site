import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { deduplicate, parseFeed, refreshBrief } from "./refresh_business_brief.mjs";

const clock = Date.parse("2026-12-11T12:00:00Z");
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+bBH0AAAAASUVORK5CYII=", "base64");
const exampleFeed = { url: "https://example.com/rss", topic: "markets", top: true };
const example = {
  id: "example", name: "Example", mark: "EX", group: "Markets",
  link: "https://example.com/", hosts: ["example.com"], feeds: [exampleFeed],
  media: { hosts: ["example.com"], page: true },
};

function rss(items) {
  return '<rss xmlns:media="http://search.yahoo.com/mrss/"><channel>' + items + '</channel></rss>';
}

function entry(title, url, extra = "", date = "Fri, 11 Dec 2026 11:15:00 GMT") {
  return "<item><title>" + title + "</title><link>" + url + "</link><pubDate>" + date + "</pubDate>" + extra + "</item>";
}

function response(body, type = "application/rss+xml") {
  return new Response(body, { headers: { "Content-Type": type } });
}

async function directory(t) {
  const dir = await mkdtemp(join(tmpdir(), "brief-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("RSS thumbnails, enclosures and original dates are retained from approved hosts", () => {
  const feed = rss(entry("Profit &amp; loss", "https://example.com/news?release=7&amp;utm_medium=rss", [
    '<media:content url="https://example.com/full.jpg" type="image/jpeg"/>',
    '<media:thumbnail url="https://example.com/thumb.jpg"/>',
    '<media:thumbnail url="https://example.com.bad.example/thumb.jpg"/>',
    '<enclosure url="https://example.com/file.pdf" type="application/pdf"/>',
    '<timeRequired>PT4M</timeRequired>',
  ].join("")));
  const [story] = parseFeed(feed, example, exampleFeed);
  assert.equal(story.title, "Profit & loss");
  assert.equal(story.publishedAt, "2026-12-11T11:15:00.000Z");
  assert.equal(story.url, "https://example.com/news?release=7");
  assert.equal(story.readMinutes, 4);
  assert.deepEqual(story.candidates.map(({ url }) => url), ["https://example.com/thumb.jpg", "https://example.com/full.jpg"]);
  assert.deepEqual(story.attachments, [{ type: "pdf", url: "https://example.com/file.pdf" }]);
  assert.throws(() => parseFeed("<!DOCTYPE rss><rss/>", example, exampleFeed), /unsupported XML/);
  assert.deepEqual(parseFeed(rss(entry("Invalid host", "https://evil.test/a")), example, exampleFeed), []);
});

test("Atom and RDF records use original dates and the PIB video feed validates its channel", () => {
  const url = "https://www.youtube.com/feeds/videos.xml?channel_id=UCclub";
  const spec = { url, channel: "UCclub", topic: "policy", businessOnly: true };
  const atom = '<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>UCclub</yt:channelId>'
    + '<entry><title>Trade briefing</title><link rel="alternate" href="https://www.youtube.com/watch?v=trade"/><published>2026-12-11T08:00:00Z</published><updated>2026-12-11T10:00:00Z</updated></entry>'
    + '<entry><title>Independent athletics</title><link href="https://www.youtube.com/watch?v=athletics"/><published>2026-12-11T08:00:00Z</published></entry></feed>';
  assert.equal(parseFeed(atom, example, spec).length, 1);
  assert.equal(parseFeed(atom, example, spec)[0].format, "video");
  assert.equal(parseFeed(atom, example, spec)[0].publishedAt, "2026-12-11T08:00:00.000Z");
  assert.throws(() => parseFeed(atom.replace(">UCclub<", ">UCother<"), example, spec), /channel/);

  const rdf = '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/"><item><title>Data</title><link>https://example.com/data</link><dc:date>2026-12-11</dc:date></item></rdf:RDF>';
  const [story] = parseFeed(rdf, example, exampleFeed);
  assert.equal(story.dateOnly, true);
});

test("deduplication keeps the latest match and preserves revisions with changed figures", () => {
  const recent = { title: "Central bank cuts the interest rate to 4 percent", url: "https://example.com/story", publishedAt: "2026-12-11T11:00:00.000Z" };
  const sameLink = { ...recent, url: "https://www.example.com/story/", publishedAt: "2026-12-10T10:00:00.000Z" };
  const match = { title: "Central bank cuts interest rate to 4 percent today", url: "https://news.example.net/rates", publishedAt: "2026-12-11T09:00:00.000Z" };
  const revision = { ...match, title: "Central bank cuts interest rate to 3 percent today", url: "https://news.example.net/new-rates" };
  assert.deepEqual(deduplicate([sameLink, match, revision, recent]), [recent, revision]);
});

test("feed outages preserve saved stories and valid same-origin thumbnails", async (t) => {
  const dir = await directory(t);
  const policy = { url: "https://agency.test/rss", topic: "policy" };
  const official = {
    id: "pib", name: "Test Agency", mark: "TA", group: "Official & policy", official: true, india: true,
    link: "https://agency.test/", hosts: ["agency.test"], feeds: [policy],
  };
  let failAll = false;
  t.mock.method(globalThis, "fetch", async (input) => {
    const { href } = new URL(input);
    if (href === exampleFeed.url && !failAll) {
      return response(rss(entry("Equity markets rise", "https://example.com/lead")));
    }
    if (href === "https://example.com/lead") {
      return response('<meta property="og:image" content="https://example.com/cover.png"><meta property="og:image:alt" content="Market floor"><main><p>' +
        "Paragraph about the market. ".repeat(60) + "</p></main>", "text/html");
    }
    if (href === "https://example.com/cover.png") return response(png, "image/png");
    return new Response(null, { status: 503 });
  });

  const seed = { snapshots: { pib: { lastSuccess: "2026-12-10T12:00:00Z", items: [
    { title: "Cabinet trade release", url: "https://agency.test/trade", publishedAt: "2026-12-10T11:00:00Z" },
  ] } } };
  const options = { catalog: [example, official], directory: dir, now: clock, log: () => {} };
  const first = await refreshBrief({ ...options, previous: [seed] });
  const [story] = first.snapshots.example.items;
  assert.equal(first.feeds[0].status, "fresh");
  assert.equal(first.feeds[1].status, "cached");
  assert.deepEqual(first.views.markets, [story.url]);
  assert.deepEqual(first.views.official, ["https://agency.test/trade"]);
  assert.deepEqual(first.views.india, first.views.official);
  assert.deepEqual(first.views.all, [story.url, ...first.views.official]);
  assert.equal(story.image.alt, "Market floor");
  assert.equal(story.readMinutes, 2);
  assert.deepEqual(await readFile(join(dir, story.image.path)), png);

  failAll = true;
  const second = await refreshBrief({ ...options, previous: [first], now: clock + 86_400_000 });
  assert.deepEqual(second.feeds.map(({ status }) => status), ["cached", "cached"]);
  assert.deepEqual(second.snapshots.example.items[0].image, story.image);
  assert.deepEqual(second.views, first.views);
});

test("an undated written PIB feed uses the original release date and skips generic logos", async (t) => {
  const dir = await directory(t);
  const url = "https://agency.test/rss";
  const spec = { url, topic: "policy", businessOnly: true, publisherDates: true };
  const source = {
    ...example, id: "pib", india: true, hosts: ["agency.test"], feeds: [spec],
    media: { hosts: ["agency.test"], page: true },
  };
  t.mock.method(globalThis, "fetch", async (input) => {
    const { href } = new URL(input);
    if (href === url) return response(rss('<item><title>Trade update</title><link>https://agency.test/PressReleaseIframePage.aspx?PRID=9</link></item>'));
    assert.equal(href, "https://agency.test/PressReleasePage.aspx?PRID=9");
    return response('<meta property="og:image" content="https://agency.test/images/social-default-image.jpg"><article>Posted On: <span>11 DEC 2026 4:25PM</span></article>', "text/html");
  });
  const brief = await refreshBrief({ catalog: [source], directory: dir, now: clock, log: () => {} });
  assert.equal(brief.feeds[0].status, "fresh");
  const [story] = brief.snapshots.pib.items;
  assert.equal(story.publishedAt, "2026-12-11T10:55:00.000Z");
  assert.equal(story.image, undefined);
});
