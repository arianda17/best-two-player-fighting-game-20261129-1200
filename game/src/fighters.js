// fighters.js — fighter definitions, state machine, hitboxes, hurtboxes.
var FB = window.FB || (window.FB = {});

function makeHitbox(facing, x, y, w, h) {
  return { x: facing > 0 ? x : -x - w, y, w, h };
}

function makeHurtbox(facing, x, y, w, h) {
  return { x: facing > 0 ? x : -x - w, y, w, h };
}

const ROOK = {
  name: 'Rook',
  color: '#b8861a',
  color2: '#6b5b12',
  accent: '#d4a52a',
  width: 44,
  height: 78,
  walkAnim: [0, 1, 0, 2], // frame indices for idle/walk
  hitboxOffsets: {
    light:  [{ frame: 0, x: 38, y: -18, w: 24, h: 14 }],
    heavy:  [{ frame: 0, x: 40, y: -22, w: 40, h: 18 }],
    sweep:  [{ frame: 0, x: 36, y: 8, w: 30, h: 10 }],
    jump:   [{ frame: 0, x: 34, y: -12, w: 22, h: 14 }],
  },
  hurtboxes: {
    idle:   { x: 6, y: -70, w: 32, h: 70 },
    walk:   { x: 6, y: -70, w: 32, h: 70 },
    jump:   { x: 8, y: -68, w: 28, h: 64 },
    crouch: { x: 8, y: -40, w: 28, h: 40 },
    hit:    { x: 6, y: -70, w: 32, h: 70 },
    down:   { x: 6, y: -20, w: 32, h: 20 },
  },
  stats: { health: FB.CONFIG.MAX_HEALTH, weight: 1.0 },
};

const BRAMBLE = {
  name: 'Bramble',
  color: '#1ab886',
  color2: '#126b5b',
  accent: '#2ad4a5',
  width: 36,
  height: 74,
  walkAnim: [0, 1, 0, 2],
  hitboxOffsets: {
    light:  [{ frame: 0, x: 32, y: -16, w: 20, h: 12 }],
    heavy:  [{ frame: 0, x: 34, y: -20, w: 38, h: 16 }],
    sweep:  [{ frame: 0, x: 30, y: 6, w: 28, h: 10 }],
    jump:   [{ frame: 0, x: 30, y: -10, w: 20, h: 14 }],
  },
  hurtboxes: {
    idle:   { x: 4, y: -68, w: 28, h: 68 },
    walk:   { x: 4, y: -68, w: 28, h: 68 },
    jump:   { x: 6, y: -66, w: 24, h: 62 },
    crouch: { x: 6, y: -38, w: 24, h: 38 },
    hit:    { x: 4, y: -68, w: 28, h: 68 },
    down:   { x: 4, y: -18, w: 28, h: 18 },
  },
  stats: { health: FB.CONFIG.MAX_HEALTH, weight: 0.85 },
};

