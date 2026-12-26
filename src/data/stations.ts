export interface Station {
  name: string;
  /** One word for its job in the pipeline. */
  job: string;
  text: string;
  /** SVG path, 24 by 24. */
  icon: string;
  /** Shown while it works. */
  working: string;
}

/** Runs the others, so it sits above them. */
export const director: Omit<Station, 'working'> = {
  name: 'Airflow',
  job: 'Direct',
  text: 'The flight director. It starts every step in the right order and tries again when one fails. Only then does it wake me up.',
  // A control tower's signal.
  icon: 'M12 13v8M8.5 21h7M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7.8 15.2a6 6 0 0 1 0-8.4M16.2 6.8a6 6 0 0 1 0 8.4M4.9 18a10 10 0 0 1 0-14M19.1 4a10 10 0 0 1 0 14',
};

/** Not a step: the place where the steps from the second one on run, drawn as a frame around them. */
export const platform: Omit<Station, 'working' | 'icon'> = {
  name: 'Google Cloud',
  job: 'Power',
  text: 'The launchpad under it all. Dataflow and BigQuery both run here, on computers I never have to dust.',
};

/** The steps the data goes through, in order. The drawing is made for four. */
export const stations: Station[] = [
  {
    name: 'Python',
    job: 'Collect',
    text: 'Picks up data from wherever it lives and sends it to the cloud: files, APIs, and the occasional spreadsheet called final_v2_REAL.',
    icon: 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
    working: 'Python is collecting the raw data. It is not pretty.',
  },
  {
    name: 'Dataflow',
    job: 'Clean',
    text: 'Cleans, joins and reshapes the data. When there is more of it, more machines join in, so I can keep drinking my coffee.',
    icon: 'M3 5h18l-7 8.5V20l-4-2v-4.5L3 5Z',
    working: 'Dataflow is cleaning up. Duplicates are leaving the ship.',
  },
  {
    name: 'BigQuery',
    job: 'Store',
    text: 'The warehouse. Clean data gets a permanent home here, in tables that stay quick to search even with billions of rows.',
    // A warehouse with shelves.
    icon: 'M3 21V9l9-5 9 5v12M7 21v-9h10v9M7 15h10M7 18h10',
    working: 'BigQuery is putting everything on the right shelf.',
  },
  {
    name: 'SQL',
    job: 'Ask',
    text: 'Runs inside BigQuery and turns millions of rows into one answer. Working out the right question is usually the hard part.',
    icon: 'M12 9c4 0 7-1.3 7-3s-3-3-7-3-7 1.3-7 3 3 3 7 3ZM5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3 3 7 3s7-1.3 7-3',
    working: 'SQL is asking the question.',
  },
];
