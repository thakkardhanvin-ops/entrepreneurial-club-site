"use strict";

const content = window.clubContent;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function emptyState(title, detail) {
  const box = element("div", "empty-state");
  box.append(element("p", "empty-title", title));
  if (detail) box.append(element("p", "muted", detail));
  return box;
}

function webUrl(value) {
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    return url.href;
  } catch {
    return "";
  }
}

function imageSource(value) {
  return webUrl(value) || (/^assets\/[\w./-]+$/.test(value) ? value : "");
}

function documentUrl(value) {
  return webUrl(value) || (/^assets\/[\w-]+\.pdf$/i.test(value) ? value : "");
}

function link(label, href, className) {
  const anchor = element("a", className, label);
  anchor.href = href;
  return anchor;
}

const fullClubName = content.clubInitials
  ? `${content.clubName} (${content.clubInitials})`
  : content.clubName;
const titleName = content.clubInitials ? `${content.clubInitials} Club` : content.clubName;
document.title = content.schoolName
  ? `${titleName} | ${content.schoolName}`
  : `${fullClubName} | Ideas, Projects & Members`;
document.querySelectorAll("[data-club-name]").forEach((node) => {
  node.textContent = content.clubName;
});
document.getElementById("hero-title").replaceChildren(
  document.createTextNode(content.headline + " "),
  element("em", "", content.headlineAccent),
);
document.getElementById("hero-intro").textContent = content.introduction;

const upcoming = content.upcoming;
if (upcoming?.title?.trim()) {
  const details = document.getElementById("upcoming-detail");
  const eventName = element("h3", "", upcoming.title);
  const eventInfo = [upcoming.date?.trim(), upcoming.audience?.trim()].filter(Boolean).join(" · ");
  const eventUrl = webUrl(upcoming.url);
  details.replaceChildren(eventName);
  if (eventInfo) details.append(element("p", "muted", eventInfo));
  details.append(eventUrl
    ? link(upcoming.linkLabel?.trim() || "Event details", eventUrl, "text-link")
    : link("Ask about this event", "#contact", "text-link"));
}

function renderProjectImage(media, title) {
  const src = imageSource(media?.src);
  if (!src) return null;

  const figure = element("figure", "project-media");
  const image = element("img");
  image.alt = media.alt || title;
  image.loading = "lazy";
  image.decoding = "async";
  if (media.width > 0 && media.height > 0) {
    image.width = media.width;
    image.height = media.height;
  }
  image.addEventListener("error", () => figure.remove(), { once: true });
  image.src = src;
  figure.append(image);
  if (media.caption) figure.append(element("figcaption", "", media.caption));
  return figure;
}

function renderProjectCover(project) {
  const slides = [project.image, ...(project.coverPhotos ?? [])]
    .map((media) => renderProjectImage(media, project.title))
    .filter(Boolean);
  if (slides.length < 2) return slides[0];

  const slideshow = element("div", "project-slideshow");
  slideshow.setAttribute("role", "group");
  slideshow.setAttribute("aria-label", `${project.title} cover photos`);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeIndex = 0;
  let inView = false;
  let rotationTimer;
  function showPhoto(index) {
    activeIndex = index;
    slides.forEach((slide, position) => {
      const current = position === activeIndex;
      slide.classList.toggle("is-current", current);
      slide.setAttribute("aria-hidden", String(!reducedMotion.matches && !current));
    });
  }

  function syncRotation() {
    window.clearInterval(rotationTimer);
    if (!inView || document.hidden || reducedMotion.matches || slides.length < 2) return;
    rotationTimer = window.setInterval(() => {
      const nextIndex = (activeIndex + 1) % slides.length;
      if (slides[nextIndex].querySelector("img").naturalWidth) showPhoto(nextIndex);
    }, 5000);
  }

  const events = new AbortController();
  document.addEventListener("visibilitychange", syncRotation, { signal: events.signal });
  reducedMotion.addEventListener("change", () => {
    showPhoto(activeIndex);
    syncRotation();
  }, { signal: events.signal });

  const visibleFraction = .2;
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= visibleFraction;
    if (inView) {
      for (const slide of slides) slide.querySelector("img").loading = "eager";
    }
    syncRotation();
  }, { threshold: visibleFraction });

  for (const slide of slides) {
    slide.querySelector("img").addEventListener("error", () => {
      const failedIndex = slides.indexOf(slide);
      slides.splice(failedIndex, 1);
      if (slides.length < 2) {
        observer.disconnect();
        events.abort();
        window.clearInterval(rotationTimer);
      }
      if (!slides.length) {
        slideshow.remove();
        return;
      }
      const remainingIndex = failedIndex < activeIndex ? activeIndex - 1 : activeIndex;
      showPhoto(Math.min(remainingIndex, slides.length - 1));
    }, { once: true });
  }
  showPhoto(0);
  slideshow.append(...slides);
  observer.observe(slideshow);
  return slideshow;
}

