// Ember Strikers — game state, ball physics, team AI, goals and the clock.
// Top-down 5v5: you drive the Ember player nearest the ball (the ring shows
// who), WASD/arrows to run, Shift to sprint, mouse to aim, click to shoot,
// Space or X to pass. Two minutes, then full time.

import { FORMATION, GOAL_CELEBRATION_SECONDS, MATCH_SECONDS, PITCH, SCENES, SQUADS, TEAMS, TUNING } from './config.js';
import { clamp, distance, makeRandom } from './random.js';
import { playCrowd, playGoalHorn, playKick, playPass, playWhistle } from './audio.js';

function goalX(teamId) {
  return TEAMS[teamId].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(teamId) {
  return TEAMS[teamId].attacksRight ? PITCH.x : PITCH.x + PITCH.w;
}

export function createWorld(seed) {
  const random = makeRandom(seed);
  const crowd = [];
  for (let i = 0; i < 260; i += 1) {
    crowd.push({
      x: random() * 1280,
      y: random() * 64,
      color: random() < 0.5 ? '#f97316' : random() < 0.5 ? '#3b82f6' : '#e5e7eb',
      r: 2 + random() * 2.5,
    });
  }
  const world = {
    seed,
    random,
    scene: SCENES.title,
    paused: false,
    clock: MATCH_SECONDS,
    score: { ember: 0, frost: 0 },
    players: [],
    ball: { x: 640, y: 392, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null },
    controlled: null,
    aim: { x: 900, y: 392 },
    keys: {},
    sprint: false,
    goalBanner: null,
    goalTimer: 0,
    kickoffTeam: 'ember',
    scorer: null,
    winner: null,
    message: 'Click or press Enter to kick off.',
    time: 0,
    crowd,
    confetti: [],
    shots: { ember: 0, frost: 0 },
    shootCooldown: 0,
    passCooldown: 0,
    tackleCooldown: 0,
    saveCooldown: 0,
    possessionShield: 0,
    passTarget: null,
    passTargetUntil: 0,
    startedAt: 0,
  };
  for (const teamId of ['ember', 'frost']) {
    FORMATION.forEach((spot, i) => {
      const flip = TEAMS[teamId].attacksRight ? spot.x : 1 - spot.x;
      world.players.push({
        team: teamId,
        index: i,
        role: spot.role,
        name: SQUADS[teamId][i],
        x: PITCH.x + flip * PITCH.w,
        y: PITCH.y + spot.y * PITCH.h,
        homeX: PITCH.x + flip * PITCH.w,
        homeY: PITCH.y + spot.y * PITCH.h,
        vx: 0,
        vy: 0,
        stamina: 100,
        face: TEAMS[teamId].attacksRight ? 0 : Math.PI,
      });
    });
  }
  world.controlled = world.players[4]; // Ash, the Ember striker.
  return world;
}

export function startMatch(world) {
  world.scene = SCENES.play;
  world.startedAt = performance.now();
  world.message = 'Kick off! Chase the ball — click to shoot, Space to pass.';
  playWhistle(1);
  kickOff(world, 'ember');
}

export function kickOff(world, teamId) {
  world.kickoffTeam = teamId;
  for (const player of world.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = 100;
  }
  const taker = world.players.find((p) => p.team === teamId && p.role === 'MF');
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.owner = taker;
  world.ball.lastTouch = taker;
  world.possessionShield = 0.8;
  world.goalBanner = null;
  world.goalTimer = 0;
  world.scorer = null;
  pickControlled(world);
}

function pickControlled(world) {
  const emberOutfield = world.players.filter((p) => p.team === 'ember' && p.role !== 'GK');
  if (world.ball.owner && world.ball.owner.team === 'ember' && world.ball.owner.role !== 'GK') {
    world.controlled = world.ball.owner;
    return;
  }
  let best = emberOutfield[0];
  let bestDist = Infinity;
  for (const player of emberOutfield) {
    const d = distance(player.x, player.y, world.ball.x, world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  world.controlled = best;
}

function moveToward(player, tx, ty, speed, dt) {
  const d = distance(player.x, player.y, tx, ty);
  if (d < 4) return;
  const step = Math.min(d, speed * dt);
  player.x += ((tx - player.x) / d) * step;
  player.y += ((ty - player.y) / d) * step;
  player.face = Math.atan2(ty - player.y, tx - player.x);
}

function attackDirection(teamId) {
  return TEAMS[teamId].attacksRight ? 1 : -1;
}

function updateAI(world, dt) {
  const ball = world.ball;
  const dir = (teamId) => attackDirection(teamId);
  for (const player of world.players) {
    if (player === world.controlled) continue;
    const team = player.team;
    const hasBall = ball.owner && ball.owner.team === team;
    const foeHasBall = ball.owner && ball.owner.team !== team;
    const speed = player.role === 'GK' ? TUNING.keeperSpeed : TUNING.aiSpeed;

    if (player.role === 'GK') {
      const gx = ownGoalX(team) + (TEAMS[team].attacksRight ? 26 : -26);
      const gy = clamp(ball.y, PITCH.y + PITCH.h / 2 - 70, PITCH.y + PITCH.h / 2 + 70);
      const ballClose = distance(player.x, player.y, ball.x, ball.y) < 220 && !ball.owner;
      if (ballClose && Math.hypot(ball.vx, ball.vy) > 100) {
        // A loose ball is flying at the goal: cut across its path.
        const px = clamp(ball.x + ball.vx * 0.3, Math.min(gx, PITCH.x + 120), Math.max(gx, PITCH.x + PITCH.w - 120));
        const py = clamp(ball.y + ball.vy * 0.3, PITCH.y + PITCH.h / 2 - 90, PITCH.y + PITCH.h / 2 + 90);
        moveToward(player, px, py, speed, dt);
      } else {
        moveToward(player, ballClose ? ball.x : gx, ballClose ? ball.y : gy, speed, dt);
      }
      continue;
    }

    if (!ball.owner) {
      // Loose ball: the nearest outfield player of each side chases it.
      const mates = world.players.filter((p) => p.team === team && p.role !== 'GK');
      const nearest = mates.reduce((a, b) => (distance(a.x, a.y, ball.x, ball.y) < distance(b.x, b.y, ball.x, ball.y) ? a : b));
      if (player === nearest) moveToward(player, ball.x, ball.y, speed, dt);
      else moveToward(player, player.homeX + dir(team) * 40, player.homeY, speed * 0.7, dt);
      continue;
    }

    if (hasBall) {
      if (player === ball.owner) {
        // Dribble upfield, shoot when in range and clear of a defender.
        const gx = goalX(team);
        const gy = PITCH.y + PITCH.h / 2;
        const dGoal = distance(player.x, player.y, gx, gy);
        const nearestFoe = Math.min(
          ...world.players.filter((p) => p.team !== team).map((p) => distance(p.x, p.y, player.x, player.y)),
        );
        if (dGoal < TUNING.aiShootRange && nearestFoe > 85 && world.shootCooldown <= 0) {
          aiShoot(world, player);
        } else if (nearestFoe < 55 && world.passCooldown <= 0) {
          aiPass(world, player);
        } else {
          moveToward(player, gx, gy + (player.y < gy ? -30 : 30), speed, dt);
        }
      } else {
        // Support: push up into space ahead of the ball.
        const ahead = clamp(ball.x + dir(team) * 130, PITCH.x + 40, PITCH.x + PITCH.w - 40);
        moveToward(player, ahead, player.homeY, speed * 0.75, dt);
      }
      continue;
    }

    if (foeHasBall) {
      // Press: the two nearest outfield players cut off the carrier,
      // aiming ahead of his run toward goal instead of chasing his heels.
      const mates = world.players.filter((p) => p.team === team && p.role !== 'GK');
      const sorted = [...mates].sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y));
      if (sorted[0] === player || sorted[1] === player) {
        const gx = goalX(team === 'ember' ? 'frost' : 'ember');
        const gy = PITCH.y + PITCH.h / 2;
        const dx = gx - ball.owner.x;
        const dy = gy - ball.owner.y;
        const len = Math.hypot(dx, dy) || 1;
        const dCarrier = distance(player.x, player.y, ball.owner.x, ball.owner.y);
        // Cut off the run from ahead while far; close right in to tackle
        // once near, or the pressers park short of tackle range forever.
        if (dCarrier < 80) {
          moveToward(player, ball.owner.x, ball.owner.y, TUNING.pressSpeed, dt);
        } else {
          moveToward(player, ball.owner.x + (dx / len) * 40, ball.owner.y + (dy / len) * 40, TUNING.pressSpeed, dt);
        }
      } else {
        moveToward(player, player.homeX - dir(team) * 30, player.homeY, speed * 0.7, dt);
      }
    }
  }
}

function aiShoot(world, player) {
  const gx = goalX(player.team);
  // Aim at the mouth with a spread wider than the posts: some shots miss.
  const gy = PITCH.y + PITCH.h / 2 + (world.random() - 0.5) * 250;
  shootBall(world, player, Math.atan2(gy - player.y, gx - player.x), TUNING.shootSpeed);
}

function aiPass(world, player) {
  const mates = world.players.filter((p) => p.team === player.team && p !== player && p.role !== 'GK');
  if (mates.length === 0) return;
  const best = mates.reduce((a, b) => (distance(a.x, a.y, world.ball.x, world.ball.y) < distance(b.x, b.y, world.ball.x, world.ball.y) ? a : b));
  const angle = Math.atan2(best.y - player.y, best.x - player.x);
  passBall(world, player, angle);
}

export function shootBall(world, player, angle, power) {
  if (world.ball.owner !== player) return;
  world.ball.owner = null;
  world.ball.vx = Math.cos(angle) * power;
  world.ball.vy = Math.sin(angle) * power;
  world.ball.vz = 160 + world.random() * 120;
  world.ball.lastTouch = player;
  world.shots[player.team] += 1;
  world.shootCooldown = TUNING.shootCooldown;
  playKick();
}

export function passBall(world, player, angle) {
  if (world.ball.owner !== player) return;
  const mates = world.players.filter((p) => p.team === player.team && p !== player);
  if (mates.length === 0) return;
  // Best mate: closest to the aim line at a sensible passing distance
  // (about 180px ahead); a mate behind still counts, just further away.
  let best = null;
  let bestScore = Infinity;
  for (const mate of mates) {
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const across = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle));
    const score = across * 1.5 + Math.abs(along - 180) * 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  world.ball.owner = null;
  const d = distance(player.x, player.y, best.x, best.y);
  const speed = Math.min(TUNING.passSpeed + d * 0.6, 700);
  const a = Math.atan2(best.y - player.y, best.x - player.x);
  world.ball.vx = Math.cos(a) * speed;
  world.ball.vy = Math.sin(a) * speed;
  world.ball.vz = 0;
  world.ball.lastTouch = player;
  world.passTarget = best;
  world.passTargetUntil = world.time + 1.6;
  world.passCooldown = TUNING.passCooldown;
  playPass();
}

