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

// Keep private preview paths and already-versioned directory photos intact.
const release = new URL(document.currentScript.src).searchParams.get("v");
const assetUrl = path => /^[0-9a-f]{40}$/.test(release) ? path + "?v=" + release : path;

function imageSource(value) {
  return webUrl(value) || (/^assets\/[\w./-]+$/.test(value) ? assetUrl(value) : "");
}

function documentUrl(value) {
  return webUrl(value) || (/^assets\/[\w-]+\.pdf$/i.test(value) ? assetUrl(value) : "");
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
const headline = document.getElementById("headline");
const title = [content.headline, content.headlineAccent].filter(Boolean).join(" ");
if (headline.textContent.trim().replace(/\s+/g," ") !== title) headline.textContent = title;
document.getElementById("hero-intro").textContent = content.introduction;
document.querySelectorAll(".join-info,#registration-eligibility").forEach(node => node.textContent = content.eligibility);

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
  // The optional calendar export requires a confirmed start and end with a time zone.
  const stamp = value => new Date(value).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
  const calendarTime = value => typeof value === "string" && /T.*(Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
  if (calendarTime(upcoming.start) && calendarTime(upcoming.end) && Date.parse(upcoming.end)>Date.parse(upcoming.start)) {
    const label = upcoming.title.replaceAll("\\","\\\\").replaceAll(",","\\,").replaceAll(";","\\;").replace(/[\r\n]+/g," ");
    const calendar = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//YES//Club activities//EN","BEGIN:VEVENT",
      "UID:yes-"+Date.parse(upcoming.start)+"@thakkardhanvin-ops.github.io","DTSTAMP:"+stamp(Date.now()),
      "DTSTART:"+stamp(upcoming.start),"DTEND:"+stamp(upcoming.end),"SUMMARY:"+label,
      ...(eventUrl ? ["URL:"+eventUrl] : []),"END:VEVENT","END:VCALENDAR",""].join("\r\n");
    const download = link("Add to calendar", URL.createObjectURL(new Blob([calendar],{type:"text/calendar;charset=utf-8"})), "text-link calendar");
    download.download = "YES-activity.ics";
    details.append(download);
  }
}

// Reserve each image's dimensions, but only request the file as its section approaches.
function loadPhoto(image) {
  if (!image.dataset.src) return;
  mediaObserver?.unobserve(image);
  image.src = image.dataset.src;
  delete image.dataset.src;
}
const mediaObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) loadPhoto(entry.target);
}, {rootMargin: "260px 0px"}) : null;

