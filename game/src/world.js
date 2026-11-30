// Ember Isle — world state: the island, its resources, the player, the wolves.
// All state lives in one plain object so a screenshot can stage it deterministically.
'use strict';

function newWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    time: 0,               // seconds since the run began
    dayTime: 0.10,         // 0..1 through the current day (starts just after dawn)
    day: 1,
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2 + 60, vx: 0, vy: 0,
      face: 1, moving: false,
      health: HEALTH_MAX, hunger: HUNGER_MAX,
      wood: 0, stone: 0, berry: 0, fiber: 0, roast: 0,
      torches: 0,
    },
    resources: [],         // trees, rocks, bushes, grass tufts
    wolves: [],
    campfire: null,        // { x, y, lit } once built
    shelter: null,         // { x, y } once built
    fireRing: { x: WORLD_W / 2, y: WORLD_H / 2 - 40 },
    shelterSpot: { x: WORLD_W / 2 + 150, y: WORLD_H / 2 - 40 },
    gather: null,          // { target, progress } while holding E
    messages: [],          // { text, at } — the last few hints and events
    score: { gathered: 0, built: 0, berriesEaten: 0, wolvesDodged: 0 },
    over: false,
    overReason: '',
    won: false,
    nightSpawned: false,
    cooked: 0,             // roast berries made at the fire
    sleepFlash: 0,
  };

  // Scatter the island. Keep the middle clear for the camp: the fire ring and the shelter
  // spot stay free so the player can always build there.
  const clear = (x, y) => dist(x, y, world.fireRing.x, world.fireRing.y) > 130
    && dist(x, y, world.shelterSpot.x, world.shelterSpot.y) > 120
    && dist(x, y, world.player.x, world.player.y) > 90;
  const place = (kind, n, rMin, rMax) => {
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, tries = 0;
      do {
        x = 60 + rand() * (WORLD_W - 120);
        y = 60 + rand() * (WORLD_H - 120);
        tries++;
      } while (!clear(x, y) && tries < 40);
      const r = rMin + rand() * (rMax - rMin);
      world.resources.push({ kind, x, y, r, hp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1,
        maxHp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1, regrow: 0, sway: rand() * Math.PI * 2 });
    }
  };
  place('tree', 26, 15, 20);
  place('rock', 14, 13, 18);
  place('bush', 12, 12, 16);
  place('grass', 20, 9, 13);
  // A pond in the south-west corner, purely visual, with reeds around it.
  world.pond = { x: 240, y: WORLD_H - 200, rx: 130, ry: 70 };
  return world;
}

function phaseAt(dayTime) {
  for (const p of PHASES) if (dayTime >= p.from && dayTime < p.to) return p;
  return PHASES[PHASES.length - 1];
}

function isNight(world) { return phaseAt(world.dayTime).name === 'night'; }

function say(world, text) {
  world.messages.push({ text, at: world.time });
  if (world.messages.length > 4) world.messages.shift();
}

