// Ember Isle — tuning and small helpers. Every number here is ours, tuned by play-testing
// the build in this same session (day length, drain rates, costs, speeds).
'use strict';

// Canvas and world size. The island is bigger than the screen; the camera follows the player.
const VIEW_W = 960;
const VIEW_H = 600;
const WORLD_W = 1500;
const WORLD_H = 1000;

// A full day lasts two minutes of play: dawn, day, dusk, night.
const DAY_LENGTH_S = 120;
const PHASES = [
  { name: 'dawn',  from: 0.00, to: 0.12, sky: '#f7c873', dark: 0.10 },
  { name: 'day',   from: 0.12, to: 0.50, sky: '#8ec9ee', dark: 0.00 },
  { name: 'dusk',  from: 0.50, to: 0.62, sky: '#e8804f', dark: 0.18 },
  { name: 'night', from: 0.62, to: 1.00, sky: '#0d1b33', dark: 0.55 },
];

const PLAYER_SPEED = 175;          // px per second on foot
const PLAYER_RADIUS = 14;
const GATHER_RANGE = 52;           // how close you must stand to work a resource
const GATHER_HIT_S = 0.55;         // seconds of holding E per hit
const WOLF_SPEED = 148;            // a little slower than the player: you can outrun one
const WOLF_BITE = 12;              // health lost per bite
const WOLF_BITE_COOLDOWN_S = 1.1;

const HUNGER_MAX = 100;
const HEALTH_MAX = 100;
const HUNGER_DRAIN_PER_S = 0.45;   // about 3.7 minutes from full to empty
const BERRY_FOOD = 12;             // hunger restored by one raw berry
const ROAST_FOOD = 26;             // hunger restored by one roast berry
const STARVE_DPS = 2.2;            // health lost per second while starving
const CAMPFIRE_HEAL_PER_S = 1.4;   // health regained per second beside a lit fire, fed
const SHELTER_HEAL_PER_S = 2.0;    // health regained per second resting in the shelter
const SLEEP_HUNGER_COST = 18;      // hunger spent sleeping through the night

// Building costs, in gathered units.
const COSTS = {
  campfire: { wood: 5, stone: 3 },
  shelter:  { wood: 8, fiber: 4 },
  torch:    { wood: 2, fiber: 1 },
};

// Small deterministic RNG so a screenshot seed always stages the same island.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function lerp(a, b, t) { return a + (b - a) * t; }

// A stable id for the run, used only to label screenshots and the dossier.
const BUILD_ID = 'ember-isle-20261201';
