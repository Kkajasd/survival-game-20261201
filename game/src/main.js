// Ember Isle — the loop: input, camera, the tick, and the screenshot staging hook.
// Loads after config.js, world.js and render.js; runs the game on the page's canvas.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
let world = newWorld(seed);
if (params.get('shot')) applyShot(world, params.get('shot'));

const input = { up: false, down: false, left: false, right: false, gather: false };
const keys = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyE: 'gather',
};

// Tiny sounds, made by the browser itself — no audio files to ship.
let audio = null;
function blip(freq, dur) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + dur);
  } catch (_) { /* a silent game is still a game */ }
}

let lastGatherHp = -1;
function noteGather(world) {
  const t = world.gather ? world.gather.target : null;
  if (t && t.hp !== lastGatherHp) { lastGatherHp = t.hp; blip(220 + t.hp * 40, 0.08); }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = keys[e.code];
  if (k) { input[k] = true; e.preventDefault(); return; }
  if (e.code === 'KeyB') { tryBuild(world); blip(330, 0.12); }
  if (e.code === 'KeyQ') { tryEat(world); blip(520, 0.09); }
  if (e.code === 'KeyZ') { trySleep(world); blip(180, 0.2); }
  if (e.code === 'KeyR' && world.over) { world = newWorld(seed); lastGatherHp = -1; }
});
window.addEventListener('keyup', (e) => {
  const k = keys[e.code];
  if (k) input[k] = false;
});

const cam = { x: 0, y: 0 };
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stepWorld(world, input, dt);
  noteGather(world);
  // A staged screenshot keeps its gather pose: the sim clears it without E held.
  if (params.get('shot') === 'gather' && world.shotTarget) {
    world.gather = { target: world.shotTarget, progress: 0.35 };
  }
  // The camera trails the player and never leaves the island.
  const p = world.player;
  const tx = clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const ty = clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  cam.x += (tx - cam.x) * Math.min(1, dt * 6);
  cam.y += (ty - cam.y) * Math.min(1, dt * 6);
  drawWorld(ctx, world, cam);
  drawHud(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