const viewer = document.getElementById("gallery");
let photos = [];
let current = 0;
function selectImage(i) {
  current = (i + photos.length) % photos.length;
  const photo = photos[current];
  const original = photo.querySelector("img");
  const enlarged = viewer.querySelector("img");
  loadPhoto(original);
  enlarged.src = original.src;
  enlarged.alt = original.alt;
  viewer.querySelector("figcaption").textContent = photo.querySelector("figcaption")?.textContent || original.alt;
  viewer.querySelector("span").textContent = (current+1) + " / " + photos.length;
}
function openGallery(figure) {
  photos = [...figure.closest(".project-card").querySelectorAll(".project-media")];
  viewer.querySelector("div").hidden = photos.length < 2;
  selectImage(photos.indexOf(figure));
  viewer.showModal();
}
for (const step of viewer.querySelectorAll("[data-step]")) {
  step.addEventListener("click", () => selectImage(current + Number(step.dataset.step)));
}
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") selectImage(current-1);
  if (event.key === "ArrowRight") selectImage(current+1);
});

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
  image.dataset.src = src;
  if (mediaObserver && media.width && media.height) mediaObserver.observe(image);
  else loadPhoto(image);
  const zoom = element("button", "zoom");
  zoom.type = "button";
  zoom.setAttribute("aria-label", "Enlarge " + image.alt);
  zoom.setAttribute("aria-haspopup", "dialog");
  zoom.append(image);
  zoom.addEventListener("click", () => openGallery(figure));
  figure.append(zoom);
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
      slide.inert = !reducedMotion.matches && !current;
      slide.setAttribute("aria-hidden", String(!reducedMotion.matches && !current));
    });
  }

  function syncRotation() {
    window.clearInterval(rotationTimer);
    if (!inView || document.hidden || reducedMotion.matches || slides.length < 2) return;
    rotationTimer = window.setInterval(() => {
      if (slideshow.contains(document.activeElement) || viewer.open) return;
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
  if (!mediaObserver) {showPhoto(0); slideshow.append(...slides); return slideshow;}
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= visibleFraction;
    if (inView) {
      for (const slide of slides) {
        const img = slide.querySelector("img");
        img.loading = "eager";
        loadPhoto(img);
      }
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

function renderProject(project,index) {
  const card = element("article", "project-card");
  if (/^[a-z][a-z0-9-]*$/.test(project.id ?? "")) card.id = project.id;
  const cover = renderProjectCover(project);
  if (cover) {
    const print = element("div","project-print");
    print.append(cover);
    card.append(print);
  }
  if (card.id) document.getElementById("project-index").append(link(project.shortTitle || project.title,"#"+card.id));

  const body = element("div", "project-body");
  const copy = element("div", "project-copy");
  const kicker = element("p", "project-kicker");
  kicker.append(element("span","number",String(index+1).padStart(2,"0")), project.context || "");
  copy.append(kicker);
  copy.append(element("h3", "project-title", project.title));
  if (project.summary) copy.append(element("p", "project-summary", project.summary));
  const inside = element("details", "project-inside");
  inside.append(element("summary", "", project.presentation ? "Inside the pitch" : "More from the visit"));
  if (project.details) inside.append(element("p", "", project.details));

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
    inside.append(list);
  }

  const photos = (project.gallery ?? []).map((media) => renderProjectImage(media, project.title)).filter(Boolean);
  if (photos.length) {
    const gallery = element("div", "project-gallery");
    gallery.append(...photos);
    inside.append(gallery);
    card.classList.add("project-card--gallery");
  }

  const source = webUrl(project.url);
  const sourceLink = source
    ? link(project.linkLabel || "Read more about " + project.title, source, "text-link project-link")
    : null;
  const presentation = documentUrl(project.presentation);
  const linksInCredits = Boolean(beats.length || presentation);
  body.append(copy);

  const team = (project.team ?? []).filter((name) => name.trim());
  if (team.length || presentation || (sourceLink && linksInCredits)) {
    const credits = element("div", "project-credits");
    if (team.length) {
      const names = element("ul", "project-team");
      for (const name of team) {
        const person = window.findYesMember(name);
        const item = element("li");
        // Keep the historical credit as text until the directory permits a profile link.
        item.textContent = person?.name ?? name;
        if (person?.id) creditLinks.push({ item, id: person.id });
        names.append(item);
      }
      credits.append(element("h4", "", project.teamName || "Project team"), names);
    }
    if (team.length) inside.append(credits);
    if (presentation || (sourceLink && linksInCredits)) {
      const actions = element("div", "project-actions");
      if (presentation) {
        actions.append(link("View full presentation (PDF)", presentation, "button primary"));
      }
      if (sourceLink) actions.append(sourceLink);
      body.append(actions);
    }

  }
  if (sourceLink && !linksInCredits) body.append(sourceLink);
  card.append(body);
  if (inside.children.length > 1) card.append(inside);
  return card;
}

const memberProfile = document.getElementById("member-profile");
const memberProfileContent = document.getElementById("member-profile-content");
const creditLinks = [];
const directoryUrl = "https://yes-club-blog.yesbhisclub.workers.dev/members/public";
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
  for (const paragraph of paragraphs) {
    const quote = paragraph.match(/(“[^”]+”)$/);
    story.append(element("p", "", quote ? paragraph.slice(0,quote.index) : paragraph));
    if (quote) story.append(element("blockquote", "marker",quote[1]));
  }
} else {
  story.append(emptyState("Founding story coming soon", "We’ll share how the club started and what brought its founding members together."));
}

function renderMemberPhoto(member, tag = "div") {
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const placeholder = element("span", "photo-initials");
  // Keep decorative monograms out of the name of the profile button.
  if (tag === "span") placeholder.dataset.initials = initials;
  else placeholder.textContent = initials;
  placeholder.setAttribute("aria-hidden", "true");
  const photo = element(tag, "member-photo");
  const source = imageSource(member.photo);
  if (source) {
    const image = element("img");
    image.alt = member.photoAlt || "Portrait of " + member.name;
    image.width = 400;
    image.height = 300;
    image.loading = "lazy";
    image.decoding = "async";
    if (source.startsWith(directoryUrl + "/photo/")) image.crossOrigin = "anonymous";
    image.addEventListener("error", () => image.replaceWith(placeholder), { once: true });
    image.src = source;
    photo.append(image);
  } else {
    photo.append(placeholder);
  }
  return photo;
}

function memberDetails(member, showDepartment = true) {
  return [
    member.role?.trim() && element("p", "muted", member.role),
    showDepartment && member.department?.trim() && element("p", "member-department", member.department),
  ].filter(Boolean);
}

function memberProfileButton(member, className, label, collection) {
  const open = element("button", className, label);
  open.type = "button";
  open.setAttribute("aria-label", "View profile for " + member.name);
  open.setAttribute("aria-haspopup", "dialog");
  open.setAttribute("aria-controls", memberProfile.id);
  function display(member) {
    const heading = element("div", "profile-heading");
    const identity = element("div");
    const name = element("h2", "", member.name);
    name.id = "member-profile-name";
    identity.append(name, ...memberDetails(member));
    heading.append(renderMemberPhoto(member), identity);
    memberProfileContent.replaceChildren(heading);
    const bio = member.bio?.trim();
    if (bio) memberProfileContent.append(element("p", "member-bio", bio));
    const work = projects.filter(project => project.id && member.id && project.team?.includes(member.id));
    if (work.length) {
      const section = element("section","contributions");
      section.append(element("h3","","Projects"));
      for (const project of work) {
        const a = link(project.title, "#"+project.id);
        a.addEventListener("click", () => memberProfile.close());
        section.append(a);
      }
      memberProfileContent.append(section);
    }
    if (member.id) {
      const copy = element("button","button","Copy profile link");
      copy.type = "button";
      copy.setAttribute("aria-live","polite");
      copy.addEventListener("click", async () => {
        const url = new URL("?member=" + encodeURIComponent(member.id) + "#members", location.href);
        await window.copyYesLink(copy, url.href);
        if (memberProfile.open && copy.isConnected && document.activeElement === document.body) {
          memberProfile.querySelector(".profile-close").focus({preventScroll:true});
        }
      });
      memberProfileContent.append(copy);
    }
  }
  open.addEventListener("click", () => {
    display(member);
    if (collection?.length > 1) profileNavigation(member, collection, display);
    open.focus({ preventScroll: true });
    memberProfile.showModal();
  });
  return open;
}

function renderMember(member, { compact = false } = {}) {
  const card = element("li", "member-card");
  const info = element("div", "member-info");
  const details = memberDetails(member, !compact);
  info.append(element("h4", "", member.name), ...details);
  if (!details.length) info.append(element("p", "muted", "Role coming soon"));
  card.append(renderMemberPhoto(member), info, memberProfileButton(member, "member-open", "View profile"));
  return card;
}

// Let the initial deep link settle without a second smooth scroll when the
// roster arrives. Subsequent clicks still use the site's normal motion.
if (location.hash === '#members') {
  document.documentElement.classList.add('initial-roster');
  window.addEventListener('load', async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (location.hash === '#members') document.getElementById('members').scrollIntoView({behavior:'instant'});
      requestAnimationFrame(() => document.documentElement.classList.remove('initial-roster'));
    });
  }, {once:true});
}

