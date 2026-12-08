// Keyboard and mouse input: WASD/arrows run, Shift sprints, the mouse aims,
// click shoots, Space/X passes, P pauses, R restarts, Enter starts.

import { KEYS, SCENES, VIEW } from './config.js';
import { endMatch, playerPass, playerShoot, restart, startMatch } from './world.js';
import { ensureAudio } from './audio.js';

export function toRoom(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

export function attachInput(canvas, world, onRestart) {
  canvas.addEventListener('mousemove', (event) => {
    const pos = toRoom(canvas, event.clientX, event.clientY);
    world.aim.x = pos.x;
    world.aim.y = pos.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    ensureAudio();
    const pos = toRoom(canvas, event.clientX, event.clientY);
    world.aim.x = pos.x;
    world.aim.y = pos.y;
    if (world.scene === SCENES.title) {
      startMatch(world);
      return;
    }
    if (world.scene === SCENES.fulltime) {
      onRestart();
      return;
    }
    if (world.scene === SCENES.play && !world.paused) playerShoot(world);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (KEYS.up.includes(key)) world.keys.up = true;
    if (KEYS.down.includes(key)) world.keys.down = true;
    if (KEYS.left.includes(key)) world.keys.left = true;
    if (KEYS.right.includes(key)) world.keys.right = true;
    if (key === 'Shift') world.sprint = true;
    if (key === ' ' || key === 'x' || key === 'X') {
      if (world.scene === SCENES.play && !world.paused) {
        event.preventDefault();
        playerPass(world);
      }
    }
    if (key === 'Enter') {
      if (world.scene === SCENES.title) startMatch(world);
      else if (world.scene === SCENES.fulltime) onRestart();
    }
    if (key === 'p' || key === 'P') {
      if (world.scene === SCENES.play) world.paused = !world.paused;
    }
    if (key === 'r' || key === 'R') {
      if (world.scene === SCENES.fulltime || world.paused) onRestart();
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key;
    if (KEYS.up.includes(key)) world.keys.up = false;
    if (KEYS.down.includes(key)) world.keys.down = false;
    if (KEYS.left.includes(key)) world.keys.left = false;
    if (KEYS.right.includes(key)) world.keys.right = false;
    if (key === 'Shift') world.sprint = false;
  });
}

// Test helper: end the match at once (used by the headless play test).
export function forceFullTime(world) {
  endMatch(world);
}
