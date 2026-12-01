// Weather: one kind per day, rolled a season at a time so the calendar
// can show what is coming. Weather moves every bed's moisture at dawn
// and, on storm days, can flatten young sprouts.

import { SEASONS } from './config.js';

export const WEATHERS = {
  sun:   { id: 'sun',   name: 'Sunny',   icon: 'sun',   moisture: -14, blurb: 'Beds dry out faster today.' },
  cloud: { id: 'cloud', name: 'Cloudy',  icon: 'cloud', moisture: -4,  blurb: 'A mild, grey day.' },
  rain:  { id: 'rain',  name: 'Rain',    icon: 'rain',  moisture: 55,  blurb: 'Rain soaks every bed. Free watering!' },
  storm: { id: 'storm', name: 'Storm',   icon: 'storm', moisture: 40,  blurb: 'Storm! Sprouts may be flattened.' },
  heat:  { id: 'heat',  name: 'Heatwave', icon: 'heat', moisture: -26, blurb: 'Scorching. Water everything twice over.' },
  frost: { id: 'frost', name: 'Frost',   icon: 'frost', moisture: -8,  blurb: 'A sharp frost nips at tender leaves.' },
};

// Weighted table per season id.
const TABLES = {
  spring: ['sun', 'sun', 'cloud', 'cloud', 'rain', 'rain', 'storm'],
  summer: ['sun', 'sun', 'sun', 'heat', 'heat', 'cloud', 'rain'],
  autumn: ['cloud', 'cloud', 'sun', 'rain', 'rain', 'storm', 'frost'],
  winter: ['frost', 'frost', 'cloud', 'cloud', 'sun', 'rain', 'storm'],
};

export function rollSeasonWeather(rng, seasonIndex) {
  const table = TABLES[SEASONS[seasonIndex].id];
  const days = [];
  for (let i = 0; i < 7; i++) days.push(WEATHERS[rng.pick(table)]);
  return days;
}
