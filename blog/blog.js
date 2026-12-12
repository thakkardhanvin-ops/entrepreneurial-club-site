const api = 'https://yes-club-blog.yesbhisclub.workers.dev';
const articles = document.querySelector('#blog-articles');
const masthead = document.querySelector('.blog-masthead');
const status = document.querySelector('#blog-status');
const params = new URLSearchParams(location.search);
const post = params.get('post');
const page = Number(params.get('page') ?? 1);
const idPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const humanDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' });

function element(tag, className, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label) node.textContent = label;
  return node;
}

function link(label, href, className) {
  const node = element('a', className, label);
  node.href = href;
  return node;
}

function byline(article) {
  const line = element('p', 'blog-byline');
  const time = element('time', '', humanDate.format(article.published));
  time.dateTime = new Date(article.published).toISOString();
  const author = window.findYesMember?.(article.author?.id ?? article.byline) ?? article.author;
  const name = author?.name ?? article.byline;
  line.append('By ');
  if (author?.id) line.append(link(name, `../?member=${encodeURIComponent(author.id)}#members`));
  else line.append(name);
  if (author?.role) line.append(` · ${author.role}`);
  line.append(' · ', time);
  return line;
}

function articleImage(image, lazy = false) {
  const img = element('img');
  img.src = `${api}/media/public/${image.id}`;
  img.alt = image.alt;
  img.decoding = 'async';
  if (lazy) img.loading = 'lazy';
  return img;
}

function figure(image, lazy) {
  const imageFigure = element('figure');
  imageFigure.append(articleImage(image, lazy));
  if (image.caption) imageFigure.append(element('figcaption', '', image.caption));
  return imageFigure;
}

async function load(path) {
  const response = await fetch(api + path, { credentials: 'omit' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Blog service unavailable');
  return response.json();
}

async function showArticle() {
  const article = idPattern.test(post) ? await load(`/api/posts/${post}`) : null;
  if (!article) {
    status.textContent = 'This article is unavailable.';
    articles.append(link('Back to the Blog', './', 'blog-back'));
    return;
  }
  document.title = `${article.title} | YES Blog`;
  const description = document.querySelector('meta[name="description"]');
  if (article.summary) description.content = article.summary;
  document.querySelector('link[rel="canonical"]').href = new URL(`?post=${post}`, location.href).href;
  const content = element('article', 'blog-article');
  content.append(link('← All articles', './', 'blog-back'), element('h1', '', article.title), byline(article));
  if (article.summary) content.append(element('p', 'blog-deck', article.summary));
  if (article.cover) content.append(figure(article.cover, false));
  const body = element('div', 'blog-body');
  for (const block of article.blocks) {
    if (block.type === 'image') body.append(figure(block, true));
    else for (const paragraph of block.text.split(/\r?\n/).filter(Boolean)) body.append(element('p', '', paragraph));
  }
  content.append(body);
  masthead.hidden = true;
  status.textContent = '';
  status.hidden = true;
  articles.replaceChildren(content);
}

async function showList() {
  const current = Number.isInteger(page) && page >= 1 && page <= 2000 ? page : 1;
  const result = await load(`/api/posts?page=${current}`);
  if (!result.articles.length) {
    status.textContent = current === 1 ? 'No articles have been published yet.' : 'There are no articles on this page.';
  } else {
    const list = element('ul', 'blog-list');
    for (const article of result.articles) {
      const row = element('li', 'blog-card');
      const heading = element('h2');
      heading.append(link(article.title, `?post=${article.id}`));
      const copy = element('div', 'blog-card-copy');
      copy.append(byline(article), heading);
      if (article.summary) copy.append(element('p', '', article.summary));
      if (article.cover) row.append(articleImage(article.cover, true));
      row.append(copy);
      list.append(row);
    }
    status.textContent = '';
    status.hidden = true;
    articles.append(list);
  }
  if (current === 1 && !result.hasNext) return;
  const navigation = element('nav', 'blog-pagination');
  navigation.setAttribute('aria-label', 'Blog pages');
  if (current > 1) navigation.append(link('← Newer articles', current === 2 ? './' : `?page=${current - 1}`));
  if (result.hasNext) navigation.append(link('Older articles →', `?page=${current + 1}`));
  articles.append(navigation);
}

try {
  if (post !== null) await showArticle();
  else await showList();
} catch {
  status.textContent = 'The Blog could not load. Please refresh and try again.';
}
