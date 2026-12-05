/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: circuit-knight ===== */
/* Circuit Knight — three bosses, one weakness each. */
(function () {
  var WEAPONS = [
    { name: "VOLT", color: "#59d6d6" },
    { name: "EMBER", color: "#e08a3c" },
    { name: "VOID", color: "#d05ad0" }
  ];
  var BOSSES = [
    { name: "PRISM", color: "#59d6d6", hp: 8, style: "spread" },
    { name: "CINDER", color: "#e08a3c", hp: 8, style: "charge" },
    { name: "NULL", color: "#d05ad0", hp: 8, style: "ring" }
  ];
  var px, py, facing, hearts, inv, weapon, bi, boss, pshots, bshots, cd, pause, dead, won, msg;

  function reset() {
    px = 128; py = 190; facing = { x: 1, y: 0 }; hearts = 3; inv = 0; weapon = 0;
    bi = 0; pshots = []; bshots = []; cd = 0; pause = 0.8; dead = false; won = false; msg = "";
    NES.lives = 0;
    spawnBoss();
  }

  function spawnBoss() {
    var b = BOSSES[bi];
    boss = { x: 128, y: 82, hp: b.hp, t: 1, angle: 0, flash: 0, name: b.name, color: b.color, style: b.style };
    msg = "BOSS " + (bi + 1) + ": " + b.name;
  }

  function hurt() {
    if (inv > 0 || dead) return;
    hearts--; inv = 1.3;
    NES.noise(0.12, 0.06);
    if (hearts <= 0) { dead = true; NES.end(false, "CIRCUIT BROKEN"); }
  }

  function fire() {
    if (cd > 0) return;
    cd = 0.24;
    var a = Math.atan2(boss.y - py, boss.x - px);
    pshots.push({
      x: px, y: py - 4, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250,
      life: 2, color: WEAPONS[weapon].color, w: weapon
    });
    NES.sfx(880, 0.04, "square", 0.03);
  }

  function bossFire() {
    var a = Math.atan2(py - boss.y, px - boss.x);
    if (boss.style === "spread") {
      for (var k = -2; k <= 2; k++) bshots.push({ x: boss.x, y: boss.y, vx: Math.cos(a + k * 0.28) * 74, vy: Math.sin(a + k * 0.28) * 74, life: 3 });
    } else if (boss.style === "ring") {
      for (var r = 0; r < 8; r++) {
        var ang = boss.angle + r * Math.PI / 4;
        bshots.push({ x: boss.x, y: boss.y, vx: Math.cos(ang) * 62, vy: Math.sin(ang) * 62, life: 3 });
      }
    } else {
      bshots.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 2.4 });
      bshots.push({ x: boss.x, y: boss.y, vx: Math.cos(a + 0.2) * 100, vy: Math.sin(a + 0.2) * 100, life: 2.4 });
    }
    NES.sfx(150, 0.1, "sine", 0.04);
  }

  function update(dt) {
    if (dead || won) return;
    cd = Math.max(0, cd - dt);
    inv = Math.max(0, inv - dt);
    boss.flash = Math.max(0, boss.flash - dt);
    boss.angle += dt * 0.8;

    var mx = (NES.keys.right ? 1 : 0) - (NES.keys.left ? 1 : 0);
    var my = (NES.keys.down ? 1 : 0) - (NES.keys.up ? 1 : 0);
    if (mx || my) {
      var m = mx && my ? 0.707 : 1;
      px = NES.clamp(px + mx * 96 * m * dt, 20, 236);
      py = NES.clamp(py + my * 96 * m * dt, 52, 212);
      facing.x = mx; facing.y = my;
    }
    if (NES.just("a")) fire();
    if (NES.just("b")) {
      weapon = (weapon + 1) % 3;
      NES.sfx(520, 0.06);
      msg = "WEAPON: " + WEAPONS[weapon].name;
    }

    if (pause > 0) {
      pause -= dt;
      if (pause <= 0) { boss.active = true; }
    }

    // boss motion
    if (boss.active) {
      var bx = 128 + Math.sin(NES.time * 1.3) * 62;
      var by = 86 + Math.cos(NES.time * 1.9) * 26;
      boss.x = bx; boss.y = by;
      boss.t -= dt;
      if (boss.t <= 0) { boss.t = 1.05; bossFire(); }
      if (NES.dist(px, py, boss.x, boss.y) < 22) hurt();
    }

    for (var i = pshots.length - 1; i >= 0; i--) {
      var p = pshots[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) { pshots.splice(i, 1); continue; }
      if (boss.active && NES.dist(p.x, p.y, boss.x, boss.y) < 16) {
        pshots.splice(i, 1);
        if (p.w === BOSSES[bi].color || WEAPONS[p.w].color === boss.color) {
          boss.hp--; boss.flash = 0.18; NES.addScore(40);
          NES.sfx(200, 0.07);
          if (boss.hp <= 0) {
            boss.active = false;
            NES.addScore(400);
            bi++;
            bshots = [];
            if (bi >= BOSSES.length) { won = true; NES.end(true, "CIRCUIT CLEARED"); return; }
            pause = 1.1;
            spawnBoss();
          }
        } else {
          NES.sfx(120, 0.05);
          msg = "BLOCKED — MATCH THE RING";
        }
      }
    }

    for (var j = bshots.length - 1; j >= 0; j--) {
      var s = bshots[j];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.x < 0 || s.x > 256 || s.y < 20 || s.y > 240) { bshots.splice(j, 1); continue; }
      if (NES.dist(px, py - 4, s.x, s.y) < 8) { bshots.splice(j, 1); hurt(); }
    }
  }

  function draw() {
    NES.rect(0, 0, 256, 240, "#0b0f1a");
    // arena grid
    for (var gx = 16; gx < 244; gx += 16) NES.rect(gx, 44, 1, 180, "#16203a");
    for (var gy = 44; gy < 224; gy += 16) NES.rect(12, gy, 232, 1, "#16203a");
    NES.strokeRect(12, 40, 232, 188, "#2a3a5a", 1);

    // boss
    if (boss) {
      var col = boss.flash > 0 ? "#ffffff" : boss.color;
      NES.circle(boss.x, boss.y, 22, "#101828");
      NES.circle(boss.x, boss.y, 19, col);
      NES.circle(boss.x, boss.y, 14, "#0b0f1a");
      NES.circle(boss.x, boss.y, 9, col);
      for (var h = 0; h < boss.hp; h++) NES.rect(100 + h * 6, 28, 4, 3, col);
      NES.text(boss.name, boss.x, boss.y - 34, col, 7, "center");
      if (!boss.active) NES.text("...", boss.x, boss.y - 10, "#fff", 12, "center");
    }

    for (var i = 0; i < pshots.length; i++) {
      NES.rect(pshots[i].x - 3, pshots[i].y - 3, 6, 6, pshots[i].color);
    }
    for (var j = 0; j < bshots.length; j++) {
      NES.circle(bshots[j].x, bshots[j].y, 3, "#e06a4a");
      NES.circle(bshots[j].x, bshots[j].y, 1.3, "#ffe0c0");
    }

    // player
    if (inv <= 0 || Math.floor(NES.time * 12) % 2 === 0) {
      NES.rect(px - 6, py - 10, 12, 14, "#3a4a7a");
      NES.rect(px - 5, py - 16, 10, 7, "#c8d8f0");
      NES.rect(px - 6, py - 18, 12, 3, WEAPONS[weapon].color);
      NES.rect(px - 6, py + 3, 4, 5, "#222a44");
      NES.rect(px + 2, py + 3, 4, 5, "#222a44");
      NES.rect(px + (facing.x > 0 ? 7 : -9), py - 8, 3, 8, WEAPONS[weapon].color);
    }

    for (var hh = 0; hh < hearts; hh++) NES.rect(10 + hh * 9, 28, 6, 6, "#e04040");

    // weapon bar
    for (var w = 0; w < 3; w++) {
      var wx = 78 + w * 36;
      NES.rect(wx, 222, 30, 12, w === weapon ? WEAPONS[w].color : "#1a1a26");
      NES.strokeRect(wx, 222, 30, 12, WEAPONS[w].color, 1);
      NES.text(WEAPONS[w].name, wx + 15, 225, w === weapon ? "#0b0b10" : WEAPONS[w].color, 6, "center");
    }
    if (msg) NES.text(msg, 128, 18, "#c8c8e0", 7, "center");
  }

  NES.boot({
    title: "CIRCUIT KNIGHT",
    tagline: "THREE BOSSES. ONE WEAKNESS EACH.",
    controls: "ARROWS MOVE · A ATTACK · B CYCLE WEAPON",
    start: reset,
    update: update,
    draw: draw
  });
})();
