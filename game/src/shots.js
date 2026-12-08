// Screenshot scenes (?shot=...&seed=...): deterministic states the maker
// photographs for the entry. Each sets the world, then signals readiness
// with window.__shotReady once the scene has rendered.

import { PITCH, SCENES } from './config.js';
import { clamp } from './random.js';
import { endMatch, restart, scoreGoal, startMatch, update } from './world.js';

// Drive the controlled player toward the ball for a few simulated seconds
// so the staged scene shows natural positions, not the kick-off formation.
function simulate(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    const ball = world.ball;
    const player = world.controlled;
    world.keys = { up: false, down: false, left: false, right: false };
    if (player) {
      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      if (Math.abs(dx) > 12) world.keys[dx > 0 ? 'right' : 'left'] = true;
      if (Math.abs(dy) > 12) world.keys[dy > 0 ? 'down' : 'up'] = true;
    }
    update(world, 1 / 60);
  }
  world.keys = { up: false, down: false, left: false, right: false };
}

// Put every outfield player near their formation spot, shifted upfield or
// back, so the staged frame reads as a real moment of the match.
function setShape(world, emberShift, frostShift) {
  for (const player of world.players) {
    const shift = player.team === 'ember' ? emberShift : frostShift;
    // Keepers stay near their own line even when the team pushes up.
    const applied = player.role === 'GK' ? shift * 0.2 : shift;
    player.x = clamp(player.homeX + applied, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    player.y = player.homeY;
    player.face = player.team === 'ember' ? 0 : Math.PI;
  }
}

export function stageShot(world, shot, seed) {
  world.seed = seed;
  if (shot === 'start') {
    world.scene = SCENES.title;
    world.time = 2.5;
    return;
  }
  startMatch(world);
  if (shot === 'play') {
    // Mid-match: Ash has the ball on the edge of the box, Ember one up,
    // Frost falling back. Positions are set from the formation spots so
    // the frame reads at a glance.
    setShape(world, 170, -40);
    const ash = world.players[4];
    ash.x = 830;
    ash.y = 430;
    ash.face = 0;
    world.controlled = ash;
    world.ball.owner = ash;
    world.ball.lastTouch = ash;
    world.ball.x = ash.x + 24;
    world.ball.y = ash.y;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.z = 0;
    world.score = { ember: 1, frost: 0 };
    world.clock = 72;
    world.confetti = [];
    world.message = 'Ash has it — cut inside and shoot!';
    world.time = 2.5;
    return;
  }
  if (shot === 'complete') {
    // The goal moment: Ash has just buried it, 2–0, crowd roaring.
    setShape(world, 120, -80);
    const ash = world.players[4];
    ash.x = 1110;
    ash.y = 420;
    ash.face = 0;
    const ivo = world.players.find((p) => p.team === 'frost' && p.role === 'GK');
    ivo.x = 1185;
    ivo.y = 330;
    world.score = { ember: 1, frost: 0 };
    world.clock = 45;
    world.confetti = [];
    world.ball.owner = null;
    world.ball.x = 1246;
    world.ball.y = 392;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.z = 0;
    world.ball.lastTouch = ash;
    scoreGoal(world, 'ember');
    world.time = 2.5;
    return;
  }
  if (shot === 'end') {
    // Full time: Ember win 3–1. Players hold a loose end-of-match shape
    // (set from formation spots, not a simulated pile-up at one goal).
    setShape(world, 60, -60);
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w / 2;
    world.ball.y = PITCH.y + PITCH.h / 2;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.z = 0;
    world.confetti = [];
    world.score = { ember: 3, frost: 1 };
    world.shots = { ember: 9, frost: 5 };
    world.clock = 0;
    endMatch(world);
    world.time = 2.5;
    return;
  }
  // Unknown shot: plain kick-off.
  world.scene = SCENES.play;
}

export function markShotReady() {
  window.__shotReady = true;
}

// Exposed for the headless autopilot test: play a whole match by the
// world's own API — kick off, chase, dribble, shoot, full time, restart.
export function playThrough(world) {
  startMatch(world);
  simulate(world, 8);
  // Force a goal for the test: move the keeper out of the way, then put
  // the ball just inside the line, travelling fast enough that nobody
  // can trap it first.
  const ivo = world.players.find((p) => p.team === 'frost' && p.role === 'GK');
  ivo.x = 1150;
  ivo.y = 250;
  world.ball.owner = null;
  world.ball.x = 1225;
  world.ball.y = 392;
  world.ball.vx = 500;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.lastTouch = world.players[4];
  update(world, 1 / 60);
  update(world, 1 / 60);
  // Run the celebration out, then the clock, to reach full time.
  world.clock = 0.05;
  for (let i = 0; i < 400 && world.scene !== 'fulltime'; i += 1) update(world, 1 / 60);
  restart(world);
  return world;
}
