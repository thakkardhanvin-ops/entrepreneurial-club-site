const byId = (id) => document.getElementById(id);
const check = byId("brief-check");
const filters = byId("brief-filters");
const feature = byId("brief-feature");
const list = byId("brief-list");
const more = byId("brief-more");
const directory = byId("brief-sources");
const batchSize = 9;
const search = byId("brief-search");
const savedKey = 'yes.brief.saved.v1';
const saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem(savedKey) || '[]');
  if (Array.isArray(stored)) for (const url of stored) if (safeLink(url)) saved.add(url);
} catch { /* An in-memory list still works when storage is disabled. */ }

function bookmark(story) {
  const button = element('button', '', 'bookmark');
  button.type = 'button';
  function paint() {
    const marked = saved.has(story.url);
    button.textContent = marked ? 'Saved' : 'Save';
    button.setAttribute('aria-pressed', String(marked));
    button.setAttribute('aria-label', button.textContent + ' · ' + story.title);
  }
  paint();
  button.onclick = () => {
    const index = [...document.querySelectorAll('.bookmark')].indexOf(button);
    if (saved.has(story.url)) saved.delete(story.url); else saved.add(story.url);
    let text = saved.has(story.url) ? 'Story saved.' : 'Removed from saved stories.';
    try { localStorage.setItem(savedKey, JSON.stringify([...saved])); }
    catch { text += ' This change only lasts for this visit.'; }
    byId('save-status').textContent = text;
    paint();
    if (selected === 'saved') {
      showView();
      const buttons = document.querySelectorAll('.bookmark');
      (buttons[Math.min(index,buttons.length-1)] ?? filters.querySelector('[data-filter=saved]')).focus();
    }
  };
  return button;
}

const shortDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const exactDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
});
const editionDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", hour: "numeric", minute: "numeric", timeZone: "Asia/Kolkata",
});
const topics = {
  markets: "Markets", economy: "Economy", policy: "Official & Policy",
  research: "Data & Research", tech: "Tech & Economy",
};
const headings = {
  all: "Latest stories", top: "Top stories", markets: "Markets",
  india: "India", official: "Official feeds", global: "Global", saved: "Saved stories",
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function safeLink(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function linked(url, text, className) {
  const link = element("a", text, className);
  link.href = url;
  link.append(element("span", "↗", "brief-arrow"));
  link.lastElementChild.setAttribute("aria-hidden", "true");
  return link;
}

function publicationTime(story) {
  const date = new Date(story.publishedAt);
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  let relative = shortDate.format(date);
  if (!story.dateOnly && minutes < 10_080) {
    if (minutes === 0) relative = "Just now";
    else if (minutes < 60) relative = minutes + "m ago";
    else if (minutes < 1_440) relative = Math.floor(minutes / 60) + "h ago";
    else relative = Math.floor(minutes / 1_440) + "d ago";
  }
  const absolute = story.dateOnly ? shortDate.format(date) : exactDate.format(date) + " IST";
  const time = element("time", relative);
  time.dateTime = story.publishedAt;
  time.title = absolute;
  if (relative !== absolute) time.setAttribute("aria-label", relative + " · " + absolute);
  return time;
}

function visual(story, feed, featured) {
  const media = element("figure", "", "brief-visual");
  const motif = element("span", "", "brief-motif");
  motif.setAttribute("aria-hidden", "true");
  media.append(motif);
  if (typeof story.image?.path === "string" && /^media\/[a-f0-9]{24}\.(?:png|jpg|webp)$/.test(story.image.path)) {
    const image = element("img");
    image.alt = story.image.alt ?? "";
    image.loading = featured ? "eager" : "lazy";
    image.decoding = "async";
    if (featured) image.fetchPriority = "high";
    image.addEventListener("load", () => {
      media.classList.add("has-cover");
    }, { once: true });
    image.addEventListener("error", () => image.remove(), { once: true });
    image.src = new URL(story.image.path, import.meta.url).href;
    media.append(image);
  }
  const badge = element("span", featured ? "Featured story" : feed.mark, featured ? "brief-feature-label" : "brief-visual-mark");
  if (!featured) badge.setAttribute("aria-hidden", "true");
  media.append(badge);
  return media;
}

function card(story, featured = false) {
  const feed = story.feed;
  const topic = Object.hasOwn(topics, story.topic) ? story.topic : "economy";
  const article = element("article", "", "brief-card");
  article.dataset.topic = topic;
  article.dataset.source = feed.id;
  if (featured) article.classList.add("brief-card--feature");
  article.append(visual(story, feed, featured));

  const content = element("div", "", "brief-card-content");
  const context = element("div", "", "brief-card-context");
  const labels = element("div", "", "brief-labels");
  labels.append(element("span", feed.official ? topics.policy : topics[topic], "brief-topic"));
  if (feed.group === "India" || feed.id === "rbi" || feed.id === "pib") {
    labels.append(element("span", "India", "brief-region"));
  }
  context.append(labels, publicationTime(story));
  content.append(context, element(featured ? "h2" : "h3", story.title, "brief-card-title"));

  const credit = element("p", "", "brief-credit");
  const mark = element("span", feed.mark, "brief-source-mark");
  mark.setAttribute("aria-hidden", "true");
  credit.append(mark, element("span", feed.name));
  if (Number.isInteger(story.readMinutes)) {
    credit.append(element("span", story.readMinutes + " min read", "brief-reading-time"));
  }
  content.append(credit);

  const actions = element("div", "", "brief-actions");
  const label = story.format === "video" ? "Watch original" : "Read original";
  const action = linked(story.url, label, "brief-action");
  action.setAttribute("aria-label", label + " · " + story.title);
  actions.append(action);
  for (const { type, url } of Array.isArray(story.attachments) ? story.attachments : []) {
    const href = safeLink(url);
    if (!href || href === story.url || !["pdf", "data"].includes(type)) continue;
    const label = type === "pdf" ? "PDF report" : "Chart / data";
    const chip = linked(href, label, "brief-attachment");
    chip.setAttribute("aria-label", label + " · " + story.title);
    actions.append(chip);
  }
  actions.append(bookmark(story));
  content.append(actions);
  article.append(content);
  return article;
}

// The checked-in launch snapshot predates the richer format.
function legacyBrief(brief) {
  const feeds = [
    { id: "rbi", name: "Reserve Bank of India", mark: "RBI", link: "https://www.rbi.org.in/Scripts/rss.aspx" },
    { id: "pib", name: "Press Information Bureau", mark: "PIB", link: "https://www.pib.gov.in/ViewRss.aspx?lang=1&reg=3" },
    { id: "ecb", name: "European Central Bank", mark: "ECB", link: "https://www.ecb.europa.eu/home/html/rss.en.html" },
    { id: "bls", name: "U.S. Bureau of Labor Statistics", mark: "BLS", link: "https://www.bls.gov/feed/" },
  ].map((feed) => {
    const former = brief.feeds?.find((old) => old.shortName === feed.mark);
    return { ...feed, official: true, group: "Official & policy",
      status: former?.usingVideoFeed ? "video" : former?.available ? "fresh" : "cached" };
  });
  const all = feeds.flatMap((feed) => brief.snapshots?.[feed.id]?.items ?? [])
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).map((story) => story.url);
  const india = [...(brief.snapshots?.rbi?.items ?? []), ...(brief.snapshots?.pib?.items ?? [])]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).map((story) => story.url);
  const markets = feeds.flatMap((feed) => brief.snapshots?.[feed.id]?.items ?? [])
    .filter((story) => /market|shares|stocks|exchange|investment/i.test(story.title))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).map((story) => story.url);
  return { ...brief, feeds, views: { all, top: all.slice(0, 9), markets, india, official: all } };
}

function showSources(feeds) {
  const descriptions = {
    fresh: "Updated", partial: "Partly updated", cached: "Cached headlines",
    unavailable: "Temporarily unavailable", video: "Official video feed", link: "Publisher link",
  };
  const groups = new Map();
  for (const feed of feeds) {
    const url = safeLink(feed.link);
    if (!url) continue;
    let group = groups.get(feed.group);
    if (!group) {
      group = element("div", "", "brief-source-group");
      group.append(element("h3", feed.group), element("ul"));
      groups.set(feed.group, group);
    }
    const row = element("li");
    const status = element("span", descriptions[feed.status] ?? "Publisher link");
    if (Number.isFinite(Date.parse(feed.lastSuccess)) && ["cached", "partial", "video"].includes(feed.status)) {
      status.title = "Last successful check " + exactDate.format(new Date(feed.lastSuccess)) + " IST";
    }
    row.append(linked(url, feed.name), status);
    if (feed.copyright) row.append(element("small", "© " + feed.copyright));
    group.lastElementChild.append(row);
  }
  byId("brief-source-grid").replaceChildren(...groups.values());
  byId("brief-source-grid").hidden = false;
  byId("brief-source-fallback").hidden = true;
}

