// Mouse and keyboard control. Clicks are resolved through the
// renderer's region list (regions are registered while drawing), keys
// map to tools and shortcuts. Nothing here knows game rules — it only
// turns gestures into actions.

import { TOOL_DEFS } from './config.js';
import { unlockAudio } from './audio.js';

export function attachInput(canvas, renderer, state, actions, ui) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGameCoords(event);
    const found = renderer.hit(x, y);
    ui.hoverBed = found && found.kind === 'bed' ? found.index : -1;
    canvas.style.cursor = found ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    unlockAudio();
    if (state.overlay) {
      const { x, y } = toGameCoords(event);
      const found = renderer.hit(x, y);
      if (found && found.kind === 'overlay-button') actions.overlayButton();
      return;
    }
    const { x, y } = toGameCoords(event);
    const found = renderer.hit(x, y);
    if (!found) return;
    if (found.kind === 'bed') actions.clickBed(found.index);
    else if (found.kind === 'well') actions.clickWell();
    else if (found.kind === 'seed-row') actions.selectSeed(found.cropId);
    else if (found.kind === 'buy-seed') actions.buySeed(found.cropId);
    else if (found.kind === 'tool') actions.selectTool(found.toolId);
    else if (found.kind === 'sell') actions.sell();
    else if (found.kind === 'end-day') actions.endDay();
  });

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (state.overlay) actions.overlayButton();
      else actions.endDay();
      return;
    }
    if (state.overlay) return;
    const tool = TOOL_DEFS.find((t) => t.key === event.key);
    if (tool) {
      actions.selectTool(tool.id);
      return;
    }
    if (event.key === 'b' || event.key === 'B') actions.buySeed(state.seedId);
    if (event.key === 'r' || event.key === 'R') actions.clickWell();
    if (event.key === 's' || event.key === 'S') actions.sell();
  });
}