function renderProject(project) {
  const card = element("article", "project-card");
  if (/^[a-z][a-z0-9-]*$/.test(project.id ?? "")) card.id = project.id;
  const cover = renderProjectCover(project);
  if (cover) card.append(cover);

  const body = element("div", "project-body");
  const copy = element("div", "project-copy");
  if (project.context) copy.append(element("p", "eyebrow", project.context));
  copy.append(element("h3", "project-title", project.title));
  if (project.summary) copy.append(element("p", "project-summary", project.summary));
  if (project.details) copy.append(element("p", "", project.details));

  const beats = (project.beats ?? []).filter((beat) => beat.title?.trim() && beat.detail?.trim());
  if (beats.length) {
    const list = element("ol", "project-beats");
    list.setAttribute("role", "list");
    list.setAttribute("aria-label", "Pitch highlights");
    for (const beat of beats) {
      const step = element("li", "project-beat");
      step.append(element("h4", "", beat.title), element("p", "", beat.detail));
      list.append(step);
    }
    body.classList.add("project-body--feature");
    copy.append(list);
  }

  const photos = (project.gallery ?? []).map((media) => renderProjectImage(media, project.title)).filter(Boolean);
  if (photos.length) {
    const gallery = element("div", "project-gallery");
    gallery.append(...photos);
    copy.append(gallery);
    card.classList.add("project-card--gallery");
  }

  const source = webUrl(project.url);
  const sourceLink = source
    ? link(project.linkLabel || "Read more about " + project.title, source, "text-link project-link")
    : null;
  const presentation = documentUrl(project.presentation);
  const linksInCredits = Boolean(beats.length || presentation);
  if (sourceLink && !linksInCredits) copy.append(sourceLink);
  body.append(copy);

  const team = (project.team ?? []).filter((name) => name.trim())
    .map((name) => window.findYesMember(name)?.name ?? name);
  if (team.length || presentation || (sourceLink && linksInCredits)) {
    const credits = element("div", "project-credits");
    if (team.length) {
      const names = element("ul", "project-team");
      names.append(...team.map((name) => element("li", "", name)));
      credits.append(element("h4", "", project.teamName || "Project team"), names);
    }
    if (presentation || (sourceLink && linksInCredits)) {
      const actions = element("div", "project-actions");
      if (presentation) {
        actions.append(link("View full presentation (PDF)", presentation, "button primary"));
      }
      if (sourceLink) actions.append(sourceLink);
      credits.append(actions);
    }
    body.append(credits);
  }
  card.append(body);
  return card;
}

const projectList = document.getElementById("project-list");
const projects = (content.projects ?? []).filter((project) => project.title?.trim());
if (projects.length) {
  projectList.append(...projects.map(renderProject));
} else {
  projectList.append(emptyState("Projects coming soon"));
}

const story = document.getElementById("story-content");
if (content.story.founded) {
  story.append(element("p", "founding-date", "Founded " + content.story.founded));
}
const paragraphs = content.story.paragraphs.filter((paragraph) => paragraph.trim());
if (paragraphs.length) {
  story.append(...paragraphs.map((paragraph) => element("p", "", paragraph)));
} else {
  story.append(emptyState("Founding story coming soon", "We’ll share how the club started and what brought its founding members together."));
}