export function playerShoot(world) {
  const player = world.controlled;
  if (!player || world.ball.owner !== player || world.shootCooldown > 0) return;
  const angle = Math.atan2(world.aim.y - player.y, world.aim.x - player.x);
  shootBall(world, player, angle, TUNING.shootSpeed);
}

export function playerPass(world) {
  const player = world.controlled;
  if (!player || world.ball.owner !== player || world.passCooldown > 0) return;
  const angle = Math.atan2(world.aim.y - player.y, world.aim.x - player.x);
  passBall(world, player, angle);
}

function tryTackle(world) {
  const ball = world.ball;
  if (!ball.owner || world.tackleCooldown > 0 || world.possessionShield > 0) return;
  const carrier = ball.owner;
  const foes = world.players.filter((p) => p.team !== carrier.team);
  for (const foe of foes) {
    if (distance(foe.x, foe.y, carrier.x, carrier.y) < TUNING.tackleRadius) {
      ball.owner = foe;
      ball.lastTouch = foe;
      world.tackleCooldown = 0.8;
      world.message = `${foe.name} wins it back!`;
      pickControlled(world);
      return;
    }
  }
}

function tryPossession(world) {
  const ball = world.ball;
  if (ball.owner || ball.z > 10) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  // The intended receiver traps a pass even while it is still travelling;
  // anyone else only picks up a ball that has slowed down.
  if (world.passTarget && world.time < world.passTargetUntil && speed <= 750) {
    const target = world.passTarget;
    if (distance(target.x, target.y, ball.x, ball.y) < 32) {
      ball.owner = target;
      ball.vx = 0;
      ball.vy = 0;
      ball.lastTouch = target;
      world.passTarget = null;
      world.possessionShield = 0.5;
      if (target.team === 'ember') pickControlled(world);
      return;
    }
  }
  if (speed > 420) return;
  let best = null;
  let bestDist = TUNING.possessionRadius;
  for (const player of world.players) {
    const d = distance(player.x, player.y, ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  if (best) {
    ball.owner = best;
    ball.vx = 0;
    ball.vy = 0;
    ball.lastTouch = best;
    world.passTarget = null;
    world.possessionShield = 0.5;
    if (best.team === 'ember') pickControlled(world);
  }
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    // Dribble: the ball eases to a spot just ahead of its owner's feet.
    // It eases rather than snapping, and it never leaves the pitch while
    // owned — a carrier cannot walk the ball over the goal line; only a
    // loose ball crossing the line is a goal.
    const o = ball.owner;
    const tx = o.x + Math.cos(o.face) * TUNING.dribbleOffset;
    const ty = o.y + Math.sin(o.face) * TUNING.dribbleOffset;
    const dx = tx - ball.x;
    const dy = ty - ball.y;
    const d = Math.hypot(dx, dy);
    const step = Math.min(d, 600 * dt);
    if (d > 0.01) {
      ball.x += (dx / d) * step;
      ball.y += (dy / d) * step;
    }
    ball.x = clamp(ball.x, PITCH.x + TUNING.ballRadius, PITCH.x + PITCH.w - TUNING.ballRadius);
    ball.y = clamp(ball.y, PITCH.y + TUNING.ballRadius, PITCH.y + PITCH.h - TUNING.ballRadius);
    ball.z = 0;
    ball.vz = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 900 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -120) ball.vz = -ball.vz * 0.4;
    else ball.vz = 0;
  }
  ball.vx *= TUNING.ballFriction;
  ball.vy *= TUNING.ballFriction;
  if (Math.hypot(ball.vx, ball.vy) < TUNING.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < PITCH.goalMouth / 2;
  // A keeper smothers a loose ball that comes within reach: parry it out
  // toward midfield, with a little sideways luck either way.
  if (!ball.owner && ball.z < 30 && world.saveCooldown <= 0) {
    for (const player of world.players) {
      if (player.role !== 'GK') continue;
      if (distance(player.x, player.y, ball.x, ball.y) < TUNING.gkSaveRadius) {
        const outward = player.team === 'ember' ? 0 : Math.PI;
        const a = outward + (world.random() - 0.5) * 1.1;
        ball.vx = Math.cos(a) * 430;
        ball.vy = Math.sin(a) * 430;
        ball.vz = 90;
        ball.lastTouch = player;
        world.saveCooldown = 0.6;
        world.message = `${player.name} makes the save!`;
        break;
      }
    }
  }
  if (ball.y - TUNING.ballRadius < PITCH.y) {
    ball.y = PITCH.y + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y + TUNING.ballRadius > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  if (ball.x - TUNING.ballRadius < PITCH.x) {
    if (inMouth && ball.z < 40) {
      scoreGoal(world, 'frost');
      return;
    }
    ball.x = PITCH.x + TUNING.ballRadius;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x + TUNING.ballRadius > PITCH.x + PITCH.w) {
    if (inMouth && ball.z < 40) {
      scoreGoal(world, 'ember');
      return;
    }
    ball.x = PITCH.x + PITCH.w - TUNING.ballRadius;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
}

export function scoreGoal(world, teamId) {
  world.score[teamId] += 1;
  const scorer = world.ball.lastTouch;
  world.scorer = scorer ? scorer.name : TEAMS[teamId].name;
  world.scene = SCENES.goal;
  world.goalBanner = teamId;
  world.goalTimer = GOAL_CELEBRATION_SECONDS;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.message = `GOAL! ${world.scorer} scores for ${TEAMS[teamId].name}!`;
  spawnConfetti(world, teamId);
  playGoalHorn();
  playCrowd();
  playWhistle(1);
}

function spawnConfetti(world, teamId) {
  const color = TEAMS[teamId].color;
  for (let i = 0; i < 130; i += 1) {
    world.confetti.push({
      x: 200 + world.random() * 880,
      y: 100 + world.random() * 200,
      vx: (world.random() - 0.5) * 90,
      vy: 40 + world.random() * 120,
      color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? color : '#fbbf24',
      size: 4 + world.random() * 6,
      rot: world.random() * Math.PI,
    });
  }
}

function updateConfetti(world, dt) {
  for (const piece of world.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.rot += dt * 3;
  }
  world.confetti = world.confetti.filter((p) => p.y < 720);
}

export function endMatch(world) {
  world.clock = 0;
  world.scene = SCENES.fulltime;
  world.winner =
    world.score.ember > world.score.frost
      ? 'ember'
      : world.score.frost > world.score.ember
        ? 'frost'
        : 'draw';
  world.message =
    world.winner === 'draw'
      ? 'Honours even at the Emberdome.'
      : `${TEAMS[world.winner].name} take the match!`;
  playWhistle(3);
  playCrowd();
}

export function restart(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.scene = SCENES.title;
}

function updateControlled(world, dt) {
  const player = world.controlled;
  if (!player) return;
  let dx = 0;
  let dy = 0;
  const k = world.keys;
  if (k.up) dy -= 1;
  if (k.down) dy += 1;
  if (k.left) dx -= 1;
  if (k.right) dx += 1;
  if (dx === 0 && dy === 0) {
    player.stamina = Math.min(100, player.stamina + TUNING.staminaRegen * dt * 10);
    return;
  }
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  const sprinting = world.sprint && player.stamina > 5;
  const staminaFactor = 0.72 + (player.stamina / 100) * 0.38;
  const speed = TUNING.playerSpeed * staminaFactor * (sprinting ? 1.35 : 1);
  player.x = clamp(player.x + dx * speed * dt, PITCH.x + 12, PITCH.x + PITCH.w - 12);
  player.y = clamp(player.y + dy * speed * dt, PITCH.y + 12, PITCH.y + PITCH.h - 12);
  player.face = Math.atan2(dy, dx);
  player.stamina = Math.max(0, player.stamina - (sprinting ? TUNING.staminaDrain * 6 : TUNING.staminaDrain) * dt * 10);
  // The keeper never leaves his box by auto-switch; the controlled player
  // is always an outfield Ember player.
}

export function update(world, dt) {
  world.time += dt;
  updateConfetti(world, dt);
  if (world.scene === SCENES.goal) {
    world.goalTimer -= dt;
    // The ball rests in the net while the crowd celebrates; no more
    // physics or goal checks until the restart kick-off.
    if (world.goalTimer <= 0) {
      world.scene = SCENES.play;
      kickOff(world, world.goalBanner === 'ember' ? 'frost' : 'ember');
      world.message = 'Back underway after the goal.';
    }
    return;
  }
  if (world.scene !== SCENES.play || world.paused) return;
  world.clock -= dt;
  if (world.clock <= 0) {
    endMatch(world);
    return;
  }
  world.shootCooldown = Math.max(0, world.shootCooldown - dt);
  world.passCooldown = Math.max(0, world.passCooldown - dt);
  world.tackleCooldown = Math.max(0, world.tackleCooldown - dt);
  world.saveCooldown = Math.max(0, world.saveCooldown - dt);
  world.possessionShield = Math.max(0, world.possessionShield - dt);

  updateControlled(world, dt);
  updateAI(world, dt);
  // The Frost AI sometimes threads a pass instead of dribbling forever.
  const frostCarrier = world.ball.owner && world.ball.owner.team === 'frost' ? world.ball.owner : null;
  if (frostCarrier && world.random() < TUNING.aiPassChance) aiPass(world, frostCarrier);
  tryTackle(world);
  updateBall(world, dt);
  tryPossession(world);
  if (!world.ball.owner) pickControlled(world);
}
