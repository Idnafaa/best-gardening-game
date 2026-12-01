// Coins, seeds, the harvest basket and the season contract.
// The player's purse and pantry — garden.js grows things, this sells them.

import { CROPS, CROP_IDS, CONTRACTS, FAV_PRICE_MULT, START_COINS, START_SEEDS } from './config.js';

export function makePurse() {
  return {
    coins: START_COINS,
    earnedTotal: 0,       // lifetime coins earned: the score
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROP_IDS.map((id) => [id, 0])),
    harvestedTotal: 0,
    contract: null,       // {crop, count, reward, done, paid}
  };
}

export function startContract(purse, seasonIndex) {
  const def = CONTRACTS[seasonIndex];
  purse.contract = { ...def, done: 0, paid: false };
}

export function sellPrice(cropId, seasonId) {
  const crop = CROPS[cropId];
  return crop.favSeason === seasonId
    ? Math.round(crop.sellPrice * FAV_PRICE_MULT)
    : crop.sellPrice;
}

export function basketValue(purse, seasonId) {
  return CROP_IDS.reduce((sum, id) => sum + purse.basket[id] * sellPrice(id, seasonId), 0);
}

export function buySeed(purse, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (purse.coins < cost) return false;
  purse.coins -= cost;
  purse.seeds[cropId] += 1;
  return true;
}

/** Record a harvest: fills the basket and ticks the season contract. */
export function recordHarvest(purse, cropId) {
  purse.basket[cropId] += 1;
  purse.harvestedTotal += 1;
  const c = purse.contract;
  if (c && !c.paid && c.crop === cropId && c.done < c.count) {
    c.done += 1;
    if (c.done >= c.count) {
      c.paid = true;
      purse.coins += c.reward;
      purse.earnedTotal += c.reward;
      return 'contract-complete';
    }
    return 'contract-progress';
  }
  return 'plain';
}

export function sellBasket(purse, seasonId) {
  const value = basketValue(purse, seasonId);
  if (value <= 0) return 0;
  purse.coins += value;
  purse.earnedTotal += value;
  for (const id of CROP_IDS) purse.basket[id] = 0;
  return value;
}
