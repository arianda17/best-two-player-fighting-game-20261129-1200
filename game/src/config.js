// config.js — tuning constants for Rook vs Bramble (60 fps logic).
var FB = window.FB || (window.FB = {});
FB.CONFIG = {
  WIDTH: 800,
  HEIGHT: 480,
  GROUND: 400,
  GRAVITY: 0.9,
  AIR_FRICTION: 0.96,
  GROUND_FRICTION: 0.82,
  WALK: 3.4,
  DASH_SPEED: 13,
  DASH_FRAMES: 10,
  DASH_COOLDOWN: 40,
  JUMP_FORCE: -12.5,
  JUMP_HOLD_FRAMES: 6,
  FALL_LIMIT: 16,
  INPUT_BUFFER_FRAMES: 6,
  HITSTOP_LIGHT: 6,
  HITSTOP_HEAVY: 10,
  ROUND_TIME: 90 * 60,
  ROUND_END_FRAMES: 60,
  MATCH_END_FRAMES: 120,
  MAX_HEALTH: 100,
  MOVES: {
    light:   { startup: 4, active: 3, recovery: 8, reach: 42, damage: 8, chip: 0, kb: 3, hitstop: 6, height: 'mid' },
    heavy:   { startup: 10, active: 4, recovery: 18, reach: 66, damage: 16, chip: 3, kb: 9, hitstop: 10, height: 'mid' },
    sweep:   { startup: 6, active: 4, recovery: 12, reach: 52, damage: 10, chip: 0, kb: 2, hitstop: 6, height: 'low' },
    jump:    { startup: 5, active: 4, recovery: 10, reach: 38, damage: 12, chip: 0, kb: 4, hitstop: 7, height: 'mid' },
  },
};
window.FB = FB;