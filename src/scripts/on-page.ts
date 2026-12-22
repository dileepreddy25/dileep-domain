/**
 * Runs `setUp` now, and again each time the visitor moves to another page. Page changes swap the content without
 * reloading (so the music can keep playing), which means each new page's elements need setting up.
 */
export function onPage(setUp: () => void) {
  setUp();
  document.addEventListener('astro:after-swap', setUp);
}
