(() => {
  'use strict';
  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.menu');
  const nav = header.querySelector('#nav');
  const desktop = matchMedia('(min-width:61rem)');
  const toggleMenu = open => {
    header.classList.toggle('opened', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('opened')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false);
  });
  desktop.addEventListener('change', () => toggleMenu(false));

  // Only reveal the compact shortcut after leaving the first screen.
  const back = document.createElement('a');
  back.href = '#top';
  back.className = 'back-top';
  back.textContent = '↑';
  back.setAttribute('aria-label', 'Back to top');
  back.hidden = true;
  document.body.append(back);
  const sections = [...nav.querySelectorAll('a[href^="#"]')].map(a => [a,document.querySelector(a.hash)]);
  const footer = document.querySelector('.site-footer');
  let pending = false;
  function position() {
    const active = sections.find(([,s]) => {
      if (!s) return false;
      const {top,bottom} = s.getBoundingClientRect();
      return top <= innerHeight*.35 && bottom > innerHeight*.35;
    });
    for (const [a] of sections) {
      if (active?.[0] === a) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    back.hidden = scrollY < innerHeight || footer.getBoundingClientRect().top < innerHeight;
    pending = false;
  }
  addEventListener('scroll', () => {if (!pending) {pending=true; requestAnimationFrame(position);}}, {passive:true});
  position();

  window.copyYesLink = async (button,url) => {
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(url);
      button.textContent = 'Link copied';
      button.disabled = true;
      setTimeout(() => {button.textContent = label;button.disabled = false},1800);
    } catch {
      window.prompt('Copy the link',url);
    }
  };
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }
  // Preserve the existing production-only analytics integration. Never collect preview visits.
  if (location.origin === 'https://thakkardhanvin-ops.github.io' && document.body.dataset.analytics) {
    const tag = document.createElement('script');
    tag.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    tag.dataset.cfBeacon = JSON.stringify({token:document.body.dataset.analytics});
    document.head.append(tag);
  }
})();
