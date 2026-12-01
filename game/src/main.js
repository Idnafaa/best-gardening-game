// Sunpatch Acres — entry point. Owns the game state and the day cycle,
// wires input and rendering together, and runs the frame loop.

import { SEASONS, CROPS, WATER_PER_POUR, CAN_CAPACITY, SPRAY_COST, FERTILIZER_COST } from './config.js';
import { makeGarden, plantBed, clearBed, isMature, dawnStep } from './garden.js';
import { makePurse, startContract, buySeed, recordHarvest, sellBasket } from './economy.js';
import { rollSeasonWeather } from './weather.js';
import { makeRandom } from './random.js';
import { createRenderer, bedRect } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { applyShotScene } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20261201);
const rng = makeRandom(seed);

export const state = {
  beds: makeGarden(),
  purse: makePurse(),
  seasonIndex: 0,
  dayInSeason: 0,
  year: 1,
  weatherWeek: [],
  canCharges: CAN_CAPACITY,
  tool: 'water',
  seedId: 'turnip',
  notes: [],
  overlay: null,
  seasonHarvested: 0,
  seasonEarnedAtStart: 0,
};

export const ui = {
  hoverBed: -1,
  gardenerBed: 7,
  particles: [],
  time: 0,
  lastWaterAt: -9999,
};

export function note(line) {
  state.notes.push(line);
  if (state.notes.length > 24) state.notes.splice(0, state.notes.length - 24);
}

function burst(x, y, color, n = 10, spread = 60) {
  for (let i = 0; i < n; i++) {
    ui.particles.push({
      x, y,
      vx: rng.range(-spread, spread),
      vy: rng.range(-90, -20),
      life: 0, maxLife: rng.range(350, 700),
      color, size: rng.range(2, 4.5),
    });
  }
}

function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// ---------- player actions ----------

export const actions = {
  clickBed(index) {
    const bed = state.beds[index];
    ui.gardenerBed = index;
    const c = bedCenter(index);
    if (state.tool === 'plant') {
      if (bed.cropId) return deny('That bed is already planted.');
      if (state.purse.seeds[state.seedId] <= 0) {
        return deny(`No ${CROPS[state.seedId].name} seeds left — buy more in the satchel.`);
      }
      state.purse.seeds[state.seedId] -= 1;
      plantBed(bed, state.seedId);
      burst(c.x, c.y + 20, '#8a6b45', 8, 40);
      sfx.plant();
      note(`Sowed ${CROPS[state.seedId].name}. Keep its soil moist!`);
    } else if (state.tool === 'water') {
      if (state.canCharges <= 0) return deny('The can is empty — click the well to refill.');
      state.canCharges -= 1;
      bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
      ui.lastWaterAt = ui.time;
      burst(c.x, c.y - 10, '#6ec3ff', 12, 30);
      sfx.water();
    } else if (state.tool === 'harvest') {
      if (!bed.cropId) return deny('Nothing grows in that bed.');
      if (bed.dead) return deny('That crop is lost. Clear it with the shovel.');
      if (!isMature(bed)) return deny(`${CROPS[bed.cropId].name} is not ripe yet.`);
      const cropId = bed.cropId;
      const result = recordHarvest(state.purse, cropId);
      state.seasonHarvested += 1;
      clearBed(bed);
      burst(c.x, c.y, CROPS[cropId].fruit, 14, 70);
      sfx.harvest();
      if (result === 'contract-complete') {
        note(`Contract complete! +${state.purse.contract.reward}c bonus.`);
        sfx.coin();
      } else if (result === 'contract-progress') {
        note(`Picked a ${CROPS[cropId].name} — contract ${state.purse.contract.done}/${state.purse.contract.count}.`);
      } else {
        note(`Picked a ${CROPS[cropId].name} into the basket.`);
      }
    } else if (state.tool === 'spray') {
      if (!bed.pest) return deny('No aphids on that bed.');
      if (state.purse.coins < SPRAY_COST) return deny('Spray costs 1 coin and the purse is empty.');
      state.purse.coins -= SPRAY_COST;
      bed.pest = false;
      bed.pestDays = 0;
      burst(c.x, c.y, '#b9e29a', 10, 40);
      sfx.spray();
      note('Aphids chased off. The crop can breathe again.');
    } else if (state.tool === 'feed') {
      if (!bed.cropId || bed.dead) return deny('Feed a living crop.');
      if (bed.fertilized) return deny('Already fed — it is growing faster.');
      if (state.purse.coins < FERTILIZER_COST) return deny('Fertiliser costs 3 coins.');
      state.purse.coins -= FERTILIZER_COST;
      bed.fertilized = true;
      burst(c.x, c.y, '#ffe066', 10, 40);
      sfx.plant();
      note(`${CROPS[bed.cropId].name} fed. It will grow 25% faster.`);
    } else if (state.tool === 'shovel') {
      if (!bed.cropId) return deny('That bed is already bare soil.');
      const wasDead = bed.dead;
      clearBed(bed);
      sfx.thud();
      note(wasDead ? 'Cleared the wilted crop. Fresh start.' : 'Bed cleared back to bare soil.');
    }
  },

  clickWell() {
    if (state.canCharges >= CAN_CAPACITY) return note('The can is already full.');
    state.canCharges = CAN_CAPACITY;
    sfx.water();
    note('Watering can refilled at the well.');
  },

  buySeed(cropId) {
    if (buySeed(state.purse, cropId)) {
      sfx.coin();
      note(`Bought a ${CROPS[cropId].name} seed for ${CROPS[cropId].seedCost}c.`);
    } else {
      deny(`Not enough coins for a ${CROPS[cropId].name} seed.`);
    }
  },

  selectSeed(cropId) {
    state.seedId = cropId;
    state.tool = 'plant';
  },

  selectTool(toolId) {
    state.tool = toolId;
  },

  sell() {
    const value = sellBasket(state.purse, SEASONS[state.seasonIndex].id);
    if (value <= 0) return deny('The basket is empty.');
    sfx.coin();
    note(`Sold the basket at the stall for ${value}c.`);
  },

  endDay() {
    if (state.overlay) return;
    sfx.dawn();
    if (state.dayInSeason < 6) {
      state.dayInSeason += 1;
      dawnForToday();
    } else {
      state.overlay = seasonSummary();
    }
  },

  overlayButton() {
    const wasYearEnd = state.seasonIndex === 3;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (wasYearEnd) state.year += 1;
    state.dayInSeason = 0;
    state.overlay = null;
    beginSeason();
    dawnForToday();
  },
};

