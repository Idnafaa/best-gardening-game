// The garden itself: beds, soil moisture, growth, pests and wilting.
// Pure state and day-step logic — nothing here draws or touches the DOM.

import {
  CROPS, PLOT_COUNT, GROW_MIN_MOISTURE, WILT_AFTER_DRY_DAYS,
  PEST_CHANCE, PEST_KILL_DAYS, FAV_GROWTH_BOOST, FERTILIZER_BOOST,
} from './config.js';

export function makeBed() {
  return {
    cropId: null,      // key into CROPS once planted
    progress: 0,       // days of growth banked, compared to crop.growDays
    moisture: 55,      // 0..100 soil water
    dryDays: 0,        // consecutive dawns below the growth threshold
    pest: false,       // aphids present
    pestDays: 0,       // dawns the aphids have fed
    fertilized: false, // fed for this planting
    dead: false,       // wilted or eaten: needs the shovel
  };
}

export function makeGarden() {
  return Array.from({ length: PLOT_COUNT }, makeBed);
}

export function stageOf(bed) {
  if (!bed.cropId) return 'empty';
  if (bed.dead) return 'dead';
  const ratio = bed.progress / CROPS[bed.cropId].growDays;
  if (ratio <= 0.01) return 'seed';
  if (ratio < 0.38) return 'sprout';
  if (ratio < 0.75) return 'growing';
  if (ratio < 1) return 'ripening';
  return 'mature';
}

export function isMature(bed) {
  return bed.cropId !== null && !bed.dead && bed.progress >= CROPS[bed.cropId].growDays;
}

export function plantBed(bed, cropId) {
  bed.cropId = cropId;
  bed.progress = 0;
  bed.dryDays = 0;
  bed.pest = false;
  bed.pestDays = 0;
  bed.fertilized = false;
  bed.dead = false;
}

export function clearBed(bed) {
  Object.assign(bed, makeBed(), { moisture: bed.moisture });
}

/**
 * Advance every bed by one dawn. `weather` is today's WEATHERS entry,
 * `seasonId` the current season. Returns a list of note-worthy events
 * ({kind, cropId}) for the field-notes log: 'wilted', 'eaten', 'storm'.
 */
export function dawnStep(beds, weather, seasonId, rng) {
  const events = [];
  for (const bed of beds) {
    // Weather soaks or dries the soil before anything grows.
    bed.moisture = clampMoisture(bed.moisture + weather.moisture);
    if (!bed.cropId || bed.dead) continue;

    const crop = CROPS[bed.cropId];
    bed.moisture = clampMoisture(bed.moisture - crop.thirst * 0.35);

    if (bed.pest) {
      bed.pestDays += 1;
      if (bed.pestDays >= PEST_KILL_DAYS) {
        bed.dead = true;
        events.push({ kind: 'eaten', cropId: bed.cropId });
      }
      continue; // a pestered crop does not grow
    }

    if (bed.moisture >= GROW_MIN_MOISTURE) {
      let rate = 1;
      if (crop.favSeason === seasonId) rate *= FAV_GROWTH_BOOST;
      if (bed.fertilized) rate *= FERTILIZER_BOOST;
      bed.progress = Math.min(crop.growDays, bed.progress + rate);
      bed.dryDays = 0;
    } else {
      bed.dryDays += 1;
      if (bed.dryDays >= WILT_AFTER_DRY_DAYS) {
        bed.dead = true;
        events.push({ kind: 'wilted', cropId: bed.cropId });
        continue;
      }
    }

    if (weather.id === 'storm' && bed.progress < 1 && rng.chance(0.3)) {
      bed.dead = true;
      events.push({ kind: 'storm', cropId: bed.cropId });
      continue;
    }
    if (weather.id === 'frost' && crop.favSeason === 'summer' && rng.chance(0.25)) {
      bed.progress = Math.max(0, bed.progress - 1);
      events.push({ kind: 'frostnip', cropId: bed.cropId });
      continue;
    }
    // Aphids arrive on a growing, living crop.
    if (bed.progress > 0.5 && rng.chance(PEST_CHANCE)) {
      bed.pest = true;
      bed.pestDays = 0;
      events.push({ kind: 'pest', cropId: bed.cropId });
    }
  }
  return events;
}

function clampMoisture(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
