// shots.js — deterministic staged poses for screenshots, driven by ?shot= query param.
var FB = window.FB || (window.FB = {});

FB.Shots = {
  fromUrl() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) return shot;
    return null;
  },
  apply(combat, render) {
    const shot = this.fromUrl();
    if (!shot) return false;
    if (typeof combat.pose === 'function') combat.pose(shot);
    return true;
  },
};

window.FB = FB;