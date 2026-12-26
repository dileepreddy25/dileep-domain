export interface Book {
  title: string;
  author: string;
  year: number;
  /** What it's about, in two or three short sentences. */
  about: string;
  /** One thing the book explains. */
  idea: string;
  /** Top and bottom color of the cover. */
  colors: [string, string];
  /** Which drawing goes on the cover (see CaptainsLibrary.astro). */
  art: 'planet' | 'map';
}

export const books: Book[] = [
  {
    title: 'Astrophysics for People in a Hurry',
    author: 'Neil deGrasse Tyson',
    year: 2017,
    about: 'The whole universe in one small book: the Big Bang, dark matter, dark energy and our place in all of it. Made for people who have a few minutes, not a few light-years.',
    idea: 'Most of the ingredients in your body were made inside stars that died long before the Sun was born.',
    colors: ['#312e81', '#0f172a'],
    art: 'planet',
  },
  {
    title: 'Prisoners of Geography',
    author: 'Tim Marshall',
    year: 2015,
    about: 'World politics explained with ten maps, from Russia to the Arctic. Leaders come and go, but the mountains, rivers and seas around them stay put.',
    idea: 'A flat border is hard to defend and a mountain range is hard to cross. That still shapes what countries do.',
    colors: ['#0f766e', '#134e4a'],
    art: 'map',
  },
];