function renderMemberPhoto(member) {
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const placeholder = element("span", "photo-initials", initials);
  placeholder.setAttribute("aria-hidden", "true");
  const photo = element("div", "member-photo");
  const source = imageSource(member.photo);
  if (source) {
    const image = element("img");
    image.alt = member.photoAlt || "Portrait of " + member.name;
    image.width = 400;
    image.height = 300;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => image.replaceWith(placeholder), { once: true });
    image.src = source;
    photo.append(image);
  } else {
    photo.append(placeholder);
  }
  return photo;
}

const memberProfile = document.getElementById("member-profile");
const memberProfileContent = document.getElementById("member-profile-content");

function memberDetails(member) {
  return [
    member.role?.trim() && element("p", "muted", member.role),
    member.department?.trim() && element("p", "member-department", member.department),
  ].filter(Boolean);
}

function memberProfileButton(member, className, label) {
  const open = element("button", className, label);
  open.type = "button";
  open.setAttribute("aria-label", "View profile for " + member.name);
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-controls", memberProfile.id);
  open.addEventListener("click", () => {
    const heading = element("div", "profile-heading");
    const identity = element("div");
    const name = element("h2", "", member.name);
    name.id = "member-profile-name";
    identity.append(name, ...memberDetails(member));
    heading.append(renderMemberPhoto(member), identity);
    memberProfileContent.replaceChildren(heading);
    const bio = member.bio?.trim();
    if (bio) memberProfileContent.append(element("p", "member-bio", bio));
    open.focus({ preventScroll: true });
    memberProfile.showModal();
  });
  return open;
}

function renderMember(member) {
  const card = element("li", "member-card");
  const info = element("div", "member-info");
  const details = memberDetails(member);
  info.append(element("h4", "", member.name), ...details);
  if (!details.length) info.append(element("p", "muted", "Role coming soon"));
  card.append(renderMemberPhoto(member), info, memberProfileButton(member, "member-open", "View profile"));
  return card;
}

function rosterFilters(section, members, cards) {
  const controls = element("div", "member-filters");
  const searchLabel = element("label");
  const searchText = element("span", "", "Search Core Team");
  searchText.id = "member-search-label";
  const search = element("input");
  search.type = "search";
  search.setAttribute("aria-labelledby", searchText.id);
  searchLabel.append(searchText, search);

  const departmentLabel = element("label");
  const departmentText = element("span", "", "Department");
  departmentText.id = "member-department-label";
  const department = element("select");
  department.setAttribute("aria-labelledby", departmentText.id);
  const all = element("option", "", "All departments");
  all.value = "";
  department.append(all);
  for (const name of new Set(members.map((member) => member.department).filter(Boolean))) {
    department.append(element("option", "", name));
  }
  departmentLabel.append(departmentText, department);
  controls.append(searchLabel, departmentLabel);

  const count = element("p", "muted member-count");
  count.setAttribute("role", "status");
  const searchableText = members.map((member) =>
    [member.name, member.role, member.department].filter(Boolean).join(" ").toLowerCase()
  );

  function filter() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let shown = 0;
    members.forEach((member, index) => {
      const matches = (!department.value || member.department === department.value)
        && terms.every((term) => searchableText[index].includes(term));
      cards[index].hidden = !matches;
      if (matches) shown++;
    });
    count.textContent = shown ? `${shown} of ${members.length} members` : "No Core Team members match.";
  }
  search.addEventListener("input", filter);
  department.addEventListener("change", filter);
  filter();
  section.append(controls, count);
}

const groups = document.getElementById("member-groups");
const profileButtons = new Map();
for (const group of content.memberGroups) {
  const members = group.members.filter((member) => member.name?.trim());
  if (!members.length) continue;
  const section = element("section", "member-group");
  const list = element("ul", "member-grid");
  const cards = members.map(renderMember);
  members.forEach((member, index) => {
    if (member.id) profileButtons.set(member.id, cards[index].querySelector(".member-open"));
  });
  list.setAttribute("role", "list");
  list.append(...cards);
  section.append(element("h3", "", group.title));
  if (group.title === "Core Team") rosterFilters(section, members, cards);
  section.append(list);
  groups.append(section);
}

