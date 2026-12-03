// Story chapters shown over the scroll sequence.
// `at` = [in, out] as a fraction of the story (0 = first frame, 1 = last frame).
// Line breaks in `title` are written as |; the part after the first | is set in serif italic.
export const CHAPTERS = [
  {
    label: 'The plan',
    eyebrow: '01 · The plan',
    title: 'Every place|begins as a plan.',
    body: 'Every Havenora property starts on paper: the land, the light and the view, studied before a single stone moves.',
    tagline: true,
    at: [0, 0.3],
  },
  {
    label: 'The land',
    eyebrow: '02 · The land',
    title: 'Grounded|in the land.',
    body: 'Sites chosen for their footing and their future: verified titles, sound ground and access planned from day one.',
    at: [0.35, 0.49],
  },
  {
    label: 'The build',
    eyebrow: '03 · The build',
    title: 'Then it|rises.',
    body: 'Engineered structure, certified materials and site teams who report every milestone back to you.',
    at: [0.51, 0.65],
  },
  {
    label: 'The finish',
    eyebrow: '04 · The finish',
    title: 'Finished|with care.',
    body: 'Stone, glass and light, detailed by hand and checked room by room before the keys change hands.',
    at: [0.67, 0.81],
  },
  {
    label: 'The life',
    eyebrow: '05 · The life',
    title: 'Made for|living.',
    body: 'Homes and spaces that work as well on an ordinary Tuesday as on a long summer evening.',
    at: [0.85, 1],
  },
];
