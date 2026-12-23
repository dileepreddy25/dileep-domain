export interface Age {
  name: string;
  sanskrit?: string;
  /** Short name for the button. */
  short: string;
  length: string;
  /** How many of the step before fit inside (for the last step: a Kalpa plus its equally long night). All are drawn. */
  dots: number;
  /** What the lit dot is. */
  lit: string;
  compare: string;
  text: string;
}

/**
 * Spans of time in Hindu tradition, shortest first. Lengths follow the Vishnu Purana (1.3) and Surya Siddhanta;
 * the Bhagavad Gita (8.17) also gives a day of Brahma as 1,000 cycles. Kept respectful: no jokes in this section.
 */
export const ages: Age[] = [
  {
    name: 'A human life',
    short: 'One life',
    length: 'About 80 years',
    dots: 1,
    lit: 'You',
    compare: 'One dot. This is where we begin.',
    text: 'Everything you will ever do fits inside it.',
  },
  {
    name: 'Kali Yuga',
    sanskrit: 'कलियुग',
    short: 'Kali Yuga',
    length: '432,000 years',
    dots: 5400,
    lit: 'Your life',
    compare: '5,400 human lives. Each dot is one.',
    text: 'The present age. By tradition it began about 5,000 years ago, so we are still near its start.',
  },
  {
    name: 'Mahayuga',
    sanskrit: 'महायुग',
    short: 'Mahayuga',
    length: '4.32 million years',
    dots: 10,
    lit: 'Kali Yuga',
    compare: '10 times Kali Yuga. Each dot is 432,000 years.',
    text: 'One full cycle of the four ages: Satya, Treta, Dvapara and Kali. Then the cycle begins again.',
  },
  {
    name: 'Kalpa, a day of Brahma',
    sanskrit: 'कल्प',
    short: 'Kalpa',
    length: '4.32 billion years',
    dots: 1000,
    lit: 'One Mahayuga',
    compare: '1,000 Mahayugas. Each dot is one.',
    text: 'If his day and night lasted 24 hours, a whole human life would pass in less than a thousandth of a second.',
  },
  {
    name: 'The life of Brahma',
    sanskrit: 'महाकल्प',
    short: 'Life of Brahma',
    length: '311 trillion years',
    dots: 36000,
    lit: 'One day and night',
    compare: '36,000 days and nights of Brahma. Each dot is one Kalpa and a night just as long.',
    text: 'That is 100 of his years. When they end, tradition says, the universe dissolves and rests. Then creation begins once more.',
  },
];
