// Ember Isle — rendering: the island, its creatures and the light. Flat colours, simple
// shapes, drawn fresh every frame from the world state (nothing is pre-rendered).
'use strict';

function drawWorld(ctx, world, cam) {
  const phase = phaseAt(world.dayTime);
  // Ground: grass with a sandy rim where the island meets the sea.
  ctx.fillStyle = '#79b264';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Sand ring.
  ctx.fillStyle = '#e0c98f';
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 6, WORLD_H / 2 - 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#79b264';
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 70, WORLD_H / 2 - 70, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sea beyond the sand.
  ctx.strokeStyle = '#4f9bb5';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 + 8, WORLD_H / 2 + 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pond.
  ctx.fillStyle = '#5fa8c9';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7cc0dd';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 20, world.pond.y - 8, world.pond.rx - 34, world.pond.ry - 26, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSpots(ctx, world);
  drawResources(ctx, world);
  drawShelter(ctx, world);
  drawCampfire(ctx, world);
  drawWolves(ctx, world);
  drawPlayer(ctx, world);
  ctx.restore();

  // Day/night: a dark wash whose depth follows the phase, cut open around the fire.
  if (phase.dark > 0.02) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 14, 38, ' + phase.dark.toFixed(2) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (world.campfire && world.campfire.lit) {
      const fx = world.campfire.x - cam.x, fy = world.campfire.y - cam.y;
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 210);
      g.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.fillRect(fx - 220, fy - 220, 440, 440);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = g;
      ctx.fillRect(fx - 220, fy - 220, 440, 440);
    }
    ctx.restore();
  }
  // The sky tint at dawn and dusk, light enough to keep the game readable.
  if (phase.name === 'dawn' || phase.name === 'dusk') {
    ctx.fillStyle = phase.name === 'dawn' ? 'rgba(247, 200, 115, 0.10)' : 'rgba(232, 128, 79, 0.12)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawSpots(ctx, world) {
  // The stone ring where a campfire goes, and the flat clearing for a shelter.
  ctx.strokeStyle = '#8d8d8d';
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.arc(world.fireRing.x, world.fireRing.y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath();
    ctx.arc(world.fireRing.x + Math.cos(a) * 30, world.fireRing.y + Math.sin(a) * 30, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(world.shelterSpot.x, world.shelterSpot.y, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawResources(ctx, world) {
  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    const wob = Math.sin(world.time * 1.4 + r.sway) * 1.5;
    if (r.kind === 'tree') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(r.x - 5, r.y - 6, 10, 26);
      ctx.fillStyle = '#2f7d32';
      ctx.beginPath(); ctx.arc(r.x + wob, r.y - 22, r.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f9b3f';
      ctx.beginPath(); ctx.arc(r.x - 8 + wob, r.y - 12, r.r - 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + 9 + wob, r.y - 12, r.r - 6, 0, Math.PI * 2); ctx.fill();
    } else if (r.kind === 'rock') {
      ctx.fillStyle = '#8d9299';
      ctx.beginPath();
      ctx.moveTo(r.x - r.r, r.y + r.r * 0.6);
      ctx.lineTo(r.x - r.r * 0.5, r.y - r.r * 0.8);
      ctx.lineTo(r.x + r.r * 0.6, r.y - r.r * 0.7);
      ctx.lineTo(r.x + r.r, r.y + r.r * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a9adb3';
      ctx.beginPath();
      ctx.moveTo(r.x - r.r * 0.5, r.y - r.r * 0.8);
      ctx.lineTo(r.x + r.r * 0.2, r.y - r.r * 0.9);
      ctx.lineTo(r.x + r.r * 0.6, r.y - r.r * 0.7);
      ctx.closePath(); ctx.fill();
    } else if (r.kind === 'bush') {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#43a047';
      ctx.beginPath(); ctx.arc(r.x - 6, r.y - 4, r.r - 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d32f2f';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(r.x - 7 + i * 7, r.y - 2 + (i % 2) * 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else { // grass tuft
      ctx.strokeStyle = '#4c9a3f';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(r.x + i * 4, r.y + 8);
        ctx.quadraticCurveTo(r.x + i * 5, r.y - 6, r.x + i * 7 + wob, r.y - 12);
        ctx.stroke();
      }
    }
    // Hit flash: the resource shakes and shows its remaining work.
    if (world.gather && world.gather.target === r) {
      const rr = 13 + world.gather.progress * 14;
      const cy = r.y - r.r - 38; // above the canopy, so the ring reads at a glance
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(r.x, cy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e65100';
      ctx.beginPath();
      ctx.moveTo(r.x, cy - rr);
      ctx.arc(r.x, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (world.gather.progress / GATHER_HIT_S));
      ctx.lineTo(r.x, cy);
      ctx.fill();
    }
  }
}

function drawCampfire(ctx, world) {
  if (!world.campfire) return;
  const f = world.campfire;
  const flick = Math.sin(world.time * 9) * 3 + Math.sin(world.time * 23) * 1.5;
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(f.x - 16, f.y - 4, 32, 8);
  ctx.fillRect(f.x - 10, f.y - 10, 20, 8);
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 26 - flick);
  ctx.quadraticCurveTo(f.x + 12, f.y - 8, f.x, f.y + 2);
  ctx.quadraticCurveTo(f.x - 12, f.y - 8, f.x, f.y - 26 - flick);
  ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 16 - flick * 0.6);
  ctx.quadraticCurveTo(f.x + 7, f.y - 4, f.x, f.y + 2);
  ctx.quadraticCurveTo(f.x - 7, f.y - 4, f.x, f.y - 16 - flick * 0.6);
  ctx.fill();
}

function drawShelter(ctx, world) {
  if (!world.shelter) return;
  const s = world.shelter;
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(s.x - 34, s.y + 18);
  ctx.lineTo(s.x, s.y - 26);
  ctx.lineTo(s.x + 34, s.y + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.moveTo(s.x - 22, s.y + 18);
  ctx.lineTo(s.x, s.y - 12);
  ctx.lineTo(s.x + 22, s.y + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3e2723';
  ctx.fillRect(s.x - 8, s.y + 2, 16, 16);
}

function drawWolves(ctx, world) {
  for (const w of world.wolves) {
    ctx.fillStyle = '#5d6d7e';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w.x - 18, w.y - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6d7e';
    ctx.beginPath();
    ctx.moveTo(w.x - 24, w.y - 13); ctx.lineTo(w.x - 20, w.y - 20); ctx.lineTo(w.x - 16, w.y - 13);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x - 14, w.y - 13); ctx.lineTo(w.x - 10, w.y - 20); ctx.lineTo(w.x - 6, w.y - 13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d6d7e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w.x + 18, w.y - 2);
    ctx.quadraticCurveTo(w.x + 28, w.y - 10, w.x + 26, w.y - 16);
    ctx.stroke();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(w.x - 20, w.y - 8, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const bob = p.moving ? Math.sin(world.time * 12) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a castaway in a teal shirt, straw hat, and a satchel.
  ctx.fillStyle = '#00838f';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4c89a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 10 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 15 + bob, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(p.x - p.face * 12, p.y + 4 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look where you walk.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(p.x + p.face * 4, p.y - 11 + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

// ---- HUD and overlays, drawn in screen space ----

function drawHud(ctx, world) {
  const p = world.player;
  const phase = phaseAt(world.dayTime);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(10, 26, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#e8f5e9';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  bar(ctx, 16, 12, 170, 14, p.health / HEALTH_MAX, '#e53935', 'HP');
  bar(ctx, 16, 34, 170, 14, p.hunger / HUNGER_MAX, '#fb8c00', 'FOOD');
  ctx.fillStyle = '#e8f5e9';
  ctx.fillText('Day ' + world.day + ' · ' + phase.name, 210, 20);
  // A little clock: the sun or moon rides an arc through the day.
  const cx = 400, cy = 30, r = 20;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
  const a = Math.PI + world.dayTime * Math.PI;
  const sx = cx + Math.cos(a) * r, sy = cy - Math.sin(a) * r;
  ctx.fillStyle = phase.name === 'night' ? '#eceff1' : '#ffeb3b';
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
  // Inventory.
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#e8f5e9';
  const inv = 'Wood ' + p.wood + '   Stone ' + p.stone + '   Berry ' + p.berry
    + '   Fiber ' + p.fiber + '   Roast ' + p.roast;
  ctx.fillText(inv, 460, 20);
  ctx.fillStyle = '#b9e4b0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Gathered ' + world.score.gathered + '  ·  Built ' + world.score.built
    + '  ·  Survive 5 dawns to win', 460, 42);

  // Context prompt: what E and B do right here, right now.
  const prompt = contextPrompt(world);
  if (prompt) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 24;
    ctx.fillStyle = 'rgba(10, 26, 16, 0.8)';
    ctx.fillRect((VIEW_W - w) / 2, VIEW_H - 96, w, 30);
    ctx.fillStyle = '#fff59d';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 80);
    ctx.textAlign = 'left';
  }

  // Recent messages.
  ctx.font = '13px system-ui, sans-serif';
  let y = VIEW_H - 64;
  for (let i = world.messages.length - 1; i >= 0; i--) {
    const m = world.messages[i];
    const age = world.time - m.at;
    if (age > 6) continue;
    ctx.fillStyle = 'rgba(232, 245, 233, ' + (1 - age / 7).toFixed(2) + ')';
    ctx.fillText(m.text, 16, y);
    y -= 18;
  }

  // Game over / win.
  if (world.over) {
    ctx.fillStyle = 'rgba(5, 10, 8, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = world.won ? '#aeea00' : '#ff8a65';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.won ? 'You survived!' : 'Game over', VIEW_W / 2, VIEW_H / 2 - 30);
    ctx.fillStyle = '#e8f5e9';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(world.overReason, VIEW_W / 2, VIEW_H / 2 + 8);
    ctx.fillText('Days: ' + world.day + '  ·  Gathered: ' + world.score.gathered
      + '  ·  Built: ' + world.score.built + '  ·  Berries eaten: ' + world.score.berriesEaten,
      VIEW_W / 2, VIEW_H / 2 + 36);
    ctx.fillStyle = '#fff59d';
    ctx.fillText('Press R to play again', VIEW_W / 2, VIEW_H / 2 + 70);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText(label, x + 4, y + h / 2 + 0.5);
}

function contextPrompt(world) {
  const p = world.player;
  const target = nearestResource(world);
  if (target) return 'Hold E — ' + gatherLabel(target.kind);
  const nearRing = dist(p.x, p.y, world.fireRing.x, world.fireRing.y) < 90;
  const nearSpot = dist(p.x, p.y, world.shelterSpot.x, world.shelterSpot.y) < 90;
  if (!world.campfire && nearRing) return 'Press B — build campfire (5 wood, 3 stone)';
  if (!world.shelter && nearSpot) return 'Press B — build shelter (8 wood, 4 fiber)';
  if (world.shelter && nearSpot && phaseAt(world.dayTime).name === 'night') return 'Press Z — sleep until dawn';
  if (p.hunger < 35 && (p.berry > 0 || p.roast > 0)) return 'Press Q — eat something';
  return '';
}

function gatherLabel(kind) {
  if (kind === 'tree') return 'chop this tree';
  if (kind === 'rock') return 'mine this rock';
  if (kind === 'bush') return 'pick these berries';
  return 'cut this grass';
}