FB.Fighter = class Fighter {
  constructor(def, player, x, facing) {
    this.def = def;
    this.player = player; // 1 or 2
    this.x = x;
    this.y = FB.CONFIG.GROUND;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 or -1
    this.state = 'idle';
    this.move = null;
    this.moveFrame = 0;
    this.moveTimer = 0;
    this.health = def.stats.health;
    this.maxHealth = def.stats.health;
    this.grounded = true;
    this.jumpHeld = 0;
    this.dashCooldown = 0;
    this.hitstun = 0;
    this.blockstun = 0;
    this.hitstop = 0;
    this.knockback = 0;
    this.phase = 'none';
    this.wonRound = false;
    this.roundsWon = 0;
    this.flash = 0; // hit flash timer
    this.hasHit = false;
  }

  getInput() {
    const p = this.player === 1 ? 'p1_' : 'p2_';
    return {
      left: FB.input.isPressed(p + 'left'),
      right: FB.input.isPressed(p + 'right'),
      up: FB.input.isPressed(p + 'up'),
      down: FB.input.isPressed(p + 'down'),
      light: FB.input.isPressed(p + 'light'),
      heavy: FB.input.isPressed(p + 'heavy'),
    };
  }

  update() {
    if (this.hitstop > 0) { this.hitstop--; return; }

    if (this.flash > 0) this.flash--;

    // dash cooldown
    if (this.dashCooldown > 0) this.dashCooldown--;

    // face opponent at start of frame (before input)
    const opp = this.player === 1 ? FB.fighter2 : FB.fighter1;
    if (opp) this.facing = opp.x > this.x ? 1 : -1;

    // hitstun / blockstun
    if (this.hitstun > 0) {
      this.hitstun--;
      if (this.hitstun === 0) this.state = this.grounded ? 'idle' : 'jump';
      this.vx *= 0.92;
      return;
    }
    if (this.blockstun > 0) {
      this.blockstun--;
      if (this.blockstun === 0 && this.state === 'block') this.state = 'idle';
      return;
    }

    // knockback
    if (this.knockback !== 0) {
      this.x += this.knockback;
      this.knockback *= 0.85;
      if (Math.abs(this.knockback) < 0.1) this.knockback = 0;
    }

    const input = this.getInput();
    const cfg = FB.CONFIG;

    // state transitions
    switch (this.state) {
      case 'idle':
      case 'walk':
        this.grounded = true;
        this.vy = 0;
        this.y = cfg.GROUND;

        // block (hold back = opposite to facing)
        const holdBack = (this.facing > 0 && input.left) || (this.facing < 0 && input.right);
        if (holdBack && this.grounded) {
          this.state = 'block';
          break;
        }

        // jump
        if (input.up && this.grounded) {
          this.vy = cfg.JUMP_FORCE;
          this.grounded = false;
          this.state = 'jump';
          this.jumpHeld = cfg.JUMP_HOLD_FRAMES;
          break;
        }

        // dash (double tap? simple: light+heavy together)
        if (input.light && input.heavy && this.dashCooldown === 0 && this.grounded) {
          this.state = 'dash';
          this.vx = cfg.DASH_SPEED * this.facing;
          this.dashCooldown = cfg.DASH_COOLDOWN;
          break;
        }

        // attacks
        if (input.heavy && !input.light) {
          this.startMove('heavy'); break;
        }
        if (input.light && !input.heavy) {
          if (input.down) this.startMove('sweep');
          else this.startMove('light');
          break;
        }

        // movement
        if (input.left) {
          this.facing = -1;
          this.vx = -cfg.WALK;
          this.state = 'walk';
        } else if (input.right) {
          this.facing = 1;
          this.vx = cfg.WALK;
          this.state = 'walk';
        } else {
          this.vx = 0;
          this.state = 'idle';
        }
        break;

      case 'jump':
        // variable jump height
        if (input.up && this.jumpHeld > 0) {
          this.vy = Math.min(this.vy, cfg.JUMP_FORCE * 0.6);
          this.jumpHeld--;
        }
        this.vy += cfg.GRAVITY;
        this.y += this.vy;
        this.vx *= cfg.AIR_FRICTION;

        if (input.heavy && !input.light) {
          this.startMove('jump');
        } else if (input.light && !input.heavy) {
          this.startMove('jump');
        }

        if (this.y >= cfg.GROUND) {
          this.y = cfg.GROUND;
          this.vy = 0;
          this.grounded = true;
          this.state = 'idle';
        }
        break;

      case 'dash':
        this.vx *= 0.95;
        if (Math.abs(this.vx) < cfg.WALK * 1.2) {
          this.vx = 0;
          this.state = 'idle';
        }
        break;

      case 'block':
        this.vx = 0;
        const stillBack = (this.facing > 0 && input.left) || (this.facing < 0 && input.right);
        if (!stillBack || !this.grounded) this.state = 'idle';
        break;

      case 'attack':
        this.updateMove();
        break;

      case 'hit':
        this.vx *= 0.9;
        if (!this.grounded) {
          this.vy += cfg.GRAVITY;
          this.y += this.vy;
          if (this.y >= cfg.GROUND) {
            this.y = cfg.GROUND;
            this.vy = 0;
            this.grounded = true;
            this.state = 'down';
            this.moveTimer = 30;
          }
        } else {
          if (this.moveTimer <= 0) this.state = 'idle';
        }
        break;

      case 'down':
        this.moveTimer--;
        if (this.moveTimer <= 0) this.state = 'idle';
        break;
    }

    // apply horizontal movement
    this.x += this.vx;

    // screen bounds
    const minX = this.def.width * 0.6;
    const maxX = cfg.WIDTH - this.def.width * 0.6;
    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;

    // face opponent
    // (handled at start of frame)
  }

  startMove(name) {
    if (this.state === 'attack') return;
    const m = FB.CONFIG.MOVES[name];
    this.state = 'attack';
    this.move = name;
    this.phase = 'startup';
    this.moveFrame = 0;
    this.moveTimer = m.startup;
    FB.input.consumeBuffered(this.player === 1 ? 'p1_' + name : 'p2_' + name, FB.input.frame - FB.CONFIG.INPUT_BUFFER_FRAMES);
    this.hasHit = false;
  }

  updateMove() {
    const m = FB.CONFIG.MOVES[this.move];
    this.moveTimer--;
    switch (this.phase) {
      case 'startup':
        if (this.moveTimer <= 0) {
          this.phase = 'active';
          this.moveTimer = m.active;
          this.moveFrame = 1;
        }
        break;
      case 'active':
        if (this.moveTimer <= 0) {
          this.phase = 'recovery';
          this.moveTimer = m.recovery;
        } else {
          this.moveFrame = m.active - this.moveTimer + 1;
        }
        break;
      case 'recovery':
        if (this.moveTimer <= 0) {
          this.state = 'idle';
          this.move = null;
          this.moveFrame = 0;
          this.phase = 'none';
        }
        break;
    }
  }

  getHurtbox() {
    const state = this.state === 'attack' ? 'hit' :
                  this.state === 'jump' ? 'jump' :
                  this.state === 'down' ? 'down' :
                  this.state === 'block' ? 'crouch' :
                  this.state === 'walk' ? 'walk' : 'idle';
    const hb = this.def.hurtboxes[state];
    return {
      x: this.x + (this.facing > 0 ? hb.x : -hb.x - hb.w),
      y: this.y + hb.y,
      w: hb.w,
      h: hb.h,
    };
  }

  getActiveHitboxes() {
    if (this.state !== 'attack' || !this.move || this.phase !== 'active') return [];
    const m = FB.CONFIG.MOVES[this.move];
    const offsets = this.def.hitboxOffsets[this.move];
    if (!offsets) return [];
    return offsets.map(o => ({
      x: this.x + (this.facing > 0 ? o.x : -o.x - o.w),
      y: this.y + o.y,
      w: o.w,
      h: o.h,
      move: this.move,
      damage: m.damage,
      chip: m.chip,
      kb: m.kb,
      hitstop: m.hitstop,
      height: m.height,
      owner: this,
    }));
  }

  takeHit(hit, block) {
    const dmg = block ? hit.chip : hit.damage;
    this.health = Math.max(0, this.health - dmg);
    if (!block) {
      this.flash = 8;
      this.hitstop = hit.hitstop;
      this.hitstun = 14 + Math.floor(hit.damage / 4);
      this.knockback = hit.kb * hit.owner.facing * (this.def.stats.weight ?? 1);
      this.vy = Math.min(this.vy, -4 - hit.damage * 0.2);
      this.grounded = false;
      this.state = 'hit';
      this.moveTimer = 20;
    } else {
      this.blockstun = 8 + Math.floor(hit.damage / 6);
      this.state = 'block';
    }
    return dmg > 0;
  }
};

FB.ROOK = ROOK;
FB.BRAMBLE = BRAMBLE;
window.FB = FB;