// The nearest workable resource to the player, if one is in reach.
function nearestResource(world) {
  const p = world.player;
  let best = null, bestD = GATHER_RANGE + 24;
  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    const d = dist(p.x, p.y, r.x, r.y) - r.r;
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

function canAfford(player, cost) {
  return Object.keys(cost).every((k) => player[k] >= cost[k]);
}

function pay(player, cost) {
  for (const k of Object.keys(cost)) player[k] -= cost[k];
}

function resourceYield(kind) {
  if (kind === 'tree') return { wood: 2 };
  if (kind === 'rock') return { stone: 2 };
  if (kind === 'bush') return { berry: 3 };
  return { fiber: 2 }; // grass
}

function resourceVerb(kind) {
  if (kind === 'tree') return 'Chopped wood';
  if (kind === 'rock') return 'Mined stone';
  if (kind === 'bush') return 'Picked berries';
  return 'Cut fiber';
}

// ---- simulation: one tick of the world ----

function stepWorld(world, input, dt) {
  const p = world.player;
  if (world.over) return;
  world.time += dt;

  // The clock: a day rolls over into the next morning.
  world.dayTime += dt / DAY_LENGTH_S;
  if (world.dayTime >= 1) {
    world.dayTime -= 1;
    world.day += 1;
    world.nightSpawned = false;
    say(world, 'Day ' + world.day + ' — the sun rises over Ember Isle.');
    for (const r of world.resources) {
      if (r.kind === 'bush' && r.hp <= 0 && r.regrow > 0) { r.hp = r.maxHp; r.regrow = 0; }
    }
  }
  const phase = phaseAt(world.dayTime);

  // Night brings the wolves: one per night, two from the third night on.
  if (phase.name === 'night' && !world.nightSpawned) {
    world.nightSpawned = true;
    const count = world.day >= 3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      world.wolves.push({
        x: clamp(p.x + Math.cos(angle) * 420, 40, WORLD_W - 40),
        y: clamp(p.y + Math.sin(angle) * 300, 40, WORLD_H - 40),
        biteAt: 0, run: 0,
      });
    }
    say(world, count === 1 ? 'Something howls in the dark…' : 'Wolves! Stay near the firelight.');
  }

  // Movement: plain, no acceleration tricks, so the game feels fair on a keyboard.
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) p.face = mx !== 0 ? Math.sign(mx) : p.face;
  p.x = clamp(p.x + (mx / len) * PLAYER_SPEED * dt, 24, WORLD_W - 24);
  p.y = clamp(p.y + (my / len) * PLAYER_SPEED * dt, 24, WORLD_H - 24);

  // Hunger always ticks; an empty belly eats your health.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_S * dt);
  if (p.hunger <= 0) p.health -= STARVE_DPS * dt;

  // The fire and the shelter are the only warm places: fed and near one, you mend.
  const nearFire = world.campfire && world.campfire.lit
    && dist(p.x, p.y, world.campfire.x, world.campfire.y) < 120;
  const inShelter = world.shelter
    && dist(p.x, p.y, world.shelter.x, world.shelter.y) < 70;
  if (p.hunger > 0 && nearFire) p.health = Math.min(HEALTH_MAX, p.health + CAMPFIRE_HEAL_PER_S * dt);
  if (p.hunger > 0 && inShelter) p.health = Math.min(HEALTH_MAX, p.health + SHELTER_HEAL_PER_S * dt);

  // Cooking: raw berries turn into roast berries while you stand by a lit fire.
  if (nearFire && p.berry > 0) {
    world.cooked += dt;
    if (world.cooked >= 2) {
      world.cooked = 0;
      p.berry -= 1; p.roast += 1;
      say(world, 'A berry roasts over the fire. (+1 roast berry)');
    }
  }

  // Gathering: hold E beside a resource; each hit takes a little work.
  const target = nearestResource(world);
  if (input.gather && target) {
    if (!world.gather || world.gather.target !== target) world.gather = { target, progress: 0 };
    world.gather.progress += dt;
    if (world.gather.progress >= GATHER_HIT_S) {
      world.gather.progress = 0;
      target.hp -= 1;
      const gain = resourceYield(target.kind);
      for (const k of Object.keys(gain)) p[k] += gain[k];
      world.score.gathered += 1;
      if (target.hp <= 0) {
        say(world, resourceVerb(target.kind) + ' — ' + gainText(gain) + '.');
        if (target.kind === 'bush') target.regrow = 1; // berries grow back by morning
        world.gather = null;
      }
    }
  } else {
    world.gather = null;
  }

  // Wolves hunt at night and shy away from firelight.
  for (const w of world.wolves) {
    const dFire = world.campfire && world.campfire.lit
      ? dist(w.x, w.y, world.campfire.x, world.campfire.y) : Infinity;
    const dPlayer = dist(w.x, w.y, p.x, p.y);
    let tx, ty, speed = WOLF_SPEED;
    if (dFire < 150) { // the light drives them off: they circle out of it
      tx = w.x + (w.x - world.campfire.x); ty = w.y + (w.y - world.campfire.y); speed = WOLF_SPEED * 0.7;
    } else { tx = p.x; ty = p.y; }
    const d = Math.max(1, dist(w.x, w.y, tx, ty));
    w.x += ((tx - w.x) / d) * speed * dt;
    w.y += ((ty - w.y) / d) * speed * dt;
    w.x = clamp(w.x, 24, WORLD_W - 24);
    w.y = clamp(w.y, 24, WORLD_H - 24);
    if (dPlayer < PLAYER_RADIUS + 16 && world.time - w.biteAt > WOLF_BITE_COOLDOWN_S) {
      w.biteAt = world.time;
      p.health -= WOLF_BITE;
      say(world, 'A wolf bites you! (-' + WOLF_BITE + ' health)');
    }
  }
  // Dawn scatters whatever is left of the pack.
  if (phase.name !== 'night' && world.wolves.length > 0) {
    world.score.wolvesDodged += world.wolves.length;
    world.wolves = [];
    say(world, 'The wolves melt away with the dark.');
  }

  if (p.health <= 0) {
    p.health = 0;
    world.over = true;
    world.overReason = 'You did not survive the island.';
  }
  if (world.day > 5 && !world.over) {
    world.over = true;
    world.won = true;
    world.overReason = 'Five dawns on Ember Isle — you survived!';
  }
}

function gainText(gain) {
  return Object.keys(gain).map((k) => '+' + gain[k] + ' ' + k).join(', ');
}

// ---- player actions the keys trigger ----

