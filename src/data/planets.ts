export interface Planet {
  name: string;
  /** One or two short sentences. */
  text: string;
  /** Diameter in pixels, up to about 34. Bigger means it matters more. */
  size: number;
  /** Light and dark side. */
  colors: [string, string];
  ringed?: boolean;
}

/** Planets around the sun, closest first. Closer means more of my time right now. Best with 3 to 5. */
export const planets: Planet[] = [
  {
    name: 'SQL',
    text: 'The gravity that holds my workday together. If the data has an answer, this is how I ask the question.',
    size: 28,
    colors: ['#fde68a', '#d97706'],
  },
  {
    name: 'Data Pipelines',
    text: "My current mission as a data engineer: moving data from where it is to where it's useful, preferably without waking anyone at 3 a.m.",
    size: 24,
    colors: ['#99f6e4', '#0d9488'],
  },
  {
    name: 'Python',
    text: 'For everything SQL politely refuses to do.',
    size: 22,
    colors: ['#fecdd3', '#e11d48'],
  },
  {
    name: 'The Lab',
    text: "Where I explore new tools and try to build something with them. You're standing in one of the experiments: this website.",
    size: 30,
    colors: ['#bfdbfe', '#2563eb'],
    ringed: true,
  },
  {
    name: 'Books',
    text: 'My favorite way to travel far without a rocket. No Wi-Fi, no queries, just one more chapter.',
    size: 20,
    colors: ['#e9d5ff', '#7c3aed'],
  },
];
