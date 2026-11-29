// render.js — canvas drawing: stage, fighters, HUD, sparks, screens.
var FB = window.FB || (window.FB = {});

FB.Render = class Render {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = FB.CONFIG.WIDTH;
    this.canvas.height = FB.CONFIG.HEIGHT;
    this.showControls = true;
  }

  clear() {
    const c = this.ctx;
    c.fillStyle = '#0b0f16';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }

  shakeOffset(combat) {
    if (!combat.shake || combat.shake <= 0) return { x: 0, y: 0 };
    const s = combat.shake;
    return {
      x: (Math.sin(s * 7) * s * 1.2),
      y: (Math.cos(s * 5) * s * 0.8),
    };
  }

  drawStage(combat) {
    const c = this.ctx;
    const W = FB.CONFIG.WIDTH;
    const H_ = FB.CONFIG.HEIGHT;

    // dusk sky gradient
    const g = c.createLinearGradient(0, 0, 0, H_);
    g.addColorStop(0, '#1e2a3a');
    g.addColorStop(1, '#2e3a4e');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H_);

    // distant mountains
    c.fillStyle = '#141c28';
    c.beginPath();
    c.moveTo(0, H_);
    c.lineTo(120, H_ - 60);
    c.lineTo(260, H_ - 40);
    c.lineTo(420, H_ - 90);
    c.lineTo(560, H_ - 55);
    c.lineTo(720, H_ - 75);
    c.lineTo(860, H_ - 50);
    c.lineTo(W, H_ - 90);
    c.lineTo(W, H_);
    c.fill();

    // stone walls (ruined arena)
    c.fillStyle = '#3d4a52';
    c.fillRect(0, 260, 150, 160);
    c.fillRect(650, 230, 150, 190);
    c.fillStyle = '#4e5f6b';
    for (let i = 0; i < 4; i++) c.fillRect(10 + i * 35, 300 + (i % 2) * 8, 24, 24);
    for (let i = 0; i < 4; i++) c.fillRect(660 + i * 35, 330 + (i % 2) * 8, 24, 24);

    // banners on poles
    this.drawBanner(190, 100, 70, '#c46a36');
    this.drawBanner(610, 90, 70, '#1ab886');

    // ground
    const ground = FB.CONFIG.GROUND;
    c.fillStyle = '#2a3238';
    c.fillRect(0, ground, W, H_ - ground);
    c.fillStyle = '#464f56';
    c.fillRect(0, ground - 6, W, 6);
    c.fillStyle = '#5a6670';
    for (let x = 0; x < W; x += 60) c.fillRect(x, ground - 20, 24, 20);
    // debris
    c.fillStyle = '#1f262b';
    c.fillRect(320, ground - 14, 40, 14);
    c.fillRect(450, ground - 10, 30, 10);
  }

  drawBanner(x, y, w, color) {
    const c = this.ctx;
    // pole
    c.fillStyle = '#4a4a4a';
    c.fillRect(x + w / 2 - 2, y - 80, 4, 90);
    // banner waving
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + w / 2, y - 80);
    c.lineTo(x + w, y - 10 + Math.sin(y) * 6);
    c.lineTo(x + w / 2, y - 20);
    c.lineTo(x, y - 10 - Math.sin(y) * 6);
    c.closePath();
    c.fill();
    c.strokeStyle = '#222';
    c.lineWidth = 2;
    c.stroke();
  }

  drawFighter(f, combat) {
    const c = this.ctx;
    const fgt = f.def;
    const cx = f.x;
    const cy = f.y - fgt.height / 2;
    const face = f.facing;

    c.save();
    c.translate(cx, cy);

    // tint when flashing
    c.globalAlpha = f.flash > 0 ? 0.5 : 1;

    const dir = face > 0 ? 1 : -1;
    const halfW = fgt.width / 2;
    const h = fgt.height;

    // leg kick/lean when moving
    let legLean = 0;
    if (f.state === 'walk') legLean = Math.sin(f.moveTimer * 0 + Date.now() * 0.02) * 2;

    // shadow
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.ellipse(dir * 8 + legLean, h / 2 + 2, 26, 8, 0, 0, Math.PI * 2);
    c.fill();

    // feet
    c.fillStyle = '#000';
    c.fillRect(dir * 6 + legLean - 10, h / 2 - 6, 20, 6);

    // legs
    c.fillStyle = f.color2;
    c.fillRect(dir * 2 + legLean - 16, h / 2 - 40, 12, 34);
    c.fillRect(dir * 2 + legLean + 4, h / 2 - 40, 12, 34);

    // belt
    c.fillStyle = f.accent;
    c.fillRect(-halfW, h / 2 - 14, fgt.width, 4);

    // torso
    c.fillStyle = f.color;
    c.beginPath();
    c.moveTo(-halfW * 1.15, h / 2 - 14);
    c.lineTo(-halfW * 1.15, h / 2 - 50);
    c.lineTo(-halfW * 0.55 + legLean * 0.4, h / 2 - 66);
    c.lineTo(halfW * 0.55 - legLean * 0.4, h / 2 - 66);
    c.lineTo(halfW * 1.15, h / 2 - 50);
    c.lineTo(halfW * 1.15, h / 2 - 14);
    c.fill();
    c.strokeStyle = '#000'; c.lineWidth = 2; c.stroke();

    // head
    c.fillStyle = f.color2;
    c.beginPath();
    c.arc(0 - legLean * 0.5, h / 2 - 80, fgt.width * 0.42, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#000'; c.lineWidth = 2; c.stroke();
    // eyes
    c.fillStyle = '#ffefd5';
    c.fillRect(dir * 6 - 4, h / 2 - 83, 5, 5);

    // arms
    const armY = h / 2 - 44;
    const atk = f.state === 'attack' ? 1 : 0;
    c.fillStyle = f.color;
    c.beginPath();
    c.moveTo(-halfW * 1.25, armY - 2);
    c.lineTo(-halfW * 1.55 + dir * atk * 12, armY - 8 + atk * 4);
    c.lineTo(-halfW * 1.45 + dir * atk * 12, armY + 6 + atk * 4);
    c.lineTo(-halfW * 1.15, armY + 2);
    c.fill();
    c.stroke();

    c.restore();

    // name above
    c.fillStyle = f.color;
    c.font = 'bold 12px sans-serif';
    c.textAlign = 'center';
    c.fillText(f.def.name, cx, cy - h / 2 - 8);
  }

  drawHitboxDebug(f) {
    // kept out of normal render; hits drawn via sparks
  }

  drawSparks(combat) {
    const c = this.ctx;
    for (const s of combat.sparks) {
      const life = s.life / 12;
      c.save();
      c.translate(s.x, s.y);
      c.fillStyle = s.heavy ? '#ffb400' : '#ffd866';
      c.globalAlpha = life;
      c.beginPath();
      c.arc(0, 0, 6 + (1 - life) * 8, 0, Math.PI * 2);
      c.fill();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + life * 2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * (10 - life * 6), Math.sin(a) * (10 - life * 6));
        c.strokeStyle = s.heavy ? '#ff8a00' : '#f8c466';
        c.lineWidth = 2 * life;
        c.stroke();
      }
      c.restore();
    }
  }

  drawHealthBar(x, y, w, h, pct, color) {
    const c = this.ctx;
    c.fillStyle = '#111';
    c.fillRect(x, y, w, h);
    c.fillStyle = pct > 0.5 ? color : pct > 0.25 ? '#f2a33c' : '#c0392b';
    c.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, pct), h - 4);
    c.strokeStyle = '#000';
    c.strokeRect(x, y, w, h);
    c.fillStyle = '#fff';
    c.font = 'bold 14px sans-serif';
    c.textAlign = 'center';
    c.fillText(Math.round(pct * 100) + '%', x + w / 2, y + h / 2 + 5);
  }

  drawTimer(combat) {
    const c = this.ctx;
    const s = Math.floor(combat.timer / 60);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    c.fillStyle = '#fff';
    c.font = 'bold 26px monospace';
    c.textAlign = 'center';
    c.fillText(m + ':' + (sec < 10 ? '0' : '') + sec, FB.CONFIG.WIDTH / 2, 42);
    c.fillStyle = '#8a9bb3';
    c.font = '14px sans-serif';
    c.fillText('ROUND ' + combat.round, FB.CONFIG.WIDTH / 2, 20);
  }

  drawOverlay(combat) {
    const c = this.ctx;
    const W = FB.CONFIG.WIDTH;
    const H = FB.CONFIG.HEIGHT;

    // health bars
    c.fillStyle = '#fff'; c.font = 'bold 16px sans-serif'; c.textAlign = 'start';
    c.fillText('P1', 26, 22);
    c.fillStyle = '#fff'; c.textAlign = 'end';
    c.fillText('P2', W - 26, 22);
    const bw = 260, bh = 24;
    this.drawHealthBar(26, 32, bw, bh, combat.fighter1.health / combat.fighter1.maxHealth, FB.fighter1.def.color);
    this.drawHealthBar(W - 26 - bw, 32, bw, bh, combat.fighter2.health / combat.fighter2.maxHealth, FB.fighter2.def.color);

    this.drawTimer(combat);

    if (combat.roundWinner) {
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff';
      c.font = 'bold 48px sans-serif';
      c.textAlign = 'center';
      c.fillText(combat.koText || ('K.O. — PLAYER ' + combat.roundWinner + ' WINS'), W / 2, H / 2 - 20);
      c.font = '18px sans-serif';
      c.fillStyle = '#cdd6e0';
      c.fillText(combat.matchWinner ? 'MATCH' : 'NEXT ROUND...', W / 2, H / 2 + 30);
      return;
    }
  }

  drawTitle(combat) {
    const c = this.ctx;
    const W = FB.CONFIG.WIDTH;
    const H = FB.CONFIG.HEIGHT;

    c.fillStyle = '#0b0f16';
    c.fillRect(0, 0, W, H);

    // title
    c.fillStyle = '#b8861a';
    c.font = 'bold 52px sans-serif';
    c.textAlign = 'center';
    c.fillText('ROOK vs BRAMBLE', W / 2, H / 2 - 110);

    c.fillStyle = '#1ab886';
    c.font = 'bold 40px sans-serif';
    c.fillText('A two-player fighting game', W / 2, H / 2 - 60);

    // fighters standing at sides
    const p1 = { x: W * 0.3, y: FB.CONFIG.GROUND, def: FB.ROOK, facing: 1, name: 'ROOK' };
    const p2 = { x: W * 0.7, y: FB.CONFIG.GROUND, def: FB.BRAMBLE, facing: -1, name: 'BRAMBLE' };
    this.drawFighter({ def: FB.ROOK, x: p1.x, y: p1.y, facing: 1, state: 'idle', moveTimer: 0, flash: 0 }, combat);
    this.drawFighter({ def: FB.BRAMBLE, x: p2.x, y: p2.y, facing: -1, state: 'idle', moveTimer: 0, flash: 0 }, combat);

    c.fillStyle = '#b8861a';
    c.textAlign = 'center';
    c.fillText('ROOK', p1.x, p1.y - 48);
    c.fillStyle = '#1ab886';
    c.fillText('BRAMBLE', p2.x, p2.y - 48);

    // START FIGHT button
    const bw = 260, bh = 54;
    const bx = (W - bw) / 2;
    const by = H / 2 + 40;
    const hover = this.btnHover;
    c.fillStyle = hover ? '#f2a33c' : '#b8861a';
    c.fillRect(bx, by, bw, bh);
    c.strokeStyle = '#4a3406'; c.lineWidth = 3; c.strokeRect(bx, by, bw, bh);
    c.fillStyle = '#2a1806';
    c.font = 'bold 26px sans-serif';
    c.fillText('START FIGHT', W / 2, by + bh / 2 + 9);

    if (this.showControls) {
      c.fillStyle = '#cdd6e0';
      c.font = '16px sans-serif';
      c.textAlign = 'center';
      c.fillText('P1: A/D move, W jump, S block, F light, G heavy   |   P2: Arrows move/jump/block, K light, L heavy', W / 2, H - 60);
      c.fillText('Light jab (fast/short) · Heavy strike (slow/long) · Low sweep beats block · Jump beats sweep', W / 2, H - 38);
    }
  }

  render(combat) {
    const c = this.ctx;
    const shake = this.shakeOffset(combat);

    c.save();
    c.translate(shake.x, shake.y);

    this.clear();
    this.drawStage(combat);

    if (combat.state === 'title') {
      c.restore();
      this.drawTitle(combat);
      return;
    }

    this.drawFighter(combat.fighter1, combat);
    this.drawFighter(combat.fighter2, combat);
    this.drawSparks(combat);
    this.drawOverlay(combat);

    c.restore();
  }
};

window.FB = FB;