import { onPage } from './on-page';

// NASA's official Astronomy Picture of the Day feed, newest first. No API key needed.
const FEED = 'https://science.nasa.gov/feed/apod-basic/';

onPage(() => {
  const panel = document.querySelector('[data-apod]');
  const find = <T extends Element>(name: string) => panel?.querySelector<T>(`[data-apod-${name}]`);

  function setText(name: string, value: string) {
    const el = find(name);
    if (el) el.textContent = value;
  }

  /** Feed fields contain HTML. Keep only the text, so nothing from the feed runs on this site. */
  const plainText = (html: string) =>
    (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').replace(/\s+/g, ' ').trim();

  /** Originals can be several MB, so ask NASA's image server for a 1280px version. */
  const resized = (url: string) =>
    url.includes('/content/dam/') ? `${url.replace('/content/dam/', '/dynamicimage/assets/')}?w=1280&fit=clip` : url;

  async function load() {
    try {
      const response = await fetch(FEED, { signal: AbortSignal.timeout(12_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const item = new DOMParser().parseFromString(await response.text(), 'text/xml').querySelector('item');
      const field = (name: string) => item?.getElementsByTagName(name)[0]?.textContent?.trim() ?? '';

      const title = plainText(field('title'));
      const imageUrl = field('apod:hdurl');
      const pageUrl = field('link');
      if (!title || !imageUrl.startsWith('https://')) throw new Error('Unexpected feed format');

      const image = find<HTMLImageElement>('image');
      if (image) {
        image.addEventListener('error', () => (image.src = imageUrl), { once: true });
        image.src = resized(imageUrl);
        image.alt = plainText(field('apod:alt')) || title;
        image.hidden = false;
      }
      const link = find<HTMLAnchorElement>('link');
      if (link && pageUrl.startsWith('https://')) link.href = pageUrl;

      setText('title', title);
      setText('text', plainText(field('apod:explanation')).replace(/^Explanation:\s*/, ''));
      const date = new Date(field('pubDate')).toLocaleDateString('en-US', {
        dateStyle: 'long',
        timeZone: 'America/New_York',
      });
      setText('credit', `${date} · Image: ${plainText(field('apod:credit')) || 'NASA'}`);
    } catch {
      setText('title', "Can't load today's picture");
      setText('text', "Open NASA's site to see it.");
    }
  }

  // Wait until the panel is on screen (or nearly) before downloading anything.
  if (panel) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        load();
      },
      { rootMargin: '300px' },
    );
    observer.observe(panel);
  }
});