function tryBuild(world) {
  const p = world.player;
  const nearRing = dist(p.x, p.y, world.fireRing.x, world.fireRing.y) < 90;
  const nearSpot = dist(p.x, p.y, world.shelterSpot.x, world.shelterSpot.y) < 90;
  if (!world.campfire && nearRing) {
    if (!canAfford(p, COSTS.campfire)) { say(world, 'Campfire needs 5 wood and 3 stone.'); return; }
    pay(p, COSTS.campfire);
    world.campfire = { x: world.fireRing.x, y: world.fireRing.y, lit: true };
    world.score.built += 1;
    say(world, 'The campfire catches! Warmth, light — and roast berries.');
    return;
  }
  if (!world.shelter && nearSpot) {
    if (!canAfford(p, COSTS.shelter)) { say(world, 'Shelter needs 8 wood and 4 fiber.'); return; }
    pay(p, COSTS.shelter);
    world.shelter = { x: world.shelterSpot.x, y: world.shelterSpot.y };
    world.score.built += 1;
    say(world, 'Shelter built. Rest inside to mend, or sleep through the night (Z).');
    return;
  }
  if (world.campfire && !world.shelter && nearSpot) say(world, 'Shelter needs 8 wood and 4 fiber.');
  else if (world.shelter && !world.campfire && nearRing) say(world, 'Campfire needs 5 wood and 3 stone.');
  else say(world, 'Nothing to build here — stand by the stone ring or the flat clearing.');
}

function tryEat(world) {
  const p = world.player;
  if (p.roast > 0) {
    p.roast -= 1;
    p.hunger = Math.min(HUNGER_MAX, p.hunger + ROAST_FOOD);
    world.score.berriesEaten += 1;
    say(world, 'Roast berry, warm and sweet. (+' + ROAST_FOOD + ' hunger)');
  } else if (p.berry > 0) {
    p.berry -= 1;
    p.hunger = Math.min(HUNGER_MAX, p.hunger + BERRY_FOOD);
    world.score.berriesEaten += 1;
    say(world, 'Ate a berry. (+' + BERRY_FOOD + ' hunger)');
  } else {
    say(world, 'Nothing to eat — pick berries from the bushes.');
  }
}

function trySleep(world) {
  const p = world.player;
  if (!world.shelter) { say(world, 'No shelter yet — build one first (B at the flat clearing).'); return; }
  if (dist(p.x, p.y, world.shelter.x, world.shelter.y) > 70) {
    say(world, 'Stand inside the shelter to sleep.');
    return;
  }
  if (phaseAt(world.dayTime).name !== 'night') { say(world, 'Too early to sleep — wait for night.'); return; }
  p.hunger = Math.max(0, p.hunger - SLEEP_HUNGER_COST);
  p.health = Math.min(HEALTH_MAX, p.health + 30);
  world.dayTime = 0.02; // wake at first light
  world.day += 1;
  world.nightSpawned = false;
  world.wolves = [];
  world.sleepFlash = 1;
  say(world, 'You sleep through the night. Day ' + world.day + ' dawns.');
}

// Stage a scene for a screenshot: same seed, same island, a chosen moment.
// ?shot=start | gather | night | build — each one shows a different survival beat.
function applyShot(world, shot) {
  const p = world.player;
  if (shot === 'gather') {
    world.dayTime = 0.25;
    // Stage beside the most isolated mid-island tree, so the tree — not a tuft of
    // grass — is the nearest resource and the prompt, the player and the work ring
    // all read in one frame, clear of the HUD bar.
    let tree = null, bestGap = -1;
    for (const r of world.resources) {
      if (r.kind !== 'tree' || r.y < 250 || r.y > 750) continue;
      let gap = Infinity;
      for (const o of world.resources) {
        if (o === r) continue;
        gap = Math.min(gap, dist(r.x, r.y, o.x, o.y));
      }
      if (gap > bestGap) { bestGap = gap; tree = r; }
    }
    if (!tree) tree = world.resources.find((r) => r.kind === 'tree');
    p.x = tree.x + 42; p.y = tree.y + 12;
    p.wood = 4; p.stone = 2; p.fiber = 1;
    world.shotTarget = tree; // the loop re-asserts the staged gather every frame
    world.gather = { target: tree, progress: 0.35 };
  } else if (shot === 'night') {
    world.dayTime = 0.78;
    world.campfire = { x: world.fireRing.x, y: world.fireRing.y, lit: true };
    p.x = world.fireRing.x + 46; p.y = world.fireRing.y + 30;
    p.wood = 6; p.stone = 4; p.berry = 2; p.roast = 1;
    p.hunger = 62;
    world.wolves = [{ x: world.fireRing.x + 190, y: world.fireRing.y - 60, biteAt: 0, run: 0 }];
  } else if (shot === 'build') {
    world.dayTime = 0.30;
    world.campfire = { x: world.fireRing.x, y: world.fireRing.y, lit: true };
    world.shelter = { x: world.shelterSpot.x, y: world.shelterSpot.y };
    p.x = world.shelterSpot.x - 60; p.y = world.shelterSpot.y + 40;
    p.wood = 9; p.stone = 5; p.berry = 4; p.fiber = 6; p.roast = 2;
    world.score.built = 2; world.score.gathered = 14;
    say(world, 'Shelter built. Rest inside to mend, or sleep through the night (Z).');
  } else { // start: a fresh morning, the island ahead
    world.dayTime = 0.16;
    p.x = WORLD_W / 2; p.y = WORLD_H / 2 + 120;
    say(world, 'Day 1 — gather wood, stone and berries before dark.');
  }
}
