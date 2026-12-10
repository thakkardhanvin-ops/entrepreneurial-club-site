"""Build the public news snapshot from official feeds and the last deployment."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, replace
from datetime import UTC, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree


IST = timezone(timedelta(hours=5, minutes=30))
USER_AGENT = "YES Business Brief/1.0 (RSS; contact: yesbhisclub@gmail.com)"
MAX_BYTES = 2 * 1024 * 1024
REGIONS = ("india", "global")
RSS_TYPES = "application/rss+xml, application/atom+xml, application/xml, text/xml"
PIB_CHANNEL = "UCGn6a5SI8SNlj7WylmPD6GQ"
PIB_BUSINESS = re.compile(
    r"\b(?:agri(?:culture|cultural)|bank(?:ing|s)?|budget|business(?:es)?|"
    r"capital expenditure|commerce|companies|credit|customs|economic|economy|"
    r"employment|entrepreneur\w*|exports?|finance|financial|fiscal|GDP|GST|"
    r"indust(?:ry|rial|ries)|inflation|infrastructure|invest(?:ment|ments|ors?)|"
    r"labou?r|logistics|manufactur\w*|markets?|MSMEs?|production|revenue|"
    r"start[- ]?ups?|stock exchange|tax\w*|tariffs?|textiles?|trade)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class Feed:
    key: str
    name: str
    short_name: str
    region: str
    url: str
    domain: str
    default_zone: timezone = UTC
    video_channel: str | None = None


FEEDS = (
    Feed("rbi", "Reserve Bank of India", "RBI", "india",
         "https://www.rbi.org.in/pressreleases_rss.xml", "rbi.org.in", IST),
    Feed("pib", "Press Information Bureau", "PIB", "india",
         "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3", "pib.gov.in", IST),
    Feed("ecb", "European Central Bank", "ECB", "global",
         "https://www.ecb.europa.eu/rss/statpress.html", "ecb.europa.eu"),
    Feed("bls", "U.S. Bureau of Labor Statistics", "BLS", "global",
         "https://www.bls.gov/feed/empsit.rss", "bls.gov"),
)


def download(url, accept):
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": accept})
    with urlopen(request, timeout=15) as response:
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("response exceeds the size limit")
    return data


def official_url(url, feed):
    if not url:
        return None
    parts = urlsplit(urljoin(feed.url, url))
    if parts.scheme not in {"http", "https"} or parts.hostname not in {feed.domain, "www." + feed.domain}:
        return None
    if parts.username or parts.password or parts.port not in {None, 80, 443}:
        return None
    path = re.sub(r"/{2,}", "/", parts.path)
    return urlunsplit(("https", parts.hostname, path, parts.query, ""))


def publication_date(value, zone):
    if not value:
        return None
    try:
        stamp = datetime.fromisoformat(value)
    except ValueError:
        try:
            stamp = parsedate_to_datetime(value)
        except ValueError:
            return None
    if stamp.tzinfo is None:
        stamp = stamp.replace(tzinfo=zone)
    return stamp.date().isoformat(), stamp.astimezone(UTC).isoformat(timespec="seconds")


def read_feed(data, feed):
    if b"<!DOCTYPE" in data.upper():
        raise ValueError("unexpected XML document type")
    root = ElementTree.fromstring(data)
    for element in root.iter():
        element.tag = element.tag.rsplit("}", 1)[-1]
    if feed.video_channel:
        channel = root.findtext("channelId", "")
        if channel.removeprefix("UC") != feed.video_channel.removeprefix("UC"):
            raise ValueError("unexpected video feed channel")
    if root.tag == "rss":
        entries = root.findall("./channel/item")
    elif root.tag == "feed":
        entries = root.findall("./entry")
    else:
        raise ValueError("response is neither RSS nor Atom")
    if not entries:
        raise ValueError("feed returned no entries")

    items = []
    for entry in entries:
        title = " ".join(unescape(entry.findtext("title", "")).split())
        if not title or "\ufffd" in title or len(title) > 400:
            continue
        if feed.key == "pib":
            category = " ".join(node.text or "" for node in entry.findall("category"))
            if feed.video_channel and "cabinet briefing" in title.casefold():
                category = entry.findtext("group/description", "")[:500]
            if not PIB_BUSINESS.search(f"{title} {category}"):
                continue
        link = next((
            node.get("href") or (node.text or "").strip()
            for node in entry.findall("link")
            if node.get("rel", "alternate") == "alternate"
        ), None)
        url = official_url(link, feed)
        date = publication_date(
            entry.findtext("pubDate") or entry.findtext("published") or entry.findtext("date"),
            feed.default_zone,
        )
        if date and url:
            item = {"title": title, "url": url, "date": date[0], "publishedAt": date[1]}
            if feed.video_channel:
                item["format"] = "video"
            items.append(item)
    return deduplicate(items)


def deduplicate(items):
    unique = []
    urls = set()
    titles = set()
    for item in sorted(items, key=lambda item: item["publishedAt"], reverse=True):
        url = urlsplit(item["url"])
        link_key = (url.hostname.removeprefix("www."), url.path.casefold(), url.query.casefold())
        title_key = (re.sub(r"\W+", " ", item["title"].casefold()).strip(), item["date"])
        if link_key in urls or title_key in titles:
            continue
        unique.append(item)
        urls.add(link_key)
        titles.add(title_key)
    return unique


def read_previous(path, previous_url):
    try:
        local = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        local = {}
    remote = {}
    if previous_url:
        try:
            remote = json.loads(download(previous_url, "application/json"))
        except (OSError, ValueError) as error:
            print(f"Previous public snapshot unavailable: {error}")
    previous = {}
    for feed in FEEDS:
        candidates = [snapshot.get("snapshots", {}).get(feed.key, {}) for snapshot in (local, remote)]
        previous[feed.key] = max(
            candidates, key=lambda state: (state.get("lastSuccess") or "", len(state.get("items", [])))
        )
    return previous


def refresh_feed(feed, previous, checked_at):
    items = previous.get("items", [])
    candidates = [feed]
    if feed.key == "pib":
        candidates.append(replace(
            feed,
            url=f"https://www.youtube.com/feeds/videos.xml?channel_id={PIB_CHANNEL}",
            domain="youtube.com",
            video_channel=PIB_CHANNEL,
        ))

    for candidate in candidates:
        source = "official PIB India video feed" if candidate.video_channel else feed.short_name
        try:
            fetched = read_feed(download(candidate.url, RSS_TYPES), candidate)
        except (OSError, ValueError, ElementTree.ParseError) as error:
            print(f"{source}: {error}")
            continue
        print(f"{source}: {len(fetched)} usable updates from the feed")
        status = {"shortName": feed.short_name, "available": True}
        if candidate.video_channel:
            status["usingVideoFeed"] = True
        elif feed.key == "pib" and fetched:
            items = [item for item in items if item.get("format") != "video"]
        snapshot = {"lastSuccess": checked_at, "items": deduplicate(fetched + items)[:10]}
        return status, snapshot

    print(f"{feed.short_name}: retaining {len(items)} saved updates")
    status = {"shortName": feed.short_name, "available": False}
    return status, {"lastSuccess": previous.get("lastSuccess"), "items": items}


def build_section(region, snapshots):
    source_items = [
        [{"source": feed.name, **item} for item in snapshots[feed.key]["items"]]
        for feed in FEEDS if feed.region == region
    ]
    # Include the newest update from each available source, then fill by date.
    lead = deduplicate([items[0] for items in source_items if items])
    recent = deduplicate([item for items in source_items for item in items])
    selected = lead.copy()
    for item in recent:
        if len(selected) == 5:
            break
        selected = deduplicate(selected + [item])
    return sorted(selected, key=lambda item: item["publishedAt"], reverse=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Path to news/feed.json")
    parser.add_argument("--previous-url", help="Existing public news/feed.json")
    args = parser.parse_args()
    checked_at = datetime.now(UTC).isoformat(timespec="seconds")
    previous = read_previous(args.output, args.previous_url)
    with ThreadPoolExecutor(max_workers=len(FEEDS)) as workers:
        results = [
            workers.submit(refresh_feed, feed, previous[feed.key], checked_at)
            for feed in FEEDS
        ]
        feeds = []
        snapshots = {}
        for feed, task in zip(FEEDS, results):
            status, snapshots[feed.key] = task.result()
            feeds.append(status)
    snapshot = {
        "checkedAt": checked_at,
        "feeds": feeds,
        "snapshots": snapshots,
        "sections": {region: build_section(region, snapshots) for region in REGIONS},
    }
    tmp = args.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(args.output)


if __name__ == "__main__":
    main()
