// Sunpatch Acres — tuning tables: crops, seasons, weather and prices.
// Everything the rest of the game needs to know about *what things are*
// lives here; behaviour lives in garden.js, economy.js and weather.js.

export const COLS = 5;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

export const SEASON_DAYS = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#aee3f5', grass: '#7ec850', grassDark: '#68b23e' },
  { id: 'summer', name: 'Summer', sky: '#8fd8f2', grass: '#8ed45a', grassDark: '#76bd45' },
  { id: 'autumn', name: 'Autumn', sky: '#f2c98f', grass: '#b5c254', grassDark: '#9cab45' },
  { id: 'winter', name: 'Winter', sky: '#cfdff0', grass: '#cfe0d8', grassDark: '#b3ccc0' },
];

// growDays: days of watered growth to mature. thirst: moisture lost per day.
// favSeason: sells for 50% more and grows 25% faster in that season.
export const CROPS = {
  turnip: {
    id: 'turnip', name: 'Turnip', growDays: 3, thirst: 26,
    seedCost: 4, sellPrice: 11, favSeason: 'spring',
    leaf: '#4da34d', fruit: '#f3ead8', fruitTrim: '#9b6bb5',
    blurb: 'Fast and forgiving. Ready in 3 days.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', growDays: 5, thirst: 34,
    seedCost: 7, sellPrice: 22, favSeason: 'summer',
    leaf: '#3f9142', fruit: '#e2483d', fruitTrim: '#c23327',
    blurb: 'Thirsty, but the market loves them.',
  },
  sunmelon: {
    id: 'sunmelon', name: 'Sunmelon', growDays: 6, thirst: 30,
    seedCost: 10, sellPrice: 34, favSeason: 'summer',
    leaf: '#57a639', fruit: '#ffd94d', fruitTrim: '#f0a832',
    blurb: 'Golden melons that bask in summer.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', growDays: 8, thirst: 24,
    seedCost: 12, sellPrice: 48, favSeason: 'autumn',
    leaf: '#5d9c3f', fruit: '#f08a24', fruitTrim: '#cf6f14',
    blurb: 'Slow giant. Autumn pays a premium.',
  },
  frostberry: {
    id: 'frostberry', name: 'Frostberry', growDays: 5, thirst: 22,
    seedCost: 9, sellPrice: 30, favSeason: 'winter',
    leaf: '#4d7fa3', fruit: '#7fb2e8', fruitTrim: '#4d7fc9',
    blurb: 'Berries that sweeten in the cold.',
  },
};
export const CROP_IDS = Object.keys(CROPS);

export const CAN_CAPACITY = 12;      // watering-can charges before a refill
export const WATER_PER_POUR = 48;    // moisture one pour adds to a bed
export const GROW_MIN_MOISTURE = 30; // below this a crop does not grow
export const WILT_AFTER_DRY_DAYS = 2;
export const PEST_CHANCE = 0.09;     // per growing bed, per day
export const PEST_KILL_DAYS = 3;
export const SPRAY_COST = 1;
export const FERTILIZER_COST = 3;
export const FERTILIZER_BOOST = 1.25;
export const FAV_GROWTH_BOOST = 1.25;
export const FAV_PRICE_MULT = 1.5;

export const START_COINS = 40;
export const START_SEEDS = { turnip: 5, tomato: 3, sunmelon: 0, pumpkin: 0, frostberry: 0 };

// One contract per season: harvest `count` of `crop` before the season ends.
export const CONTRACTS = [
  { crop: 'turnip', count: 5, reward: 25 },
  { crop: 'tomato', count: 6, reward: 45 },
  { crop: 'pumpkin', count: 4, reward: 55 },
  { crop: 'frostberry', count: 5, reward: 50 },
];

export const TOOL_DEFS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'Click an empty bed to sow the selected seed.' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a bed to pour. Click the well to refill the can.' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a glowing mature crop to pick it.' },
  { id: 'spray', name: 'Spray', key: '4', hint: 'Click a bug-eaten bed to chase the aphids off (1 coin).' },
  { id: 'feed', name: 'Feed', key: '5', hint: 'Click a growing bed to fertilise it (3 coins, grows faster).' },
  { id: 'shovel', name: 'Shovel', key: '6', hint: 'Click a bed to clear it back to bare soil.' },
];
