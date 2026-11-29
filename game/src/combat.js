// combat.js — hit detection, damage, rounds, timer.
var FB = window.FB || (window.FB = {});

FB.Combat = class Combat {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'title'; // title | fight | roundEnd | matchEnd
    this.round = 1;
    this.roundsToWin = 2;
    this.timer = FB.CONFIG.ROUND_TIME;
    this.hitstop = 0;
    this.sparks = [];
    this.shake = 0;
    this.roundEndTimer = 0;
    this.matchEndTimer = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.koText = '';
    this.fighter1 = new FB.Fighter(FB.ROOK, 1, 200, 1);
    this.fighter2 = new FB.Fighter(FB.BRAMBLE, 2, 600, -1);
    FB.fighter1 = this.fighter1;
    FB.fighter2 = this.fighter2;
    FB.combat = this;
  }

  startMatch() {
    this.reset();
    this.state = 'fight';
    this.startRound();
  }

  startRound() {
    this.timer = FB.CONFIG.ROUND_TIME;
    this.hitstop = 0;
    this.sparks = [];
    this.shake = 0;
    this.roundWinner = null;
    this.roundEndTimer = 0;
    this.fighter1 = new FB.Fighter(FB.ROOK, 1, 200, 1);
    this.fighter2 = new FB.Fighter(FB.BRAMBLE, 2, 600, -1);
    FB.fighter1 = this.fighter1;
    FB.fighter2 = this.fighter2;
    this.fighter1.roundsWon = this.fighter1.roundsWon || 0;
    this.fighter2.roundsWon = this.fighter2.roundsWon || 0;
  }

  update() {
    const cfg = FB.CONFIG;
    if (this.state === 'title') return;
    if (this.state === 'matchEnd') {
      this.matchEndTimer = Math.max(0, this.matchEndTimer - 1);
      return;
    }
    if (this.state === 'roundEnd') {
      this.roundEndTimer = Math.max(0, this.roundEndTimer - 1);
      if (this.roundEndTimer === 0) {
        if (this.matchWinner) this.state = 'matchEnd';
        else this.startRound();
      }
      return;
    }

    // fight state
    if (this.hitstop > 0) {
      this.hitstop--;
      this.updateSparks();
      this.updateShake();
      return;
    }

    this.fighter1.update();
    this.fighter2.update();

    // hit detection
    this.checkHits(this.fighter1, this.fighter2);
    this.checkHits(this.fighter2, this.fighter1);

    // timer
    if (this.timer > 0) this.timer--;
    else {
      // time up -> higher health wins
      this.endRound(this.fighter1.health >= this.fighter2.health ? 1 : 2);
    }

    // KO check
    if (this.fighter1.health <= 0 || this.fighter2.health <= 0) {
      const winner = this.fighter1.health <= 0 ? 2 : 1;
      this.endRound(winner);
    }

    // update sparks
    this.updateSparks();
    this.updateShake();
  }

  checkHits(attacker, defender) {
    if (attacker.hasHit) return;
    const hitboxes = attacker.getActiveHitboxes();
    if (hitboxes.length === 0) return;
    const hurtbox = defender.getHurtbox();
    for (const hb of hitboxes) {
      if (this.overlap(hb, hurtbox)) {
        attacker.hasHit = true;

        const blocking = defender.state === 'block';
        const isSweep = hb.move === 'sweep';
        const beatsBlock = isSweep;
        const block = blocking && !beatsBlock;

        defender.takeHit(hb, block);

        // hitstop
        this.hitstop = hb.hitstop;
        attacker.hitstop = hb.hitstop;

        // spark
        const sx = (hb.x + hurtbox.x + hurtbox.w / 2) / 2;
        const sy = (hb.y + hurtbox.y + hurtbox.h / 2) / 2;
        this.sparks.push({ x: sx, y: sy, life: 12, heavy: hb.move === 'heavy' });

        // shake
        if (hb.move === 'heavy' || hb.move === 'sweep') this.shake = 10;

        // SFX
        if (FB.audio) {
          if (block) FB.audio.block();
          else FB.audio.hit(hb.move === 'heavy');
        }

        // clear hitboxes so one hit per swing
        return;
      }
    }
  }

  overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  updateSparks() {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      this.sparks[i].life--;
      if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
    }
  }

  updateShake() {
    if (this.shake > 0) this.shake--;
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner === 1) this.fighter1.roundsWon++;
    else this.fighter2.roundsWon++;
    this.roundEndTimer = FB.CONFIG.ROUND_END_FRAMES;
    this.state = 'roundEnd';
    this.koText = `K.O. — PLAYER ${winner} WINS`;

    if (FB.audio) FB.audio.ko();

    // check match
    if (this.fighter1.roundsWon >= this.roundsToWin || this.fighter2.roundsWon >= this.roundsToWin) {
      this.matchWinner = this.fighter1.roundsWon >= this.roundsToWin ? 1 : 2;
      this.matchEndTimer = FB.CONFIG.MATCH_END_FRAMES;
      this.koText = `K.O. — PLAYER ${this.matchWinner} WINS`;
    }
  }

  // deterministic pose for screenshots
  pose(shot) {
    if (shot === 'clash') {
      this.state = 'fight';
      this.timer = 75 * 60;
      this.fighter1 = new FB.Fighter(FB.ROOK, 1, 320, 1);
      this.fighter2 = new FB.Fighter(FB.BRAMBLE, 2, 480, -1);
      FB.fighter1 = this.fighter1;
      FB.fighter2 = this.fighter2;
      this.fighter1.health = 72;
      this.fighter2.health = 64;
      this.fighter1.state = 'attack';
      this.fighter1.move = 'heavy';
      this.fighter1.moveFrame = 1;
      this.fighter1.moveTimer = 2;
      this.fighter2.state = 'attack';
      this.fighter2.move = 'heavy';
      this.fighter2.moveFrame = 1;
      this.fighter2.moveTimer = 2;
      this.sparks = [{ x: 400, y: 360, life: 12, heavy: true }];
      this.shake = 4;
    } else if (shot === 'ko') {
      this.state = 'roundEnd';
      this.roundWinner = 1;
      this.roundEndTimer = 60;
      this.koText = 'K.O. — PLAYER 1 WINS';
      this.fighter1 = new FB.Fighter(FB.ROOK, 1, 360, 1);
      this.fighter2 = new FB.Fighter(FB.BRAMBLE, 2, 480, -1);
      FB.fighter1 = this.fighter1;
      FB.fighter2 = this.fighter2;
      this.fighter1.health = 100;
      this.fighter2.health = 0;
      this.fighter2.state = 'down';
      this.fighter2.moveTimer = 60;
      this.timer = 0;
    } else if (shot === 'title') {
      this.state = 'title';
    }
  }
};

FB.combat = new FB.Combat();
window.FB = FB;