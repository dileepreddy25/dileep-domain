export interface Mission {
  /** Shown under the stop. Keep it short, e.g. '2019'. */
  year: string;
  title: string;
  /** One or two short sentences. */
  text: string;
  /** Distance from the stop before, compared with the others. Longer gaps suggest more years. Normally 1. */
  gap?: number;
}

/** Stops on the Mission Log, oldest first. The last one is marked as "Now". Best with 4 to 6. */
export const missions: Mission[] = [
  {
    year: 'Day 1',
    title: 'The Little Bang',
    // A newborn has roughly 3 x 10^26 atoms.
    text: 'About 300 septillion atoms, many of them forged inside stars, teamed up to become me. The universe does not accept returns.',
  },
  {
    year: '2020',
    gap: 2,
    title: "Stage One: Bachelor's",
    text: 'Graduated in 2020, when lockdown had everyone living like astronauts: stuck inside, far from family, and seeing people only on video calls.',
  },
  {
    year: '2024',
    gap: 1.1,
    title: "Stage Two: Master's",
    text: 'Went back for more fuel and left with a master\'s degree. Now fully qualified to say "it depends" with confidence.',
  },
  {
    year: '2026 – Now',
    title: 'Still in Orbit',
    text: "Data engineer by day, still a data engineer by night if the pipeline breaks. Next destination: classified, mostly because I'm still doing the math.",
  },
];
