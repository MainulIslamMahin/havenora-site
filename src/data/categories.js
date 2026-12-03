import { asset } from '../config.js';

// Property categories shown in the "What we offer" carousel.
// Add or remove entries here; the carousel and its counter adapt automatically.
export const CATEGORIES = [
  { title: 'Residential', kicker: 'Villas & family homes', body: 'Detached homes designed around light, privacy and the view.', image: asset('images/residential.webp') },
  { title: 'Land', kicker: 'Plots & development sites', body: 'Verified titles, surveyed boundaries and access, ready to build on.', image: asset('images/land.webp') },
  { title: 'Apartments', kicker: 'Mid-rise living', body: 'Generous layouts, private balconies and shared amenities.', image: asset('images/apartments.webp') },
  { title: 'Flats', kicker: 'Low-rise blocks', body: 'Well-built, well-run homes for first buyers and investors.', image: asset('images/flats.webp') },
  { title: 'Commercial', kicker: 'Offices & retail', body: 'Grade-A space in connected locations, built for business.', image: asset('images/commercial.webp') },
];

// Key facts on the "Your place, ready" section. Placeholder figures: replace with real ones.
export const KEY_FACTS = [
  { value: '18', unit: 'months', label: 'Typical plan-to-keys timeline' },
  { value: '100', unit: '%', label: 'Titles verified before sale' },
  { value: '10', unit: 'years', label: 'Structural warranty' },
];
