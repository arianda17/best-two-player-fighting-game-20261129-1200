// main.js — game loop + state machine: title, fight, roundEnd, matchEnd.
var FB = window.FB || (window.FB = {});

const STEP = 1000 / 60;

let lastTime = performance.now();
let acc = 0;
let posing = false;

function frame() {
  const now = performance.now();
  acc += now - lastTime;
  lastTime = now;

  if (!posing) {
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      FB.combat.update();
      FB.input.tick();
      acc -= STEP;
      steps++;
    }
  }

  FB.render.render(FB.combat);
  requestAnimationFrame(frame);
}

function startMatch() {
  FB.audio.resume();
  FB.combat.startMatch();
  posing = false;
}

function wireTitleClick(canvas, render) {
  canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const W = FB.CONFIG.WIDTH;
    const H = FB.CONFIG.HEIGHT;
    const bw = 260, bh = 54;
    const bx = (W - bw) / 2;
    const by = H / 2 + 40;
    if (FB.combat.state === 'title' &&
        x >= bx && x <= bx + bw && y >= by && y <= by + bh) {
      startMatch();
    }
  });
  canvas.addEventListener('mousedown', () => FB.audio.resume());
  canvas.addEventListener('touchstart', () => FB.audio.resume(), { passive: true });
}

FB.errors = [];
const _origErr = console.error;
console.error = (...a) => { FB.errors.push(a.join(' ')); _origErr.apply(console, a); };

FB.boot = function boot() {
  const canvas = document.getElementById('game');
  FB.render = new FB.Render(canvas);

  const shot = FB.Shots.fromUrl();
  if (shot) {
    FB.combat.pose(shot);
    posing = true;
    FB.render.render(FB.combat);
    return;
  }

  wireTitleClick(canvas, FB.render);
  requestAnimationFrame(frame);
};

window.addEventListener('DOMContentLoaded', () => FB.boot());
window.FB = FB;