const linkedMember = window.findYesMember(new URLSearchParams(location.search).get("member"));
profileButtons.get(linkedMember?.id)?.click();

const founders = (content.story.founders ?? []).map((id) => window.findYesMember(id)?.name ?? id);
if (founders.length) {
  const credit = element("p", "", "YES was founded by ");
  const names = new Intl.ListFormat("en-IN").formatToParts(founders);
  for (const part of names) {
    const member = part.type === "element" ? window.findYesMember(part.value) : null;
    credit.append(member ? memberProfileButton(member, "story-profile-link", part.value) : part.value);
  }
  credit.append(".");
  story.append(credit);
}

const achievements = document.getElementById("achievement-list");
const milestones = content.achievements.filter((entry) => entry.title?.trim());
if (milestones.length) {
  const list = element("ul", "achievement-items");
  for (const entry of milestones) {
    const row = element("li");
    if (entry.date) row.append(element("p", "achievement-date", entry.date));
    row.append(element("h3", "", entry.title));
    if (entry.issuer) row.append(element("p", "muted", entry.issuer));
    if (entry.summary) row.append(element("p", "", entry.summary));
    const url = documentUrl(entry.url);
    if (url) row.append(link(entry.linkLabel || "Read more about " + entry.title, url, "text-link"));
    list.append(row);
  }
  achievements.append(list);
} else {
  achievements.append(emptyState("No achievements published yet", "Club projects, events, and milestones will be shared here."));
}

const testimonials = (content.testimonials ?? []).filter(
  (entry) => entry.quote?.trim() && entry.name?.trim(),
);
if (testimonials.length) {
  const testimonialList = document.getElementById("testimonial-list");
  for (const entry of testimonials) {
    const item = element("li");
    const figure = element("figure");
    const quote = element("blockquote");
    const attribution = element("figcaption");
    quote.append(element("p", "", entry.quote));
    attribution.append(element("strong", "", entry.name));
    if (entry.role) attribution.append(element("span", "muted", entry.role));
    figure.append(quote, attribution);
    item.append(figure);
    testimonialList.append(item);
  }
  document.getElementById("testimonials").hidden = false;
}

const resourceList = document.getElementById("resource-list");
let interestFormUrl = "";
for (const resource of content.resources) {
  const row = element("li", "resource-row");
  const label = element("div", "resource-label");
  const url = webUrl(resource.url);
  if (!interestFormUrl && resource.purpose === "join" && url.startsWith("https://")) {
    interestFormUrl = url;
  }
  label.append(
    url ? (resource.purpose === "join" ? registrationLink(resource.title, url, "resource-title") : link(resource.title, url, "resource-title")) : element("span", "resource-title", resource.title),
    element("span", "muted", resource.type),
  );
  row.append(label);
  if (!url) row.append(element("span", "status", "Link coming soon"));
  resourceList.append(row);
}
if (!resourceList.children.length) {
  const row = element("li");
  row.append(emptyState("Resource links coming soon"));
  resourceList.append(row);
}

document.getElementById("contact-message").textContent = content.contact.message;
const contact = document.getElementById("contact-actions");
const email = content.contact.email.trim();
if (interestFormUrl) {
  const heroJoin = document.getElementById("hero-join");
  if (heroJoin) heroJoin.textContent = "Join YES";
  document.getElementById("registration-eligibility")?.removeAttribute("hidden");
  contact.append(registrationLink("Join YES", interestFormUrl, "button primary"));
}
if (/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) {
  const mailto = "mailto:" + email;
  const emailLink = link(email, mailto, interestFormUrl ? "text-link" : "button primary");
  emailLink.setAttribute("aria-label", "Email the club at " + email);
  contact.append(emailLink);
  document.getElementById("footer-email")?.append(link(email, mailto, "footer-email-link"));
}
if (!contact.children.length) {
  contact.append(element("p", "status", "Club email and interest form coming soon"));
}

function registrationLink(label, href, className) {
  const anchor = link(label, href, className);
  anchor.target = "_blank";
  anchor.rel = "noopener";
  anchor.setAttribute("aria-label", label + " (opens in a new tab)");
  return anchor;
}
