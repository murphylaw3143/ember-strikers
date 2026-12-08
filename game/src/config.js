// Ember Strikers — configuration: canvas, pitch, teams, match rules.
// Original top-down 5v5 arcade soccer: Ember Strikers (orange, you) host
// the Frost Wolves (blue) for a two-minute match on a striped pitch.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits below the scoreboard bar; goals open at both ends.
export const PITCH = {
  x: 48,
  y: 104,
  w: 1184,
  h: 576,
  goalDepth: 26,
  goalMouth: 168,
  line: '#f5f7f0',
};

export const MATCH_SECONDS = 120;
export const GOAL_CELEBRATION_SECONDS = 3;

export const PALETTE = {
  grassA: '#3d9b4f',
  grassB: '#359045',
  grassEdge: '#2c7a3a',
  line: '#f5f7f0',
  ember: '#f97316',
  emberDark: '#c2410c',
  emberTrim: '#fde68a',
  frost: '#3b82f6',
  frostDark: '#1d4ed8',
  frostTrim: '#dbeafe',
  ball: '#ffffff',
  ballShadow: 'rgba(0, 0, 0, 0.25)',
  ink: '#101820',
  cream: '#f8fafc',
  gold: '#fbbf24',
  banner: 'rgba(10, 18, 12, 0.82)',
  dim: 'rgba(6, 12, 8, 0.72)',
  hud: '#0f2a18',
  hudLine: '#fbbf24',
};

export const SCENES = {
  title: 'title',
  play: 'play',
  goal: 'goal',
  fulltime: 'fulltime',
};

export const TEAMS = {
  ember: {
    id: 'ember',
    name: 'Ember Strikers',
    short: 'EMB',
    color: PALETTE.ember,
    dark: PALETTE.emberDark,
    trim: PALETTE.emberTrim,
    attacksRight: true,
  },
  frost: {
    id: 'frost',
    name: 'Frost Wolves',
    short: 'FRO',
    color: PALETTE.frost,
    dark: PALETTE.frostDark,
    trim: PALETTE.frostTrim,
    attacksRight: false,
  },
};

// Home-grown squad names; nobody here plays for a real club.
// Index 0 is the keeper, 4 the striker: Ash leads the Ember line.
export const SQUADS = {
  ember: ['Rowan', 'Bram', 'Cinder', 'Flint', 'Ash'],
  frost: ['Ivo', 'Sleet', 'Nils', 'Piotr', 'Marek'],
};

// Formation spots as fractions of the pitch (x across, y down), from each
// team's own left-to-right view: keeper, two defenders, midfielder, striker.
export const FORMATION = [
  { x: 0.06, y: 0.5, role: 'GK' },
  { x: 0.26, y: 0.28, role: 'DF' },
  { x: 0.26, y: 0.72, role: 'DF' },
  { x: 0.48, y: 0.5, role: 'MF' },
  { x: 0.68, y: 0.5, role: 'FW' },
];

export const TUNING = {
  playerRadius: 15,
  ballRadius: 8,
  playerSpeed: 250,
  keeperSpeed: 260,
  aiSpeed: 218,
  pressSpeed: 222,
  ballFriction: 0.985,
  ballStopSpeed: 12,
  dribbleOffset: 24,
  passSpeed: 520,
  shootSpeed: 780,
  shootCooldown: 0.45,
  passCooldown: 0.35,
  tackleRadius: 26,
  possessionRadius: 24,
  gkSaveRadius: 56,
  aiShootRange: 220,
  aiPassChance: 0.004,
  staminaDrain: 0.9,
  staminaRegen: 2.2,
};

export const KEYS = {
  up: ['ArrowUp', 'w', 'W'],
  down: ['ArrowDown', 's', 'S'],
  left: ['ArrowLeft', 'a', 'A'],
  right: ['ArrowRight', 'd', 'D'],
};
