// Ember Strikers — all drawing: striped pitch, goals, players, ball, HUD,
// title, goal celebration and full-time screens. Canvas 2D only, no assets.

import { PALETTE, PITCH, SCENES, TEAMS, TUNING, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, world) {
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 64, VIEW.width, 8);
  for (const fan of world.crowd) {
    const bounce = world.scene === SCENES.goal && Math.sin(world.time * 9 + fan.x) > 0 ? -3 : 0;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + 30 + bounce, fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the crowd and the pitch.
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 84, VIEW.width, 16);
  ctx.fillStyle = '#0f2a18';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBER STRIKERS  •  MAKE.FUN CUP  •  EMBERDOME', VIEW.width / 2, 92);
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = PALETTE.grassEdge;
  ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes, h);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - 150;
    ctx.strokeRect(bx, y + h / 2 - 130, 150, 260);
    const sx = side === 0 ? x : x + w - 62;
    ctx.strokeRect(sx, y + h / 2 - 74, 62, 148);
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 108 : x + w - 108, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  const mouth = PITCH.goalMouth;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net box behind the line.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(gx + (dir < 0 ? -PITCH.goalDepth : 0), cy - mouth / 2, PITCH.goalDepth, mouth);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const ny = cy - mouth / 2 + (mouth / 4) * i;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * PITCH.goalDepth, ny);
      ctx.stroke();
    }
    for (let i = 0; i <= 2; i += 1) {
      const nx = gx + dir * (PITCH.goalDepth / 2) * i;
      ctx.beginPath();
      ctx.moveTo(nx, cy - mouth / 2);
      ctx.lineTo(nx, cy + mouth / 2);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 4, cy - mouth / 2 - 5, 8, 10);
    ctx.fillRect(gx - 4, cy + mouth / 2 - 5, 8, 10);
  }
}

function drawPlayer(ctx, world, player) {
  const team = TEAMS[player.team];
  const isControlled = world.controlled === player && world.scene === SCENES.play;
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, TUNING.playerRadius + 8, 0, Math.PI * 2);
    ctx.stroke();
    // Direction arrow above the controlled player.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - TUNING.playerRadius - 22);
    ctx.lineTo(player.x - 7, player.y - TUNING.playerRadius - 10);
    ctx.lineTo(player.x + 7, player.y - TUNING.playerRadius - 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), player.x, player.y + 0.5);
  // Name tag under the player.
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(player.name, player.x, player.y + TUNING.playerRadius + 12);
  // Stamina bar under the controlled player.
  if (isControlled) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(player.x - bw / 2, player.y + TUNING.playerRadius + 20, bw, 5);
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#fbbf24';
    ctx.fillRect(player.x - bw / 2, player.y + TUNING.playerRadius + 20, bw * (player.stamina / 100), 5);
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  const lift = ball.z;
  ctx.fillStyle = PALETTE.ballShadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9 - Math.min(5, lift / 30), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3.5, by + 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawAim(ctx, world) {
  if (world.scene !== SCENES.play || !world.ball.owner || world.ball.owner !== world.controlled) return;
  const p = world.controlled;
  const dx = world.aim.x - p.x;
  const dy = world.aim.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const ax = p.x + (dx / len) * 46;
  const ay = p.y + (dy / len) * 46;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax - 13, ay);
  ctx.lineTo(ax - 5, ay);
  ctx.moveTo(ax + 5, ay);
  ctx.lineTo(ax + 13, ay);
  ctx.moveTo(ax, ay - 13);
  ctx.lineTo(ax, ay - 5);
  ctx.moveTo(ax, ay + 5);
  ctx.lineTo(ax, ay + 13);
  ctx.stroke();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawHUD(ctx, world) {
  // Scoreboard pill, centred.
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(8, 20, 12, 0.92)';
  roundRect(ctx, cx - 250, 10, 500, 52, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.ember.color;
  ctx.fillText('EMB', cx - 190, 37);
  ctx.fillStyle = TEAMS.frost.color;
  ctx.fillText('FRO', cx + 190, 37);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${world.score.ember}  –  ${world.score.frost}`, cx - 55, 37);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = world.clock <= 10 && world.scene === SCENES.play ? '#f87171' : '#fbbf24';
  ctx.fillText(formatClock(world.clock), cx + 55, 37);
  // Shots tally, small, at the right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Shots  EMB ${world.shots.ember} · FRO ${world.shots.frost}`, VIEW.width - 24, 37);
  ctx.textAlign = 'left';
  ctx.fillText('Ember Strikers vs Frost Wolves', 24, 37);
  // Hint line below the pitch, clear of the advertising boards.
  if (world.scene === SCENES.play) {
    ctx.textAlign = 'center';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(world.message, cx, 701);
  }
}

function drawConfetti(ctx, world) {
  for (const piece of world.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}

function drawCenterPanel(ctx, title, lines, accent) {
  ctx.fillStyle = PALETTE.banner;
  roundRect(ctx, 290, 190, 700, 340, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, 640, 265);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, 640, 340 + i * 34);
  });
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  if (world.scene !== SCENES.title) {
    for (const player of world.players) drawPlayer(ctx, world, player);
    drawBall(ctx, world);
    drawAim(ctx, world);
  }
  drawConfetti(ctx, world);

  if (world.scene === SCENES.title) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('MAKE.FUN CUP  •  EMBERDOME', 640, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('EMBER STRIKERS', 640, 215);
    ctx.fillStyle = '#fdba74';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('Ember Strikers  vs  Frost Wolves', 640, 275);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('Top-down 5-a-side soccer. Two minutes on the clock, most goals wins.', 640, 335);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — run     Shift — sprint     Mouse — aim', 640, 385);
    ctx.fillText('Click — shoot     Space / X — pass     P — pause     R — restart', 640, 415);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px system-ui, sans-serif';
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('Click or press Enter to kick off', 640, 480);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('An original game — no real clubs, no real players.', 640, 640);
  }

  if (world.scene === SCENES.goal) {
    const team = TEAMS[world.goalBanner];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = team.color;
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.fillText('GOAL!', 640, 280);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(`${world.scorer} scores for ${team.name}`, 640, 355);
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(`${TEAMS.ember.short} ${world.score.ember}  –  ${world.score.frost} ${TEAMS.frost.short}`, 640, 415);
  }

  if (world.scene === SCENES.fulltime) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const title = world.winner === 'draw' ? 'DRAW' : 'FULL TIME';
    const lines = [
      `Ember Strikers ${world.score.ember}  –  ${world.score.frost} Frost Wolves`,
      world.message,
      `Shots: Ember ${world.shots.ember} · Frost ${world.shots.frost}`,
      'Press R or click to play again',
    ];
    drawCenterPanel(ctx, title, lines, world.winner === 'frost' ? TEAMS.frost.color : PALETTE.gold);
  }

  if (world.paused && world.scene === SCENES.play) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawCenterPanel(ctx, 'PAUSED', ['Press P to resume', 'R restarts the match'], PALETTE.gold);
  }

  drawHUD(ctx, world);
}
