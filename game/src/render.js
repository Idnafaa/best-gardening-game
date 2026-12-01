// All drawing for Sunpatch Acres: one canvas, hand-drawn shapes, no
// image assets. Also owns the layout: every clickable region is
// registered here while drawing, and input.js asks hit() what was
// clicked. Keeping layout and drawing in one place means the buttons
// can never drift away from their pictures.

import { COLS, ROWS, CROPS, CROP_IDS, SEASONS, TOOL_DEFS, CAN_CAPACITY } from './config.js';
import { stageOf } from './garden.js';
import { sellPrice, basketValue } from './economy.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const GARDEN = { x: 236, y: 84, w: 636, h: 596 };
const BED_W = 112;
const BED_H = 128;
const BED_GAP = 14;

export function bedRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN.x + 14 + col * (BED_W + BED_GAP),
    y: GARDEN.y + 16 + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

export function wellRect() {
  return { x: GARDEN.x + GARDEN.w - 108, y: GARDEN.y + GARDEN.h - 66, w: 92, h: 54 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let regions = [];

  function hit(x, y) {
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  }

  function draw(state, ui) {
    regions = [];
    const season = SEASONS[state.seasonIndex];
    drawBackdrop(season);
    drawTopBar(state);
    drawSeedSatchel(state);
    drawBasket(state);
    drawTools(state);
    drawGarden(state, ui);
    drawCalendar(state);
    drawContract(state);
    drawNotes(state);
    drawHintBar(state);
    drawParticles(ui);
    if (state.overlay) drawOverlay(state);
    return regions;
  }

  // ---------- helpers ----------

  function region(kind, rect, data = {}) {
    regions.push({ kind, ...rect, ...data });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function panel(x, y, w, h, fill = '#fff8ea') {
    ctx.fillStyle = 'rgba(60,40,20,0.25)';
    roundRect(x + 3, y + 4, w, h, 12);
    ctx.fill();
    ctx.fillStyle = fill;
    roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function text(str, x, y, { size = 15, color = '#3d2b16', bold = false, align = 'left' } = {}) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700 ' : ''}${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function fruitDot(crop, x, y, r) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruitTrim;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.55, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- backdrop & top bar ----------

  function drawBackdrop(season) {
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = season.grass;
    ctx.fillRect(0, 64, VIEW_W, VIEW_H - 64);
    ctx.fillStyle = season.grassDark;
    for (let x = 0; x < VIEW_W; x += 46) {
      ctx.fillRect(x, 64 + ((x * 7) % 5) * 130, 3, 16);
    }
    // distant hills + sun
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(1180, 40, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(1180, 40, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTopBar(state) {
    ctx.fillStyle = '#5b3d22';
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.fillStyle = '#6f4c2a';
    ctx.fillRect(0, 58, VIEW_W, 6);
    text('SUNPATCH ACRES', 18, 40, { size: 24, bold: true, color: '#ffe9b8' });
    const season = SEASONS[state.seasonIndex];
    text(`${season.name} · Day ${state.dayInSeason + 1} of 7 · Year ${state.year}`, 300, 40,
      { size: 18, bold: true, color: '#ffffff' });
    // coins
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(648, 31, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9a521'; ctx.lineWidth = 2; ctx.stroke();
    text(`${state.purse.coins}`, 668, 39, { size: 19, bold: true, color: '#ffffff' });
    text(`Score ${state.purse.earnedTotal}`, 770, 39, { size: 16, color: '#ffe9b8' });
    // watering can charge pips
    text('Can', 905, 39, { size: 15, color: '#ffe9b8' });
    for (let i = 0; i < CAN_CAPACITY; i++) {
      ctx.fillStyle = i < state.canCharges ? '#6ec3ff' : 'rgba(255,255,255,0.25)';
      roundRect(940 + i * 11, 22, 8, 18, 3);
      ctx.fill();
    }
    // sleep button
    const btn = { x: 1096, y: 12, w: 168, h: 40 };
    ctx.fillStyle = '#3d5a80';
    roundRect(btn.x, btn.y, btn.w, btn.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2; ctx.stroke();
    text('☾ End Day', btn.x + btn.w / 2, btn.y + 27, { size: 17, bold: true, color: '#fff', align: 'center' });
    region('end-day', btn);
  }

  // ---------- left column: satchel, basket, tools ----------

  function drawSeedSatchel(state) {
    panel(12, 84, 208, 252);
    text('SEED SATCHEL', 26, 108, { size: 15, bold: true, color: '#7a4d1d' });
    CROP_IDS.forEach((id, i) => {
      const crop = CROPS[id];
      const y = 122 + i * 42;
      const selected = state.seedId === id && state.tool === 'plant';
      if (selected) {
        ctx.fillStyle = '#ffe1a1';
        roundRect(18, y - 4, 196, 38, 8);
        ctx.fill();
      }
      fruitDot(crop, 40, y + 15, 10);
      text(crop.name, 58, y + 12, { size: 14, bold: true });
      text(`× ${state.purse.seeds[id]}`, 58, y + 29, { size: 12, color: '#6b5636' });
      text(`${crop.growDays}d`, 128, y + 20, { size: 12, color: '#6b5636' });
      const buy = { x: 168, y: y, w: 40, h: 30 };
      ctx.fillStyle = state.purse.coins >= crop.seedCost ? '#7cb350' : '#b9b0a0';
      roundRect(buy.x, buy.y, buy.w, buy.h, 7);
      ctx.fill();
      text(`+${crop.seedCost}`, buy.x + 20, buy.y + 20, { size: 13, bold: true, color: '#fff', align: 'center' });
      region('seed-row', { x: 18, y: y - 4, w: 146, h: 38 }, { cropId: id });
      region('buy-seed', buy, { cropId: id });
    });
  }

  function drawBasket(state) {
    panel(12, 348, 208, 196);
    text('HARVEST BASKET', 26, 372, { size: 15, bold: true, color: '#7a4d1d' });
    let shown = 0;
    for (const id of CROP_IDS) {
      const n = state.purse.basket[id];
      if (n <= 0) continue;
      const y = 384 + shown * 26;
      fruitDot(CROPS[id], 34, y + 8, 7);
      text(`${CROPS[id].name} × ${n}`, 50, y + 13, { size: 13 });
      text(`${sellPrice(id, SEASONS[state.seasonIndex].id)}c`, 204, y + 13, { size: 12, color: '#6b5636', align: 'right' });
      shown++;
    }
    if (shown === 0) text('Nothing picked yet.', 26, 402, { size: 13, color: '#8a7554' });
    const value = basketValue(state.purse, SEASONS[state.seasonIndex].id);
    const btn = { x: 24, y: 492, w: 184, h: 38 };
    ctx.fillStyle = value > 0 ? '#e8a13a' : '#b9b0a0';
    roundRect(btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    text(value > 0 ? `Sell basket · ${value}c` : 'Sell basket', btn.x + 92, btn.y + 25,
      { size: 15, bold: true, color: '#fff', align: 'center' });
    region('sell', btn);
  }

  function drawTools(state) {
    panel(12, 556, 208, 124);
    text('TOOLS', 26, 578, { size: 14, bold: true, color: '#7a4d1d' });
    TOOL_DEFS.forEach((tool, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const btn = { x: 20 + col * 100, y: 588 + row * 30, w: 94, h: 26 };
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? '#5b8c3e' : '#e9dcc2';
      roundRect(btn.x, btn.y, btn.w, btn.h, 7);
      ctx.fill();
      text(`${tool.key} ${tool.name}`, btn.x + 47, btn.y + 18,
        { size: 13, bold: active, color: active ? '#fff' : '#4d3a20', align: 'center' });
      region('tool', btn, { toolId: tool.id });
    });
  }

  // ---------- the garden ----------

  function drawGarden(state, ui) {
    const season = SEASONS[state.seasonIndex];
    // fence + soil patch
    ctx.fillStyle = '#a4713d';
    roundRect(GARDEN.x - 6, GARDEN.y - 6, GARDEN.w + 12, GARDEN.h + 12, 14);
    ctx.fill();
    ctx.fillStyle = season.grassDark;
    roundRect(GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h, 10);
    ctx.fill();

    state.beds.forEach((bed, i) => drawBed(bed, i, ui));
    drawWell(state);
    drawGardener(state, ui);
    text('THE BEDS', GARDEN.x + 14, GARDEN.y + GARDEN.h - 14, { size: 13, bold: true, color: 'rgba(255,255,255,0.85)' });
  }

  function drawBed(bed, index, ui) {
    const r = bedRect(index);
    // soil: darker when wet
    const wet = bed.moisture / 100;
    ctx.fillStyle = bed.dead ? '#7a6a55' : mixColor('#9a7448', '#5f4126', wet);
    roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = ui.hoverBed === index ? '#ffe066' : '#6e4f2a';
    ctx.lineWidth = ui.hoverBed === index ? 3.5 : 2;
    ctx.stroke();
    // plough rows
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + k * (r.h / 4));
      ctx.lineTo(r.x + r.w - 10, r.y + k * (r.h / 4));
      ctx.stroke();
    }
    if (bed.cropId) drawCrop(bed, r, ui.time);
    if (bed.pest && !bed.dead) drawAphids(r, ui.time);
    // moisture bar
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(r.x + 8, r.y + r.h - 14, r.w - 16, 7, 3);
    ctx.fill();
    ctx.fillStyle = bed.moisture >= 30 ? '#54b6ff' : '#ff7a59';
    if (bed.moisture > 0) {
      roundRect(r.x + 8, r.y + r.h - 14, (r.w - 16) * (bed.moisture / 100), 7, 3);
      ctx.fill();
    }
    region('bed', r, { index });
  }

  function drawCrop(bed, r, time) {
    const crop = CROPS[bed.cropId];
    const stage = stageOf(bed);
    const cx = r.x + r.w / 2;
    const base = r.y + r.h - 24;
    if (bed.dead) {
      ctx.strokeStyle = '#5d4c36';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 8, base - 26, cx - 16, base - 30);
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 6, base - 20, cx + 14, base - 34);
      ctx.stroke();
      text('wilted', cx, r.y + 18, { size: 11, color: '#4d3a20', align: 'center' });
      return;
    }
    if (stage === 'seed') {
      ctx.fillStyle = '#3d2b16';
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath(); ctx.arc(cx + dx, base - 12, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    const leafR = stage === 'sprout' ? 7 : stage === 'growing' ? 12 : 15;
    const bushTop = base - (stage === 'sprout' ? 16 : stage === 'growing' ? 30 : 40);
    ctx.strokeStyle = '#3e7d33';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, bushTop + leafR); ctx.stroke();
    ctx.fillStyle = bed.fertilized ? '#69b84d' : crop.leaf;
    for (const [dx, dy] of [[-leafR, 4], [leafR, 4], [0, -leafR + 4], [-leafR * 0.5, -leafR * 0.4], [leafR * 0.5, -leafR * 0.4]]) {
      ctx.beginPath(); ctx.arc(cx + dx, bushTop + dy, leafR, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 'ripening' || stage === 'mature') {
      const big = stage === 'mature';
      const n = bed.cropId === 'pumpkin' ? 1 : bed.cropId === 'sunmelon' ? 2 : 3;
      const fr = big ? (bed.cropId === 'pumpkin' ? 21 : 11) : 6;
      const spots = n === 1 ? [[0, 6]] : n === 2 ? [[-13, 8], [13, 10]] : [[-14, 6], [12, 2], [0, 14]];
      for (const [dx, dy] of spots) {
        if (bed.cropId === 'turnip') {
          // the bulb itself swells out of the soil
          ctx.fillStyle = crop.fruit;
          ctx.beginPath(); ctx.arc(cx + dx, base - 8, big ? 13 : 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = crop.fruitTrim;
          ctx.beginPath(); ctx.arc(cx + dx, base - 8 - (big ? 9 : 5), big ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
        } else {
          fruitDot(crop, cx + dx, bushTop + dy + 6, fr);
        }
      }
      if (big) {
        // golden sparkle ring so "ready!" reads at a glance
        ctx.strokeStyle = `rgba(255, 214, 64, ${0.55 + 0.35 * Math.sin(time / 280)})`;
        ctx.lineWidth = 2.5;
        roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
        ctx.stroke();
      }
    }
    if (bed.fertilized) text('✦', r.x + r.w - 14, r.y + 18, { size: 13, color: '#ffe066', align: 'center' });
  }

  function drawAphids(r, time) {
    ctx.fillStyle = '#37474f';
    for (let i = 0; i < 4; i++) {
      const x = r.x + 24 + ((i * 23 + Math.floor(time / 300)) % 60);
      const y = r.y + 30 + ((i * 17) % 40);
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    text('aphids!', r.x + r.w / 2, r.y + 16, { size: 11, bold: true, color: '#b71c1c', align: 'center' });
  }

  function drawWell(state) {
    const r = wellRect();
    ctx.fillStyle = '#8d99ae';
    roundRect(r.x, r.y + 14, r.w, r.h - 14, 8);
    ctx.fill();
    ctx.fillStyle = '#457b9d';
    ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + 16, r.w / 2 - 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b3d22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + 14); ctx.lineTo(r.x + r.w / 2, r.y - 8); ctx.lineTo(r.x + r.w - 8, r.y + 14); ctx.stroke();
    text('WELL · refill', r.x + r.w / 2, r.y + r.h - 4, { size: 11, bold: true, color: '#fff', align: 'center' });
    region('well', { x: r.x, y: r.y - 10, w: r.w, h: r.h + 10 });
  }

  // The gardener stands by the bed last worked, holding the current
  // tool — with the watering can in hand when Water is selected.
  function drawGardener(state, ui) {
    const r = bedRect(ui.gardenerBed);
    const x = r.x + r.w + 4;
    const y = r.y + 26;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(x + 14, y + 74, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    // legs + body (overalls)
    ctx.fillStyle = '#3d5a80';
    roundRect(x + 4, y + 44, 9, 26, 3); ctx.fill();
    roundRect(x + 16, y + 44, 9, 26, 3); ctx.fill();
    ctx.fillStyle = '#e07a3f';
    roundRect(x + 2, y + 22, 26, 26, 6); ctx.fill();
    ctx.fillStyle = '#3d5a80';
    roundRect(x + 6, y + 34, 18, 14, 3); ctx.fill();
    // head + straw hat
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(x + 15, y + 12, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath(); ctx.ellipse(x + 15, y + 5, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    roundRect(x + 6, y - 4, 18, 8, 3); ctx.fill();
    // arm + held tool
    ctx.strokeStyle = '#f2c79b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 26, y + 28); ctx.lineTo(x + 38, y + 38); ctx.stroke();
    drawHeldTool(state, x + 40, y + 40, ui);
  }

  function drawHeldTool(state, x, y, ui) {
    if (state.tool === 'water') {
      // the watering can, tilted, with droplets when freshly poured
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.35);
      ctx.fillStyle = '#4f9ec4';
      roundRect(-4, -6, 22, 15, 3); ctx.fill();
      ctx.fillStyle = '#35708f';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(26, 6); ctx.lineTo(16, 8); ctx.fill();
      ctx.strokeStyle = '#35708f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(6, -8, 6, Math.PI, 0); ctx.stroke();
      ctx.restore();
      if (ui.time - ui.lastWaterAt < 450) {
        ctx.fillStyle = 'rgba(110,195,255,0.9)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(x + 22 + (i % 3) * 5, y + 12 + i * 5, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (state.tool === 'plant') {
      ctx.fillStyle = '#c94f38';
      roundRect(x - 6, y - 10, 15, 20, 2); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x + 1, y - 1, 4, 0, Math.PI * 2); ctx.fill();
    } else if (state.tool === 'harvest') {
      ctx.fillStyle = '#a4713d';
      roundRect(x - 8, y - 4, 20, 13, 2); ctx.fill();
      ctx.fillStyle = '#e2483d';
      ctx.beginPath(); ctx.arc(x, y - 6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 7, y - 5, 4, 0, Math.PI * 2); ctx.fill();
    } else if (state.tool === 'shovel') {
      ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 6, y + 4); ctx.stroke();
      ctx.fillStyle = '#9aa5b1';
      ctx.beginPath(); ctx.ellipse(x + 9, y + 9, 6, 8, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (state.tool === 'spray') {
      ctx.fillStyle = '#7cb350';
      roundRect(x - 4, y - 8, 11, 18, 3); ctx.fill();
      ctx.fillStyle = '#4d7c33';
      roundRect(x - 1, y - 14, 5, 6, 2); ctx.fill();
    } else if (state.tool === 'feed') {
      ctx.fillStyle = '#8a6b45';
      roundRect(x - 7, y - 6, 17, 15, 3); ctx.fill();
      text('✦', x + 1, y + 5, { size: 12, color: '#ffe066', align: 'center' });
    }
  }

  // ---------- right column: calendar, contract, notes ----------

  function drawCalendar(state) {
    panel(888, 84, 380, 208);
    const season = SEASONS[state.seasonIndex];
    text(`${season.name.toUpperCase()} CALENDAR`, 904, 108, { size: 15, bold: true, color: '#7a4d1d' });
    text(`Year ${state.year}`, 1252, 108, { size: 13, color: '#6b5636', align: 'right' });
    for (let d = 0; d < 7; d++) {
      const x = 904 + d * 51;
      const y = 120;
      const past = d < state.dayInSeason;
      const today = d === state.dayInSeason;
      ctx.fillStyle = past ? '#e3d7bd' : today ? '#ffe1a1' : '#fffdf4';
      roundRect(x, y, 46, 58, 8);
      ctx.fill();
      ctx.strokeStyle = today ? '#e8a13a' : '#c9b896';
      ctx.lineWidth = today ? 3 : 1.5;
      ctx.stroke();
      text(`${d + 1}`, x + 23, y + 16, { size: 12, bold: today, color: '#6b5636', align: 'center' });
      drawWeatherIcon(state.weatherWeek[d].icon, x + 23, y + 38, 11);
      if (today) text('today', x + 23, y + 53, { size: 9, bold: true, color: '#b06f14', align: 'center' });
    }
    const w = state.weatherWeek[state.dayInSeason];
    text(`Today: ${w.name}`, 904, 204, { size: 15, bold: true });
    text(w.blurb, 904, 224, { size: 12.5, color: '#6b5636' });
    const next = state.weatherWeek[state.dayInSeason + 1];
    if (next) text(`Tomorrow: ${next.name}`, 904, 244, { size: 12.5, color: '#6b5636' });
    text(`Season ends after day 7 — unpicked crops stay,`, 904, 264, { size: 12, color: '#6b5636' });
    text('contracts and weather roll over.', 904, 280, { size: 12, color: '#6b5636' });
  }

  function drawWeatherIcon(kind, x, y, r) {
    if (kind === 'sun' || kind === 'heat') {
      ctx.strokeStyle = kind === 'heat' ? '#e2571e' : '#e8a13a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2));
        ctx.lineTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5));
        ctx.stroke();
      }
      ctx.fillStyle = kind === 'heat' ? '#ff7043' : '#ffd94d';
      ctx.beginPath(); ctx.arc(x, y, r - 2, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'cloud' || kind === 'rain' || kind === 'storm') {
      ctx.fillStyle = '#b8c4ce';
      ctx.beginPath();
      ctx.arc(x - r * 0.4, y + 2, r * 0.62, 0, Math.PI * 2);
      ctx.arc(x + r * 0.35, y, r * 0.78, 0, Math.PI * 2);
      ctx.arc(x, y + 4, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'rain') {
        ctx.strokeStyle = '#4f9ec4'; ctx.lineWidth = 2;
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath(); ctx.moveTo(x + dx, y + r + 2); ctx.lineTo(x + dx - 2, y + r + 7); ctx.stroke();
        }
      }
      if (kind === 'storm') {
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.moveTo(x + 2, y + r - 1); ctx.lineTo(x - 4, y + r + 7); ctx.lineTo(x + 1, y + r + 7);
        ctx.lineTo(x - 2, y + r + 13); ctx.lineTo(x + 6, y + r + 4); ctx.lineTo(x + 1, y + r + 4);
        ctx.fill();
      }
    } else if (kind === 'frost') {
      ctx.strokeStyle = '#7fb2e8'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3));
        ctx.stroke();
      }
    }
  }

  function drawContract(state) {
    panel(888, 304, 380, 108);
    text('SEASON CONTRACT', 904, 328, { size: 15, bold: true, color: '#7a4d1d' });
    const c = state.purse.contract;
    if (!c) return;
    const crop = CROPS[c.crop];
    fruitDot(crop, 916, 352, 9);
    text(`Harvest ${c.count} × ${crop.name}`, 934, 358, { size: 15, bold: true });
    text(`reward ${c.reward}c`, 1252, 358, { size: 13, color: '#6b5636', align: 'right' });
    for (let i = 0; i < c.count; i++) {
      ctx.fillStyle = i < c.done ? '#7cb350' : '#e3d7bd';
      ctx.beginPath(); ctx.arc(916 + i * 24, 384, 8, 0, Math.PI * 2); ctx.fill();
      if (i < c.done) text('✓', 916 + i * 24, 389, { size: 12, bold: true, color: '#fff', align: 'center' });
    }
    if (c.paid) text('Complete! Bonus paid.', 1252, 389, { size: 13, bold: true, color: '#4d7c33', align: 'right' });
  }

  function drawNotes(state) {
    panel(888, 424, 380, 256);
    text('FIELD NOTES', 904, 448, { size: 15, bold: true, color: '#7a4d1d' });
    const lines = state.notes.slice(-8);
    lines.forEach((note, i) => {
      text(note, 904, 476 + i * 25, { size: 13.5, color: '#4d3a20' });
    });
    if (lines.length === 0) text('Your gardening journal is blank… for now.', 904, 476, { size: 13, color: '#8a7554' });
  }

  // ---------- hint bar, particles, overlay ----------

  function drawHintBar(state) {
    ctx.fillStyle = 'rgba(46,32,16,0.85)';
    ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
    const tool = TOOL_DEFS.find((t) => t.id === state.tool);
    const seedName = CROPS[state.seedId].name;
    const label = state.tool === 'plant' ? `Planting: ${seedName}. ${tool.hint}` : tool.hint;
    text(label, 16, VIEW_H - 12, { size: 14, color: '#ffe9b8' });
    text('Keys 1–6 tools · B buy seed · S sell basket · Space end day', VIEW_W - 16, VIEW_H - 12,
      { size: 13, color: '#d8c49a', align: 'right' });
  }

  function drawParticles(ui) {
    for (const p of ui.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOverlay(state) {
    ctx.fillStyle = 'rgba(30,20,8,0.42)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const card = { x: 390, y: 190, w: 500, h: 380 };
    panel(card.x, card.y, card.w, card.h, '#fff8ea');
    const o = state.overlay;
    text(o.title, card.x + card.w / 2, card.y + 58, { size: 27, bold: true, color: '#5b3d22', align: 'center' });
    o.lines.forEach((line, i) => {
      text(line, card.x + card.w / 2, card.y + 108 + i * 32, { size: 17, color: '#4d3a20', align: 'center' });
    });
    const btn = { x: card.x + 130, y: card.y + card.h - 78, w: 240, h: 48 };
    ctx.fillStyle = '#7cb350';
    roundRect(btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    text(o.button, btn.x + btn.w / 2, btn.y + 31, { size: 17, bold: true, color: '#fff', align: 'center' });
    region('overlay-button', btn);
  }

  function mixColor(a, b, t) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  return { draw, hit };
}