function renderCoreTeam(members, profileButtons) {
  // The shared roster still owns every record. Only the order within a group
  // depends on these IDs. New members retain their order from the roster.
  const order = new Map([
    'bhavishna','dhanvin','akshara','avirbhav','jenny','ryan',
    'aadya','hansika','shriyansh','zainab','mayur','lavanya','pranati',
    'ayushi','ananya','janvi','khushi'
  ].map((id,i)=>[id,i]));
  const groups = ['Directors','Chiefs','Heads'].map(title=>({
    title, key:title.toLowerCase(), people:[]
  }));
  const rank = person => order.get(person.id) ?? Infinity;
  for (const person of [...members].sort((a,b)=>rank(a)-rank(b))) {
    const designation = person.role?.match(/\b(director|chief|head)\b/i)?.[1];
    const group = groups.find(g => g.key === designation?.toLowerCase() + 's');
    if (!group) {
      console.error('Review the Core Team roster for a designation outside Directors, Chiefs and Heads.');
      continue;
    }
    group.people.push(person);
  }
  const section = element('section','member-group core');
  section.id='core-team';
  section.setAttribute('aria-labelledby','core-title');
  const head = element('div','core-intro');
  const title=element('h3','', 'Core Team');
  title.id='core-title';
  head.append(title);
  const mark=element('img','core-flight');
  mark.src = assetUrl("assets/core-flight.svg");
  mark.width=494; mark.height=139; mark.alt='';
  head.append(mark);
  const label = document.getElementById('members-title');
  label.classList.add('marker');
  const switcher=element('div','core-tabs');
  switcher.setAttribute('role','tablist');
  switcher.setAttribute('aria-labelledby',title.id);
  const board=element('div','core-board');
  section.append(head,switcher,board);
  const wide=matchMedia('(min-width: 57rem)');
  let active=0;

  function select(index,focus=false) {
    active=index;
    switcher.hidden=wide.matches;
    for (const [i,group] of groups.entries()) {
      const {tab, column,heading}=group;
      tab.setAttribute('aria-selected',String(index===i));
      tab.tabIndex=index===i?0:-1;
      column.hidden=!wide.matches&&index!==i;
      column.setAttribute('aria-labelledby',wide.matches?heading.id:tab.id);
      if(wide.matches) column.removeAttribute('role');
      else column.setAttribute('role','tabpanel');
      for(const name of column.querySelectorAll('.member-info h4')) {
        if(wide.matches) name.setAttribute('aria-level','5');
        else name.removeAttribute('aria-level');
      }
    }
    if(focus) groups[index].tab.focus({preventScroll:true});
  }
  for (const [i,group] of groups.entries()) {
    const {title,key,people}=group;
    const tab = group.tab=element('button','core-tab',title);
    tab.type='button';
    tab.id='tab-'+key;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','core-'+key);
    tab.addEventListener('click',()=>select(i));
    tab.addEventListener('keydown',event=>{
      const n=groups.length;
      const target={ArrowRight:(i+1)%n, ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[event.key];
      if(!Number.isInteger(target)) return;
      event.preventDefault();
      select(target,true);
    });
    switcher.append(tab);
    const column = group.column=element('section','core-column');
    column.id='core-'+key;
    column.dataset.group=key;
    column.style.setProperty('--core-rows',String(people.length+1));
    const cap=element('div','core-cap');
    const heading=group.heading=element('h4','',title);
    heading.id='title-'+key;
    const count=element('span','core-count',String(people.length));
    cap.append(heading,count);
    const list=element('ul','core-list');
    list.setAttribute('role','list');
    for (const member of people) {
      const card = renderMember(member, { compact: true });
      card.dataset.member=member.id;
      const button=card.querySelector('.member-open');
      // A link from the Blog or a project can point to a non-default tab.
      button.addEventListener('click',()=>select(i),{capture:true});
      profileButtons.set(member.id,button);
      list.append(card);
    }
    column.append(cap,list);
    board.append(column);
  }
  wide.addEventListener('change',()=>{
    const focused = groups.findIndex(group=>group.column.contains(document.activeElement));
    const fromTabs=switcher.contains(document.activeElement);
    select(focused<0?active:focused);
    if(fromTabs&&wide.matches) groups[active].column.querySelector('.member-open')?.focus({preventScroll:true});
  });
  select(0);
  return section;
}

const groups = document.getElementById("member-groups");

function profileNavigation(member, collection, display) {
  let index = collection.indexOf(member);
  const nav = element("div", "yearbook-controls yearbook-profiles");
  const prev = element("button", "yearbook-prev");
  const next = element("button", "yearbook-next");
  const position = element("span", "yearbook-range");
  position.setAttribute("role", "status");
  const arrow = document.querySelector("#yearbook-template").content.querySelector(".yearbook-browse svg");
  const count = () => position.textContent = (index + 1) + " of " + collection.length;
  function move(step) {
    index = (index + step + collection.length) % collection.length;
    display(collection[index]);
    count();
    memberProfile.scrollTop = 0;
  }
  for (const b of [prev, next]) {
    b.type = "button";
    b.setAttribute("aria-label", b === prev ? "Previous profile" : "Next profile");
    b.append(arrow.cloneNode(true));
    b.onclick = () => move(b === prev ? -1 : 1);
  }
  count();
  nav.append(prev, position, next);
  memberProfile.append(nav);
  memberProfileContent.setAttribute("aria-live", "polite");
  const keydown = event => {
    if (!memberProfile.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  };
  document.addEventListener("keydown", keydown);
  memberProfile.addEventListener("close", () => {
    nav.remove();
    memberProfileContent.removeAttribute("aria-live");
    document.removeEventListener("keydown", keydown);
  }, { once: true });
}

// Use the same authorised image, initials, profile and copy link as the rest
// of the public roster. The directory only supplies a name and optional crop.
function yearbookPerson(member, collection) {
  const button = memberProfileButton(member, "yearbook-person", "", collection);
  const [first, ...rest] = member.name.split(/\s+/);
  const name = element("span", "yearbook-name");
  name.append(element("span", "", first));
  if (rest.length) name.append(" ", element("span", "", rest.join(" ")));
  const photo = renderMemberPhoto(member, "span");
  photo.setAttribute("aria-hidden", "true");
  button.append(photo, name);
  return button;
}

function searchableYearbook(dialog, browse, members) {
  const search = dialog.querySelector("input");
  const list = dialog.querySelector(".yearbook-results");
  const status = dialog.querySelector(".yearbook-count");
  const normal = s => s.normalize("NFKC").toLowerCase().trim();
  const names = members.map(m => normal(m.name));
  function filter() {
    const terms = normal(search.value).split(/\s+/);
    const matches = members.filter((_, i) => terms.every(term => names[i].includes(term)));
    list.replaceChildren(...matches.map(person => yearbookPerson(person, matches)));
    status.textContent = matches.length ? matches.length + " of " + members.length + " members" : "No matching members.";
    if (!matches.length) {
      const clear = element("button", "text-link", "Clear search");
      clear.type = "button";
      clear.onclick = () => { search.value = ""; filter(); search.focus(); };
      list.append(clear);
    }
    list.scrollTop = 0;
  }
  search.addEventListener("input", filter);
  browse.querySelector("span").textContent = "View all " + members.length;
  browse.onclick = () => {
    browse.focus({ preventScroll: true });
    search.value = "";
    filter();
    dialog.showModal();
  };
  dialog.addEventListener("close", () => list.replaceChildren());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}

function yearbook(members, key) {
  const section = document.getElementById("yearbook-template").content.firstElementChild.cloneNode(true);
  const row = section.querySelector(".yearbook-row");
  const controls = section.querySelector(".yearbook-controls");
  const browse = section.querySelector(".yearbook-browse");
  const directory = section.querySelector("dialog");
  const arrow = browse.querySelector("svg");
  if (members.length > 1) searchableYearbook(directory, browse, members);
  else { browse.remove(); directory.remove(); }
  if (!members.length) {
    row.replaceWith(element("p", "muted yearbook-empty", "Member profiles will appear here once they’re approved for the website."));
    controls.remove();
    return { section };
  }

  const current = members.find(m => m.id === key) ?? window.findYesMember(key, [{members}]);
  let offset = Math.max(0, members.indexOf(current));
  let size = 0;
  const range = controls.querySelector(".yearbook-range");
  const prev = controls.querySelector(".yearbook-prev");
  const next = controls.querySelector(".yearbook-next");
  prev.append(arrow.cloneNode(true));
  next.append(arrow.cloneNode(true));
  function paint(step = 0) {
    const width = groups.clientWidth;
    const capacity = Math.min(10, Math.max(width < 305 ? 2 : 3, Math.floor(width / 112)));
    if (size === capacity && !step) return;
    size = capacity;
    const pages = Math.ceil(members.length / size);
    const page = (Math.floor(offset / size) + step + pages) % pages;
    offset = page * size;
    const visible = members.slice(offset, offset + size);
    row.style.setProperty("--slots", size);
    row.replaceChildren(...visible.map(member => yearbookPerson(member, members)));
    controls.hidden = pages < 2;
    const end = offset + visible.length;
    range.textContent = (offset + 1) + "–" + end + " of " + members.length;
    controls.style.setProperty("--progress", (100 * end / members.length) + "%");
    if (step && row.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      row.animate([{ opacity: .4, transform: "translateX(" + (step * 10) + "px)" },
        { opacity: 1, transform: "none" }], { duration: 190 });
    }
  }
  prev.onclick = () => paint(-1);
  next.onclick = () => paint(1);
  // No wheel listener or preventDefault. Vertical gestures scroll to Achievements.
  let start;
  row.addEventListener("touchstart", e => { start = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  row.addEventListener("touchcancel", () => { start = null; }, {passive:true});
  row.addEventListener("touchend", e => {
    if (!start || controls.hidden) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(45, 1.8 * Math.abs(dy))) paint(dx < 0 ? 1 : -1);
  }, {passive:true});
  paint();
  new ResizeObserver(() => paint()).observe(groups);
  return { section, requested: current && row.children[members.indexOf(current) - offset] };
}

function directoryGroups({ profiles, hidden }) {
  const excluded = new Set(hidden);
  const updates = new Map();
  const additions = [];
  for (const row of profiles) {
    const id = row?.id;
    if (typeof id !== "string" || updates.has(id) || excluded.has(id)) continue;
    // Accept only the public image endpoint. Never copy response fields into a profile wholesale.
    const photo = typeof row.photo === "string" && row.photo.startsWith(directoryUrl + "/photo/")
      && /^[a-f0-9-]{36}(?:\?v=\d+)?$/.test(row.photo.slice((directoryUrl + "/photo/").length)) ? row.photo : "";
    updates.set(id, photo);
    if (/^club-[a-f0-9-]{36}$/.test(id) && typeof row.name === "string" && row.name.trim()) {
      additions.push({ id, name: row.name.trim(), role: "Club Member", photo });
    }
  }
  // Keep the established IDs, spellings, designations and work of the Core Team.
  const roster = content.memberGroups.map(group => ({
    title: group.title,
    members: group.members.filter(member => member.name?.trim() && !excluded.has(member.id))
      .map(member => updates.has(member.id) ? { ...member, photo: updates.get(member.id) } : member),
  }));
  return { roster, additions };
}

function renderGroup({title, members}, profileButtons) {
  if (title === "Core Team") return renderCoreTeam(members, profileButtons);
  const section = element("section", "member-group");
  const list = element("ul", "member-grid");
  const cards = members.map(member => renderMember(member));
  members.forEach((member, index) => {
    if (member.id) profileButtons.set(member.id, cards[index].querySelector(".member-open"));
  });
  list.setAttribute("role", "list");
  list.append(...cards);
  section.append(element("h3", "", title));
  section.append(list);
  return section;
}

async function loadDirectory() {
  const status = element("p", "muted", "Loading member profiles…");
  status.setAttribute("role", "status");
  groups.replaceChildren(status);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  let directory;
  try {
    const response = await fetch(directoryUrl, {
      credentials: "omit", cache: "no-store", redirect: "error", signal: controller.signal,
    });
    if (!response.ok) throw Error();
    directory = await response.json();
    if (!Array.isArray(directory?.profiles) || !Array.isArray(directory?.hidden)) throw Error();
  } catch {
    // A missing restriction list must never restore a hidden student profile.
    status.textContent = "The member directory is temporarily unavailable. ";
    const retry = element("button", "reset", "Try again");
    retry.type = "button";
    retry.addEventListener("click", loadDirectory, { once: true });
    status.append(retry);
    for (const group of content.memberGroups) {
      if (group.title === "Mentors & advisors") groups.append(renderGroup(group, new Map()));
    }
    return;
  } finally {
    clearTimeout(timeout);
  }
  const { roster, additions } = directoryGroups(directory);
  const profileButtons = new Map();
  const key = new URLSearchParams(location.search).get("member");
  const book = document.getElementById("yearbook-template") && yearbook(additions, key);
  // Keep the same reading and keyboard order even with older cached HTML.
  const sections = roster.filter(group => group.members.length);
  const mentors = sections.findIndex(group => group.title === "Mentors & advisors");
  const rendered = sections.map(group => renderGroup(group, profileButtons));
  if (book || additions.length) {
    const club = book?.section ?? renderGroup({ title: "Club Members", members: additions }, profileButtons);
    rendered.splice(mentors < 0 ? rendered.length : mentors, 0, club);
  }
  groups.replaceChildren(...rendered);
  for (const { item, id } of creditLinks) {
    const person = window.findYesMember(id, roster);
    if (person) item.replaceChildren(memberProfileButton(person, "story-profile-link", person.name));
  }
  const open = profileButtons.get(key) ?? profileButtons.get(window.findYesMember(key, roster)?.id) ?? book?.requested;
  if (book && (location.hash === "#club-members" || open && open === book.requested)) {
    book.section.scrollIntoView({block:"center",behavior:"instant"});
  }
  if (open && !memberProfile.open) {
    open.click();
    memberProfile.addEventListener("close", () => {
      const url = new URL(location.href);
      url.searchParams.delete("member");
      history.replaceState(null, "", url);
    }, { once: true });
  }
}
loadDirectory();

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

}
if (!contact.children.length) {
  contact.append(element("p", "status", "Club email and interest form coming soon"));
}

function registrationLink(label, href, className) {
  const anchor = link(label, href, className);
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.setAttribute("aria-label", label + " (opens in a new tab)");
  return anchor;
}
if (!interestFormUrl) document.querySelectorAll(".join-info,.form-note,#registration-eligibility").forEach(node => node.hidden = true);

// Handle project links created after HTML parsing, including links from member dialogs.
const target = document.getElementById(location.hash.slice(1));
if (target?.matches(".project-card") && !memberProfile.open) {
  requestAnimationFrame(() => target.scrollIntoView({behavior:"instant"}));
}
