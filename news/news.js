const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const checkedFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function card(item) {
  const date = element("time", dateFormat.format(new Date(item.date)));
  date.dateTime = item.date;
  const source = element("p");
  source.append(element("strong", item.source), date);

  const linkLabel = item.format === "video" ? "Watch original" : "Read original";
  const link = element("a", linkLabel);
  link.href = item.url;
  link.setAttribute("aria-label", `${linkLabel}: ${item.title}`);

  const article = element("article", "", "brief-card");
  article.append(source, element("h3", item.title), link);
  const row = element("li");
  row.append(article);
  return row;
}

function renderSection(region, items, emptyMessage) {
  const list = document.getElementById(`${region}-list`);
  const status = document.getElementById(`${region}-status`);
  list.replaceChildren(...items.slice(0, 5).map(card));
  status.hidden = items.length > 0;
  status.textContent = status.hidden ? "" : emptyMessage;
}

const check = document.getElementById("brief-check");
try {
  const response = await fetch("feed.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("Feed snapshot unavailable");
  const brief = await response.json();
  const checked = element("time", `${checkedFormat.format(new Date(brief.checkedAt))} IST`);
  checked.dateTime = brief.checkedAt;
  check.replaceChildren("Feeds last checked ", checked);
  const unavailable = brief.feeds.filter((feed) => !feed.available).map((feed) => feed.shortName);
  if (brief.feeds.some((feed) => feed.usingVideoFeed)) {
    check.append(". The PIB press-release feed is unavailable. PIB India’s official video feed was checked instead.");
  }
  if (unavailable.length) check.append(`. Could not refresh ${unavailable.join(", ")}. Showing available updates.`);
  for (const region of ["india", "global"]) {
    renderSection(region, brief.sections[region], "No updates are available from these feeds yet.");
  }
} catch {
  check.textContent = "The brief could not load. Try refreshing the page.";
  for (const region of ["india", "global"]) {
    renderSection(region, [], "Use the official feed links below to find recent updates.");
  }
}
