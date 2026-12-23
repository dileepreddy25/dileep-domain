/** Years. The age of the universe is the Planck mission's figure; a long human life stands in for "you". */
export const UNIVERSE = 13.8e9;
export const LIFE = 80;

const thisYear = new Date().getFullYear();

/**
 * What happened when, in years ago, oldest first. Ages are rounded, and the older ones are best estimates.
 * `row` is the label's height on the drawing, 0 being the lowest. Events close in time need rising rows, so that
 * no label sits on another event's line.
 */
export const events: { name: string; age: number; row: 0 | 1 | 2 }[] = [
  { name: 'The Big Bang', age: UNIVERSE, row: 0 },
  { name: 'The Sun and Earth form', age: 4.6e9, row: 1 },
  { name: 'First signs of life', age: 3.7e9, row: 2 },
  { name: 'First animals', age: 600e6, row: 0 },
  { name: 'First dinosaurs', age: 230e6, row: 1 },
  { name: 'Dinosaurs die out', age: 66e6, row: 2 },
  { name: 'The human family begins', age: 6e6, row: 0 },
  { name: 'First stone tools', age: 3.3e6, row: 1 },
  { name: 'Our species appears', age: 300e3, row: 2 },
  { name: 'Early cave paintings', age: 50e3, row: 2 },
  { name: 'Farming begins', age: 12e3, row: 0 },
  { name: 'Indus Valley Civilization', age: 5300, row: 1 },
  { name: 'The Great Pyramid', age: 4600, row: 2 },
  { name: 'India invents zero. Maths levels up.', age: thisYear - 628, row: 0 },
  { name: 'Galileo’s telescope', age: thisYear - 1609, row: 1 },
  { name: 'First airplane flight', age: thisYear - 1903, row: 2 },
  { name: 'The World Wide Web', age: thisYear - 1991, row: 0 },
];

/** The line of text under the timeline. The first one whose `from` (years shown) fits is used. */
export const captions: { from: number; text: string }[] = [
  { from: 13e9, text: 'This is all of time so far. Your whole life is in there, at the very end. Zoom in to find it.' },
  { from: 3.7e9, text: 'Two thirds of the story passed before there was even an Earth.' },
  { from: 300e6, text: 'Life has been around for billions of years. We have not turned up yet.' },
  { from: 66e6, text: 'Dinosaurs lasted over 160 million years. Still no sign of us.' },
  { from: 7e6, text: 'The dinosaurs are gone and mammals are taking over. Still no people.' },
  { from: 1e6, text: 'Someone is finally walking on two legs. Keep going.' },
  { from: 20e3, text: 'People at last! Mostly hunting, gathering and painting on walls.' },
  { from: 5000, text: 'All of written history fits in here: every empire, every book, every king.' },
  { from: 500, text: 'Whole empires rise and fall within a few human lives.' },
  { from: 90, text: 'Nearly there. You are getting big enough to see.' },
  { from: 0, text: 'Found you. The universe took 13.8 billion years to get here, and this part is yours.' },
];
