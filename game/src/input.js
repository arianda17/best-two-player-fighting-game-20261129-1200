// input.js — keyboard state + ~6 frame input buffer.
var FB = window.FB || (window.FB = {});

const KEY_MAP = {
  // P1
  KeyA: 'p1_left', KeyD: 'p1_right', KeyW: 'p1_up', KeyS: 'p1_down',
  KeyF: 'p1_light', KeyG: 'p1_heavy',
  // P2
  ArrowLeft: 'p2_left', ArrowRight: 'p2_right', ArrowUp: 'p2_up', ArrowDown: 'p2_down',
  KeyK: 'p2_light', KeyL: 'p2_heavy',
};

const ACTIONS = [
  'p1_left', 'p1_right', 'p1_up', 'p1_down', 'p1_light', 'p1_heavy',
  'p2_left', 'p2_right', 'p2_up', 'p2_down', 'p2_light', 'p2_heavy',
];

FB.Input = class Input {
  constructor() {
    this.pressed = new Map();
    this.buffer = [];
    this.maxBuffer = FB.CONFIG.INPUT_BUFFER_FRAMES;
    this.frame = 0;

    window.addEventListener('keydown', e => this.onKey(e.code, true));
    window.addEventListener('keyup', e => this.onKey(e.code, false));
  }

  onKey(code, down) {
    const action = KEY_MAP[code];
    if (!action) return;
    if (down) {
      this.pressed.set(action, true);
      this.buffer.push({ action, frame: this.frame });
      if (this.buffer.length > this.maxBuffer) this.buffer.shift();
    } else {
      this.pressed.delete(action);
    }
  }

  isPressed(action) {
    return this.pressed.get(action) === true;
  }

  consumeBuffered(action, sinceFrame) {
    for (let i = this.buffer.length - 1; i >= 0; i--) {
      if (this.buffer[i].action === action && this.buffer[i].frame >= sinceFrame) {
        this.buffer.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  tick() {
    this.frame++;
  }
};

FB.input = new FB.Input();
window.FB = FB;