let view;
let visible = 0;
let selected = "all";
let matching = [];

function appendBatch(moveFocus = false) {
  const rows = matching.slice(visible, visible + batchSize).map((story) => {
    const row = element("li");
    row.append(card(story));
    return row;
  });
  list.append(...rows);
  visible += rows.length;
  more.hidden = visible >= matching.length;
  if (moveFocus) rows[0]?.querySelector(".brief-action")?.focus();
}

function showView() {
  const terms = search.value.toLowerCase().trim().split(/\s+/);
  const stories = (selected === 'saved' ? view.all.filter(item => saved.has(item.url)) : view[selected])
    .filter(story => {
      const text = [story.title, story.feed.name, story.feed.mark, topics[story.topic]].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
  byId('saved-note').hidden = selected !== 'saved';
  const mostRecent = Date.parse(stories[0]?.publishedAt);
  const canFeature = selected === "all" || selected === "top";
  const featured = canFeature ? (stories.find((story) =>
    story.image && mostRecent - Date.parse(story.publishedAt) < 12 * 3_600_000) ?? stories[0]) : null;
  feature.replaceChildren(...(featured ? [card(featured, true)] : []));
  feature.hidden = !featured;

  matching = featured ? stories.filter((story) => story.url !== featured.url) : stories;
  visible = 0;
  list.replaceChildren();
  byId("brief-heading").textContent = headings[selected];
  byId("brief-count").textContent = stories.length ? stories.length + (stories.length === 1 ? " story" : " stories") : "";
  byId("brief-empty").textContent = search.value.trim() ? "No matches here. Clear your search or choose another section." : selected === "saved" ? "Use Save on any headline to keep it here." : "There are no stories in this view yet.";
  byId("brief-empty").hidden = !!stories.length;
  appendBatch();
}

byId("brief-sources-link").addEventListener("click", () => { directory.open = true; });
more.addEventListener("click", () => appendBatch(true));

try {
  const response = await fetch(new URL("feed.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) throw new Error("Feed snapshot unavailable");
  const payload = await response.json();
  const brief = payload.version === 2 ? payload : legacyBrief(payload);
  const items = new Map();
  for (const feed of brief.feeds) {
    for (const story of brief.snapshots?.[feed.id]?.items ?? []) {
      const url = safeLink(story.url);
      if (url && typeof story.title === "string" && Number.isFinite(Date.parse(story.publishedAt))) {
        items.set(story.url, { ...story, url, feed });
      }
    }
  }
  view = Object.fromEntries(Object.keys(headings).map((key) =>
    [key, (brief.views[key] ?? []).map((url) => items.get(url)).filter(Boolean)]));
  const local = new Set(view.india.map(story => story.url));
  view.global = view.all.filter(story => !local.has(story.url) && !['rbi','pib'].includes(story.feed.id) && story.feed.group !== 'India');
  const checkedDate = new Date(brief.checkedAt);
  const checked = element("time", editionDate.format(checkedDate) + " IST");
  checked.dateTime = brief.checkedAt;
  checked.title = exactDate.format(checkedDate) + " IST";
  check.replaceChildren("Last checked ", checked);
  if (brief.feeds.some(({ status }) => status === "cached" || status === "unavailable" || status === "partial")) {
    check.append(element("span", "Some feeds are delayed", "brief-delay"));
  }
  showSources(brief.feeds);
  filters.hidden = false;
  document.querySelector('.brief-tools').hidden = false;
  const initial = new URLSearchParams(location.search).get('section');
  if (Object.hasOwn(headings,initial)) selected = initial;
  function selectTab() {
    for (const option of filters.querySelectorAll('button')) option.setAttribute('aria-pressed',String(option.dataset.filter === selected));
  }
  selectTab();
  search.addEventListener('input',showView);
  byId('brief-sources-link').addEventListener('click', () => directory.querySelector('summary').focus({preventScroll:true}));
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-filter]");
    if (!button || button.dataset.filter === selected) return;
    selected = button.dataset.filter;
    selectTab();
    const url = new URL(location.href);
    if (selected === 'all') url.searchParams.delete('section'); else url.searchParams.set('section',selected);
    history.replaceState(null,'',url);
    showView();
  });
  showView();
} catch {
  check.textContent = "The latest feed could not load.";
  directory.open = true;
  byId("brief-empty").after(linked("./", "Try again", "button"));
  byId("brief-empty").textContent = "Open the source links below or try refreshing this page.";
  byId("brief-empty").hidden = false;
}