function deny(message) {
  note(message);
  sfx.error();
}

// ---------- the day cycle ----------

function dawnForToday() {
  const season = SEASONS[state.seasonIndex];
  const weather = state.weatherWeek[state.dayInSeason];
  const ripeBefore = new Set(state.beds.map((b, i) => (isMature(b) ? i : -1)).filter((i) => i >= 0));
  const events = dawnStep(state.beds, weather, season.id, rng);
  note(`— ${season.name} day ${state.dayInSeason + 1}: ${weather.name}. ${weather.blurb}`);
  // Celebrate anything that ripened overnight so the player never
  // misses a glowing bed first thing in the morning.
  state.beds.forEach((bed, i) => {
    if (isMature(bed) && !ripeBefore.has(i)) {
      note(`A ${CROPS[bed.cropId].name} ripened overnight — pick it while it glows!`);
    }
  });
  for (const ev of events) {
    const name = CROPS[ev.cropId].name;
    if (ev.kind === 'wilted') note(`A ${name} wilted from thirst.`);
    if (ev.kind === 'eaten') note(`Aphids finished off a ${name}!`);
    if (ev.kind === 'storm') note(`The storm flattened a young ${name}.`);
    if (ev.kind === 'frostnip') note(`Frost nipped a ${name} back a day.`);
    if (ev.kind === 'pest') note(`Aphids moved onto a ${name} — spray it soon!`);
  }
}

function beginSeason() {
  state.weatherWeek = rollSeasonWeather(rng, state.seasonIndex);
  startContract(state.purse, state.seasonIndex);
  state.seasonHarvested = 0;
  state.seasonEarnedAtStart = state.purse.earnedTotal;
  const season = SEASONS[state.seasonIndex];
  const c = state.purse.contract;
  note(`${season.name} is here! Contract: harvest ${c.count} × ${CROPS[c.crop].name} for ${c.reward}c.`);
}

function seasonSummary() {
  const season = SEASONS[state.seasonIndex];
  const earned = state.purse.earnedTotal - state.seasonEarnedAtStart;
  const c = state.purse.contract;
  const lines = [
    `Harvested this season: ${state.seasonHarvested} crops`,
    `Coins earned: ${earned}c   ·   Purse: ${state.purse.coins}c`,
    c.paid ? `Contract: complete (+${c.reward}c)` : `Contract: ${c.done}/${c.count} — no bonus this time`,
    `Lifetime score: ${state.purse.earnedTotal}`,
  ];
  if (state.seasonIndex === 3) {
    const stars = state.purse.earnedTotal >= 400 ? '★★★' : state.purse.earnedTotal >= 220 ? '★★' : '★';
    return {
      title: `Year ${state.year} Complete! ${stars}`,
      lines: [...lines, 'The garden rests under frost…', '…and wakes ready for spring.'],
      button: `Start Year ${state.year + 1}`,
    };
  }
  const next = SEASONS[state.seasonIndex + 1];
  return { title: `${season.name} Wraps Up`, lines, button: `Begin ${next.name}` };
}

// ---------- boot & loop ----------

function boot() {
  const canvas = document.getElementById('game');
  const renderer = createRenderer(canvas);
  beginSeason();
  note('Welcome to Sunpatch Acres! Sow seeds, keep beds');
  note('watered, and pick crops when they glow gold.');

  const shot = params.get('shot');
  if (shot) applyShotScene(state, ui, shot);

  attachInput(canvas, renderer, state, actions, ui);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last);
    last = now;
    ui.time = now;
    for (const p of ui.particles) {
      p.life += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += (300 * dt) / 1000;
    }
    ui.particles = ui.particles.filter((p) => p.life < p.maxLife);
    renderer.draw(state, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // A handle for local play-testing and screenshot tooling.
  window.__sunpatch = { state, ui, actions };
}

boot();
