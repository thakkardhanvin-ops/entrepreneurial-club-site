// Only the archived public site has a release ID. Local previews stay offline.
(() => {
  const script = new URL(document.currentScript.src);
  const current = script.searchParams.get('v');
  const valid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (script.origin !== location.origin || !valid(current)) return;

  const page = new URL(location.href);
  const requested = page.searchParams.get('__yes');
  if (valid(requested)) {
    page.searchParams.delete('__yes');
    history.replaceState(history.state, '', page);
  }

  const interval = 60_000;
  let checking = false;
  let updating = false;
  let pending = '';
  let retry;
  let lastInteraction = -Infinity;

  // Never dismiss a profile, reset a pitch or interrupt someone's search.
  function busy() {
    return performance.now() - lastInteraction < 2000 ||
      document.fullscreenElement || document.querySelector('dialog[open], details[open], [aria-expanded="true"], :focus:is(input,textarea,select,[contenteditable])') ||
      [...document.querySelectorAll('input[type=search], textarea, select')].some(field =>
        !field.closest('dialog:not([open]), [hidden]') &&
        (field.tagName === 'SELECT' ? field.selectedIndex > 0 : field.value)) ||
      [...document.querySelectorAll('audio, video')].some(media => !media.paused) ||
      window.getSelection()?.isCollapsed === false;
  }

  function apply() {
    clearTimeout(retry);
    if (!pending || updating || document.hidden || !navigator.onLine) return;
    if (busy()) {
      retry = setTimeout(apply, 2500);
      return;
    }
    // A new document URL also bypasses a cached index. Reloading the same
    // history entry keeps browser scroll restoration and the Back button.
    const url = new URL(location.href);
    url.searchParams.set('__yes', pending);
    history.replaceState(history.state, '', url);
    updating = true;
    location.reload();
  }

  async function check() {
    if (checking || updating || document.hidden || !navigator.onLine) return;
    checking = true;
    clearTimeout(retry);
    pending = '';
    try {
      const marker = new URL('release.json', script);
      marker.searchParams.set('check', Date.now());
      const response = await fetch(marker, {
        cache: 'no-store', credentials: 'omit', redirect: 'error',
        referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return;
      const { version } = await response.json();
      // A failed rollout must never put a visitor into a reload loop.
      if (!valid(version) || version === current || version === requested) return;
      pending = version;
      apply();
    } catch {
      // Keep the current page usable if the network or marker is unavailable.
    } finally {
      checking = false;
    }
  }

  for (const event of ['keydown', 'pointerdown', 'input', 'wheel', 'touchmove']) {
    document.addEventListener(event, () => { lastInteraction = performance.now(); }, { passive: true });
  }
  window.addEventListener('pageshow', check);
  window.addEventListener('online', check);
  document.addEventListener('visibilitychange', check);
  setInterval(check, interval);
})();
