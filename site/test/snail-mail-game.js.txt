(function () {
  'use strict';

  /* ---------- Settings ---------- */
  const W = 1120, H = 700;          // garden size; on tall screens the garden is turned on its side
  const R = 24;                     // snail size for bumping into things
  const EDGE = 20 + R;
  const HOUSE_R = 42;
  const REACH = 88;                 // how close counts as "at the house"
  const PATH_HALF = 32;
  const SPEED = { path: 86, grass: 66, tall: 43 };

  // circles are [x, y, radius], beds are [x, y, width, height]
  const LEVELS = [
    {
      hint: 'Look around first. The cloud only moves once you do.',
      slack: 1.9,
      start: [480, 390],
      houses: [[170, 190], [960, 500]],
      paths: [[[170, 190], [180, 290], [270, 365], [400, 400], [480, 390], [620, 335], [780, 335], [900, 410], [960, 500]]],
      stones: [[330, 230, 38], [387, 258, 26], [800, 200, 42], [800, 560, 34]],
      puddles: [[[620, 520, 62], [690, 550, 48], [565, 550, 40]]],
      beds: [[130, 480, 230, 80], [560, 130, 130, 70]],
      tall: [[960, 230, 80], [1030, 290, 60], [885, 185, 50], [430, 600, 60], [350, 630, 46]]
    },
    {
      hint: 'Paths are quick, tall grass is slow. Pick your route, then go.',
      slack: 1.7,
      start: [130, 600],
      houses: [[200, 180], [640, 160], [950, 560]],
      paths: [
        [[130, 600], [190, 430], [200, 300], [200, 180]],
        [[190, 430], [330, 475], [450, 480], [600, 430], [640, 300], [640, 160]],
        [[600, 430], [760, 420], [860, 500], [950, 560]]
      ],
      stones: [[300, 300, 36], [332, 348, 24], [770, 560, 38], [728, 598, 26], [1010, 380, 40]],
      puddles: [[[480, 610, 58], [560, 630, 48], [410, 635, 42]]],
      beds: [[400, 90, 70, 300], [960, 110, 110, 60]],
      tall: [[800, 250, 85], [880, 320, 65], [890, 210, 60], [270, 610, 50], [540, 260, 40]]
    },
    {
      hint: 'Four letters this time. Which house comes first?',
      slack: 1.55,
      start: [150, 590],
      houses: [[150, 180], [480, 180], [960, 170], [900, 560]],
      paths: [
        [[150, 590], [300, 540], [400, 440], [410, 335], [330, 310], [210, 300], [150, 180]],
        [[410, 335], [475, 270], [480, 180]],
        [[400, 440], [520, 400], [650, 400], [770, 370], [785, 260], [860, 195], [960, 170]],
        [[770, 370], [770, 480], [820, 550], [900, 560]]
      ],
      stones: [[565, 310, 32], [592, 268, 22], [250, 195, 26], [890, 290, 28], [1045, 480, 30], [725, 610, 30]],
      puddles: [[[500, 590, 50], [445, 615, 38]]],
      beds: [[20, 360, 280, 60], [300, 20, 60, 240], [640, 20, 60, 300], [600, 480, 60, 200], [840, 340, 260, 60]],
      tall: [[480, 505, 48], [545, 480, 45], [1010, 275, 50], [1050, 225, 40], [765, 120, 48], [240, 640, 40]]
    }
  ];

  /* ---------- Page elements ---------- */
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('game'), ctx = canvas.getContext('2d');
  const hud = $('hud'), hint = $('hint'), titleBox = $('title'), panel = $('panel');
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Saved things ---------- */
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem('snail-mail-' + key)); return v === null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('snail-mail-' + key, JSON.stringify(value)); } catch (e) { /* playing still works */ }
  }

  /* ---------- Sound ---------- */
  let soundOn = load('sound', true) !== false;
  let audio = null, master = null, rainNode = null;

  function wakeAudio() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        audio = new AC();
        master = audio.createGain();
        master.gain.value = soundOn ? 1 : 0;
        master.connect(audio.destination);
      } catch (e) { audio = null; return; }
    }
    if (audio.state !== 'running' && !document.hidden) audio.resume().catch(() => {});
  }
  function note(freq, delay, length, volume) {
    if (!audio || !soundOn) return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + length + 0.05);
  }
  const deliverSound = () => { note(659, 0, 0.35, 0.16); note(880, 0.11, 0.5, 0.16); };
  const winSound = () => [523, 659, 784, 1047].forEach((f, i) => note(f, 0.35 + i * 0.14, 0.7, 0.13));
  function startRainSound() {
    if (!audio || rainNode) return;
    const len = audio.sampleRate * 2, buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = buf; src.loop = true;
    f.type = 'lowpass'; f.frequency.value = 1300;
    g.gain.setValueAtTime(0, audio.currentTime);
    g.gain.linearRampToValueAtTime(0.07, audio.currentTime + 1.5);
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    rainNode = { src, g };
  }
  function stopRainSound() {
    if (!rainNode) return;
    const n = rainNode, t = audio.currentTime;
    rainNode = null;
    n.g.gain.cancelScheduledValues(t);
    n.g.gain.setTargetAtTime(0, t, 0.1);
    n.src.stop(t + 0.6);
  }
  function showSound() {
    const b = $('soundBtn'), label = soundOn ? 'Turn sound off' : 'Turn sound on';
    b.classList.toggle('muted', !soundOn);
    b.setAttribute('aria-label', label);
    b.title = label;
  }

  /* ---------- Garden rules ---------- */
  let levelNo = 0, garden = null;

  function smooth(points) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i - 1] || points[i], b = points[i], c = points[i + 1], d = points[i + 2] || c;
      for (let k = 0; k < 10; k++) {
        const t = k / 10, t2 = t * t, t3 = t2 * t;
        const f = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }
  function segDist(x, y, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
  }
  function surface(g, x, y) {
    for (const p of g.paths) for (let i = 1; i < p.length; i++) if (segDist(x, y, p[i - 1], p[i]) < PATH_HALF) return 'path';
    for (const c of g.tall) if (Math.hypot(x - c[0], y - c[1]) < c[2]) return 'tall';
    return 'grass';
  }
  function isFree(g, x, y) {
    const pad = R + 2;
    if (x < EDGE || y < EDGE || x > W - EDGE || y > H - EDGE) return false;
    for (const c of g.circles) if (Math.hypot(x - c[0], y - c[1]) < c[2] + pad) return false;
    for (const b of g.beds) {
      const cx = Math.max(b[0], Math.min(b[0] + b[2], x)), cy = Math.max(b[1], Math.min(b[1] + b[3], y));
      if (Math.hypot(x - cx, y - cy) < pad) return false;
    }
    return true;
  }

  // Finds the quickest tour of all houses, so the rain is always timed fairly.
  function bestTour(g) {
    const S = 20, nx = Math.floor(W / S) + 1, ny = Math.floor(H / S) + 1, n = nx * ny;
    const pace = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i % nx) * S, y = Math.floor(i / nx) * S;
      pace[i] = isFree(g, x, y) ? 1 / SPEED[surface(g, x, y)] : 0;
    }
    const near = (p, r) => {
      const list = [];
      for (let i = 0; i < n; i++) if (pace[i] && Math.hypot((i % nx) * S - p[0], Math.floor(i / nx) * S - p[1]) < r) list.push(i);
      return list;
    };
    const flood = from => {
      const cost = new Float32Array(n).fill(Infinity), queued = new Uint8Array(n);
      let queue = from.slice();
      from.forEach(i => { cost[i] = 0; });
      while (queue.length) {
        const next = [];
        for (const i of queue) {
          queued[i] = 0;
          const x = i % nx, y = Math.floor(i / nx);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const a = x + dx, b = y + dy, j = b * nx + a;
            if ((!dx && !dy) || a < 0 || b < 0 || a >= nx || b >= ny || !pace[j]) continue;
            const c = cost[i] + S * (dx && dy ? 1.4142 : 1) * (pace[i] + pace[j]) / 2;
            if (c < cost[j] - 0.0001) {
              cost[j] = c;
              if (!queued[j]) { queued[j] = 1; next.push(j); }
            }
          }
        }
        queue = next;
      }
      return cost;
    };
    const zones = g.houses.map(h => near(h, REACH));
    const costs = [near(g.start, 25)].concat(zones).map(flood);
    const to = (k, h) => zones[h].reduce((m, i) => Math.min(m, costs[k][i]), Infinity);
    const walk = (k, left) => {
      if (!left.length) return 0;
      let best = Infinity;
      for (const h of left) best = Math.min(best, to(k, h) + walk(h + 1, left.filter(o => o !== h)));
      return best;
    };
    return walk(0, g.houses.map((_, i) => i));
  }

  function buildGarden(i) {
    const L = LEVELS[i];
    const g = {
      start: L.start, houses: L.houses, paths: L.paths.map(smooth), stones: L.stones,
      puddles: L.puddles, beds: L.beds, tall: L.tall, hint: L.hint
    };
    g.circles = [].concat(L.stones, ...L.puddles, L.houses.map(h => [h[0], h[1], HOUSE_R]));
    const best = bestTour(g);
    g.time = isFinite(best) ? Math.round(best * L.slack + 6) : 60;
    return g;
  }
  const gardens = [];
  const getGarden = i => gardens[i] || (gardens[i] = buildGarden(i));

  /* ---------- Game state ---------- */
  let mode = 'title';               // title, play, won, rain
  let modeTime = 0, clock = 0, started = false, panelOpen = false, now = 0;
  let delivered = [], fx = [], trail = [], spare = [0, 0, 0];
  let snail = { x: 0, y: 0, face: 1, faceNow: 1, tilt: 0, step: 0, moving: false, tuck: 0, side: 1, touch: 0 };
  let panelAction = null;

  const keys = new Set();
  let pointer = null;               // {id, x, y} on the screen
  const KEYMAP = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]
  };

  const lettersLeft = () => delivered.filter(d => !d).length;
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

  function startLevel(i) {
    wakeAudio();
    stopRainSound();
    levelNo = i;
    garden = getGarden(i);
    if (i === 0) spare = [0, 0, 0];
    delivered = garden.houses.map(() => false);
    fx = []; trail = [];
    snail = { x: garden.start[0], y: garden.start[1], face: 1, faceNow: 1, tilt: 0, step: 0, moving: false, tuck: 0, side: 1, touch: 0 };
    clock = 0; started = false; mode = 'play'; modeTime = 0; panelOpen = false;
    keys.clear(); pointer = null;
    titleBox.hidden = true; panel.hidden = true; hud.hidden = false;
    $('levelText').textContent = 'Garden ' + (i + 1) + ' of 3';
    hint.textContent = garden.hint;
    hint.hidden = false;
    showLetters(false);
    showSky();
    layout();
    canvas.focus({ preventScroll: true });
  }
  function showLetters(pop) {
    $('lettersText').textContent = plural(lettersLeft(), 'letter') + ' left';
    const el = $('letters');
    el.classList.remove('pop');
    if (pop) { void el.offsetWidth; el.classList.add('pop'); }
  }
  let shownPct = -1;
  function showSky() {
    const p = garden ? Math.min(1, clock / garden.time) : 0;
    $('cloud').style.left = (p * 100).toFixed(2) + '%';
    $('cloud').firstElementChild.style.fill = 'rgb(' + [130, 112, 88].map(n => Math.round(255 - n * p)).join(',') + ')';
    const pct = Math.round(p * 20) * 5;
    if (pct !== shownPct) { shownPct = pct; $('sky').setAttribute('aria-valuenow', pct); }
  }
  function openPanel(text, info, button, action) {
    panelOpen = true;
    $('panelText').textContent = text;
    $('panelInfo').textContent = info;
    $('panelBtn').textContent = button;
    panelAction = action;
    const s = toScreen(snail.x, snail.y);
    panel.classList.toggle('top', s[1] > (view.h + view.top) / 2);
    panel.hidden = false;
    $('panelBtn').focus({ preventScroll: true });
  }
  function bestLine(key, value) {
    const old = load(key, null);
    if (typeof old !== 'number' || value > old) {
      save(key, value);
      return typeof old === 'number' ? ' Your best yet!' : '';
    }
    return ' Your best is ' + old + '.';
  }
  function win() {
    mode = 'won'; modeTime = 0;
    spare[levelNo] = Math.max(0, Math.round(garden.time - clock));
    winSound();
  }
  function showWin() {
    const s = spare[levelNo];
    const own = bestLine('best-' + (levelNo + 1), s);
    if (levelNo < 2) {
      openPanel('All delivered, and still dry!', plural(s, 'second') + ' to spare.' + own, 'Next garden', () => startLevel(levelNo + 1));
    } else {
      const total = spare[0] + spare[1] + spare[2];
      openPanel('Every letter is home. Time for a nap.', 'All three gardens, with ' + plural(total, 'second') + ' to spare.' + bestLine('best-total', total), 'Play again', () => startLevel(0));
    }
  }
  function showRain() {
    const all = delivered.length, done = all - lettersLeft();
    openPanel('Here comes the rain. The snail is snug in its shell.', done + ' of ' + all + ' letters delivered.', 'Try again', () => startLevel(levelNo));
  }

  /* ---------- Movement ---------- */
  function wish() {
    let sx = 0, sy = 0, dist = Infinity, target = null;
    keys.forEach(k => { sx += KEYMAP[k][0]; sy += KEYMAP[k][1]; });
    if (!sx && !sy && pointer) {
      target = toGarden(pointer.x, pointer.y);
      const s = place(snail.x, snail.y), t = place(target[0], target[1]);
      sx = t[0] - s[0]; sy = t[1] - s[1];
      dist = Math.hypot(sx, sy);
      if (dist < 7) return null;
    }
    const l = Math.hypot(sx, sy);
    if (!l) return null;
    sx /= l; sy /= l;
    const d = place(sx, sy);
    return { sx, sy, x: d[0], y: d[1], dist, target };
  }
  function settle(p) {
    let hit = null;
    for (let k = 0; k < 6; k++) {
      let moved = false;
      for (const c of garden.circles) {
        let dx = p.x - c[0], dy = p.y - c[1], d = Math.hypot(dx, dy);
        const need = c[2] + R;
        if (d < need) {
          if (d < 0.01) { dx = 1; dy = 0; d = 1; }
          p.x = c[0] + dx / d * need; p.y = c[1] + dy / d * need;
          hit = { nx: dx / d, ny: dy / d, round: true, c };
          moved = true;
        }
      }
      for (const b of garden.beds) {
        const cx = Math.max(b[0], Math.min(b[0] + b[2], p.x)), cy = Math.max(b[1], Math.min(b[1] + b[3], p.y));
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
        if (d < R && d > 0.0001) {
          p.x = cx + dx / d * R; p.y = cy + dy / d * R;
          hit = { nx: dx / d, ny: dy / d, round: Math.abs(dx) > 0.5 && Math.abs(dy) > 0.5, c: null };
          moved = true;
        }
      }
      p.x = Math.max(EDGE, Math.min(W - EDGE, p.x));
      p.y = Math.max(EDGE, Math.min(H - EDGE, p.y));
      if (!moved) break;
    }
    return hit;
  }
  function moveSnail(dt) {
    const w = wish();
    snail.moving = !!w;
    snail.touch = Math.max(0, snail.touch - dt);
    if (!w) { snail.tilt *= Math.exp(-8 * dt); return; }
    if (!started) { started = true; hint.hidden = true; }

    const go = Math.min(SPEED[surface(garden, snail.x, snail.y)] * dt, w.dist);
    const p = { x: snail.x + w.x * go, y: snail.y + w.y * go };
    const hit = settle(p);
    // Help the snail glide around round things instead of stopping against them.
    if (hit && hit.round) {
      const into = w.x * hit.nx + w.y * hit.ny;
      const inside = w.target && hit.c && Math.hypot(w.target[0] - hit.c[0], w.target[1] - hit.c[1]) < hit.c[2] + R + 4;
      if (into < -0.1 && !inside) {
        const tx = -hit.ny, ty = hit.nx, along = w.x * tx + w.y * ty;
        if (Math.abs(along) > 0.2 || !snail.touch) snail.side = along < 0 ? -1 : 1;
        snail.touch = 0.25;
        const q = { x: snail.x, y: snail.y }, slide = go * Math.max(0.6, Math.abs(along)) * snail.side;
        q.x += tx * slide; q.y += ty * slide;
        settle(q);
        if (Math.hypot(q.x - snail.x, q.y - snail.y) > go * 0.2) { p.x = q.x; p.y = q.y; }
      }
    }
    snail.x = p.x; snail.y = p.y;

    if (Math.abs(w.sx) > 0.15) snail.face = w.sx < 0 ? -1 : 1;
    snail.tilt += (w.sy * 0.38 - snail.tilt) * (1 - Math.exp(-12 * dt));
    snail.step += dt * 9;
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(last[0] - snail.x, last[1] - snail.y) > 9) {
      trail.push([snail.x, snail.y]);
      if (trail.length > 90) trail.shift();
    }
  }

  function update(dt) {
    now += dt;
    if (mode === 'title') return;
    modeTime += dt;
    fx = fx.filter(f => (f.t += dt) < 1.5);
    snail.faceNow += (snail.face - snail.faceNow) * (1 - Math.exp(-16 * dt));

    if (mode === 'play') {
      moveSnail(dt);
      if (started) clock += dt;
      garden.houses.forEach((h, i) => {
        if (!delivered[i] && Math.hypot(snail.x - h[0], snail.y - h[1]) < REACH) {
          delivered[i] = true;
          fx.push({ house: i, t: 0, x: snail.x, y: snail.y });
          showLetters(true);
          deliverSound();
        }
      });
      showSky();
      if (!lettersLeft()) win();
      else if (clock >= garden.time) { mode = 'rain'; modeTime = 0; snail.moving = false; startRainSound(); }
    } else {
      snail.tilt *= Math.exp(-8 * dt);
      if (mode === 'rain') snail.tuck = Math.min(1, snail.tuck + dt * 1.6);
      if (!panelOpen && modeTime > (mode === 'rain' ? 1.7 : 1.1)) (mode === 'rain' ? showRain : showWin)();
    }
  }

  /* ---------- Fitting the garden to the screen ---------- */
  const view = { w: 0, h: 0, top: 0, dpr: 1, s: 1, ox: 0, oy: 0, turned: false };
  let ground = null;

  const place = (x, y) => view.turned ? [y, x] : [x, y];
  function toScreen(x, y) { const p = place(x, y); return [view.ox + p[0] * view.s, view.oy + p[1] * view.s]; }
  const toGarden = (sx, sy) => place((sx - view.ox) / view.s, (sy - view.oy) / view.s);

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    view.w = w; view.h = h;
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.top = hud.hidden ? 0 : hud.offsetHeight;
    document.documentElement.style.setProperty('--hud', view.top + 'px');
    const cw = Math.round(w * view.dpr), ch = Math.round(h * view.dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const room = h - view.top;
    view.turned = room > w;
    const gw = view.turned ? H : W, gh = view.turned ? W : H;
    view.s = Math.min(w / gw, room / gh);
    view.ox = (w - gw * view.s) / 2;
    view.oy = view.top + (room - gh * view.s) / 2;
    if (garden && mode !== 'title') paintGround();
  }

  /* ---------- Drawing helpers ---------- */
  function randomFrom(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function disc(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function oval(c, x, y, rx, ry, color, turn) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn || 0, 0, 7); c.fill(); }
  function roundBox(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function box(c, x, y, w, h, r, color) { roundBox(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function flower(c, x, y, r, color, heart) {
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + x; disc(c, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.56, color); }
    disc(c, x, y, r * 0.42, heart);
  }
  function bush(c, x, y, r) {
    disc(c, x, y + r * 0.16, r, '#4f7f4b');
    disc(c, x, y, r, '#639656');
    disc(c, x - r * 0.25, y - r * 0.28, r * 0.52, '#77aa63');
  }

  /* ---------- The still part of the garden ---------- */
  function paintGround() {
    ground = ground || document.createElement('canvas');
    ground.width = canvas.width; ground.height = canvas.height;
    const c = ground.getContext('2d'), rnd = randomFrom(71 + levelNo * 13), g = garden;
    const gw = view.turned ? H : W, gh = view.turned ? W : H;
    c.fillStyle = '#7fae6b';
    c.fillRect(0, 0, ground.width, ground.height);
    const k = view.dpr * view.s;
    c.setTransform(k, 0, 0, k, view.ox * view.dpr, view.oy * view.dpr);

    // meadow outside the hedge
    const left = -view.ox / view.s, top = (view.top - view.oy) / view.s;
    const mw = view.w / view.s, mh = (view.h - view.top) / view.s;
    for (let i = 0; i < 260; i++) {
      const x = left + rnd() * mw, y = top + rnd() * mh;
      if (rnd() < 0.3) bush(c, x, y, 16 + rnd() * 24);
      else oval(c, x, y, 12 + rnd() * 26, 5 + rnd() * 9, rnd() < 0.5 ? '#8ab875' : '#76a563');
    }

    // lawn
    box(c, 0, 0, gw, gh, 40, '#b9d98a');
    c.save();
    roundBox(c, 0, 0, gw, gh, 40); c.clip();
    for (let i = 0; i < 90; i++) oval(c, rnd() * gw, rnd() * gh, 30 + rnd() * 60, 14 + rnd() * 26, i % 2 ? 'rgba(212,234,160,.4)' : 'rgba(160,202,116,.3)');
    c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#94bd68';
    for (let i = 0; i < 170; i++) {
      const x = rnd() * gw, y = rnd() * gh;
      c.beginPath(); c.moveTo(x - 4, y - 7); c.lineTo(x, y); c.lineTo(x + 4, y - 8); c.stroke();
    }
    for (let i = 0; i < 34; i++) flower(c, rnd() * gw, rnd() * gh, 5, '#fffdf2', '#f3b93f');

    // tall grass
    g.tall.forEach(t => { const p = place(t[0], t[1]); disc(c, p[0], p[1], t[2], '#8dbb5e'); });
    const blades = [];
    g.tall.forEach(t => {
      const p = place(t[0], t[1]), n = Math.round(t[2] * t[2] / 34);
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283, r = Math.sqrt(rnd()) * t[2];
        blades.push([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, rnd()]);
      }
    });
    blades.sort((a, b) => a[1] - b[1]);
    c.lineWidth = 3.4;
    blades.forEach(b => {
      const h = 15 + b[2] * 13, lean = (b[2] * 7 % 1 - 0.5) * 14;
      c.strokeStyle = ['#5f9440', '#74a84c', '#a3cd6c'][Math.floor(b[2] * 31) % 3];
      c.beginPath(); c.moveTo(b[0], b[1]); c.quadraticCurveTo(b[0], b[1] - h * 0.6, b[0] + lean, b[1] - h); c.stroke();
    });

    // paths
    c.lineJoin = 'round';
    [['#cda671', PATH_HALF * 2 + 6], ['#efd6a5', PATH_HALF * 2 - 4]].forEach(style => {
      c.strokeStyle = style[0]; c.lineWidth = style[1];
      g.paths.forEach(path => {
        c.beginPath();
        path.forEach((q, i) => { const p = place(q[0], q[1]); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
        c.stroke();
      });
    });
    g.paths.forEach(path => path.forEach(q => {
      const p = place(q[0], q[1]);
      for (let i = 0; i < 2; i++) oval(c, p[0] + (rnd() - 0.5) * 42, p[1] + (rnd() - 0.5) * 42, 5 + rnd() * 5, 3.5 + rnd() * 3, rnd() < 0.5 ? '#e0c08a' : '#f9e8c4', rnd() * 3);
    }));

    // puddles
    g.puddles.forEach(group => {
      const spots = group.map(q => { const p = place(q[0], q[1]); return [p[0], p[1], q[2]]; });
      const all = (grow, color, dy) => {
        const m = spots[0], mr = m[2] + grow;
        spots.forEach((q, i) => {
          const r = q[2] + grow;
          disc(c, q[0], q[1] + dy, r, color);
          if (!i) return;
          // fill the notch between two circles, so it reads as water and not as a cloud
          const a = Math.atan2(q[1] - m[1], q[0] - m[0]), b = Math.acos((mr - r) / Math.hypot(q[0] - m[0], q[1] - m[1]));
          c.beginPath();
          c.moveTo(m[0] + Math.cos(a + b) * mr, m[1] + dy + Math.sin(a + b) * mr);
          c.lineTo(q[0] + Math.cos(a + b) * r, q[1] + dy + Math.sin(a + b) * r);
          c.lineTo(q[0] + Math.cos(a - b) * r, q[1] + dy + Math.sin(a - b) * r);
          c.lineTo(m[0] + Math.cos(a - b) * mr, m[1] + dy + Math.sin(a - b) * mr);
          c.fill();
        });
      };
      all(5, '#a58c5e', 0); all(-1, '#5a9cb8', 0); all(-7, '#7fbfd3', 4);
      const m = spots[0], e = spots[1], l = spots[spots.length - 1];
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3;
      [[m, 0.52], [m, 0.26], [l, 0.4]].filter(o => o[0] !== e).forEach(o => { c.beginPath(); c.ellipse(o[0][0], o[0][1] + 4, o[0][2] * o[1], o[0][2] * o[1] * 0.45, 0, 0, 7); c.stroke(); });
      // lily pads
      [[e[0], e[1], 13, 0.6], [e[0] + (e[0] - m[0]) * 0.2 + 10, e[1] - 17, 8, 3.4]].forEach(o => {
        c.fillStyle = '#4f8f5a'; c.beginPath(); c.moveTo(o[0], o[1]); c.arc(o[0], o[1], o[2], o[3], o[3] + 5.6); c.fill();
      });
      flower(c, e[0] - 3, e[1] - 2, 6, '#fff6e5', '#f3b93f');
    });

    // flower beds
    const petals = [['#f28b82', '#ffe08a'], ['#fff6e5', '#f3b93f'], ['#f6b94c', '#a5532a'], ['#b79be0', '#ffe08a']];
    g.beds.forEach((b, n) => {
      const p = place(b[0], b[1]), z = place(b[2], b[3]);
      box(c, p[0] - 1, p[1] + 5, z[0] + 2, z[1] + 2, 20, 'rgba(50,70,40,.28)');
      box(c, p[0], p[1], z[0], z[1], 20, '#9c6b45');
      box(c, p[0] + 6, p[1] + 6, z[0] - 12, z[1] - 12, 15, '#5f4633');
      for (let y = p[1] + 17; y < p[1] + z[1] - 11; y += 15) for (let x = p[0] + 17; x < p[0] + z[0] - 11; x += 16) {
        disc(c, x + rnd() * 5 - 2, y + rnd() * 5 - 2, 9, rnd() < 0.5 ? '#5c9150' : '#6fa65b');
      }
      for (let y = p[1] + 19; y < p[1] + z[1] - 12; y += 21) for (let x = p[0] + 19; x < p[0] + z[0] - 12; x += 23) {
        const f = petals[(n + Math.floor(rnd() * 2)) % 4];
        flower(c, x + rnd() * 6 - 3, y + rnd() * 6 - 3, 8.5, f[0], f[1]);
      }
    });

    // stones
    g.stones.forEach(s => {
      const p = place(s[0], s[1]), r = s[2];
      const turn = rnd() * 6, edge = Array.from({ length: 7 }, () => 1 + rnd() * 0.13);
      const rock = (dx, dy, kx, ky, color) => {
        const at = i => { const a = turn + i * 6.2832 / 7, k = edge[(i + 7) % 7]; return [p[0] + (dx + Math.cos(a) * k * kx) * r, p[1] + (dy + Math.sin(a) * k * ky) * r]; };
        c.fillStyle = color; c.beginPath();
        for (let i = 0; i <= 7; i++) {
          const a = at(i), b = at(i + 1), n = [a[0] * 0.3 + b[0] * 0.7, a[1] * 0.3 + b[1] * 0.7], s1 = [a[0] * 0.7 + b[0] * 0.3, a[1] * 0.7 + b[1] * 0.3];
          if (!i) { c.moveTo(n[0], n[1]); continue; }
          c.quadraticCurveTo(a[0], a[1], s1[0], s1[1]); c.lineTo(n[0], n[1]);
        }
        c.fill();
      };
      rock(0.05, 0.2, 1.04, 0.94, 'rgba(50,70,40,.3)');
      rock(0, 0, 1, 0.98, '#85847b');
      rock(-0.05, -0.16, 0.9, 0.76, '#a8a79b');
      rock(-0.14, -0.3, 0.6, 0.45, '#c4c3b5');
      c.strokeStyle = '#85847b'; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p[0] + r * 0.3, p[1] - r * 0.2); c.lineTo(p[0] + r * 0.18, p[1] + r * 0.08); c.lineTo(p[0] + r * 0.34, p[1] + r * 0.3); c.stroke();
      [[-0.62, 0.52, 0.24], [-0.36, 0.68, 0.28], [-0.05, 0.76, 0.2]].forEach(o => disc(c, p[0] + o[0] * r, p[1] + o[1] * r, o[2] * r, '#7da35c'));
    });
    c.restore();

    // hedge all around
    const hedge = [];
    for (let x = 0; x <= gw; x += 27) hedge.push([x, 0], [x, gh]);
    for (let y = 27; y < gh; y += 27) hedge.push([0, y], [gw, y]);
    hedge.sort((a, b) => a[1] - b[1]);
    hedge.forEach(q => bush(c, q[0], q[1], 19 + rnd() * 5));
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------- Characters ---------- */
  function envelope(c, x, y, w, turn) {
    const h = w * 0.68;
    c.save(); c.translate(x, y); c.rotate(turn || 0);
    box(c, -w / 2, -h / 2, w, h, w * 0.1, '#fffaf0');
    c.strokeStyle = '#b8452f'; c.lineWidth = w * 0.075; c.lineJoin = 'round'; c.lineCap = 'round';
    roundBox(c, -w / 2, -h / 2, w, h, w * 0.1); c.stroke();
    c.beginPath(); c.moveTo(-w * 0.42, -h * 0.36); c.lineTo(0, h * 0.1); c.lineTo(w * 0.42, -h * 0.36); c.stroke();
    c.restore();
  }

  function drawSnail(c, x, y, size, o) {
    const line = '#7b4a30', skin = '#f8d29a', tuck = o.tuck || 0;
    c.save();
    c.translate(x, y);
    oval(c, 0, 22 * size, 42 * size * (1 - tuck * 0.35), 7 * size, 'rgba(40,60,35,.26)');
    const f = o.face < 0 ? Math.min(-0.3, o.face) : Math.max(0.3, o.face);
    c.scale(size * f, size);
    c.rotate(o.tilt || 0);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const wave = o.moving ? Math.sin(o.step) : 0;

    if (tuck < 0.97) {
      c.save();
      c.translate(-8, 22); c.scale((1 + wave * 0.045) * (1 - tuck), 1 - tuck * 0.55); c.translate(8, -22);
      c.strokeStyle = line; c.lineWidth = 3;
      const sway = Math.sin(o.time * 2) * 1.5;
      [[30, -36], [43, -33]].forEach(e => { c.lineWidth = 7; c.beginPath(); c.moveTo(35, -10); c.lineTo(e[0] + sway, e[1]); c.stroke(); });
      [[30, -36], [43, -33]].forEach(e => { c.strokeStyle = skin; c.lineWidth = 3; c.beginPath(); c.moveTo(35, -10); c.lineTo(e[0] + sway, e[1]); c.stroke(); });
      c.strokeStyle = line; c.fillStyle = skin; c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-48, 21);
      c.quadraticCurveTo(-32, 8, -10, 8);
      c.quadraticCurveTo(18, 10, 21, -6);
      c.quadraticCurveTo(24, -21, 37, -20);
      c.quadraticCurveTo(51, -18, 50, -4);
      c.quadraticCurveTo(48, 10, 38, 18);
      c.quadraticCurveTo(34, 23, 24, 23);
      c.lineTo(-44, 23);
      c.quadraticCurveTo(-50, 23, -48, 21);
      c.fill(); c.stroke();
      oval(c, 36, 1, 4.5, 3, '#f0a184');
      c.beginPath(); c.arc(43, -3, 5, 0.3, 2.1); c.lineWidth = 2.4; c.stroke();
      const blink = o.happy || (o.time % 3.7) < 0.13;
      [[30, -36], [43, -33]].forEach(e => {
        const ex = e[0] + sway;
        c.lineWidth = 2.4;
        disc(c, ex, e[1], 7, '#fff');
        c.beginPath(); c.arc(ex, e[1], 7, 0, 7); c.stroke();
        if (blink) { c.beginPath(); c.arc(ex + 0.5, e[1] + 2, 3.4, 3.3, 6.1); c.stroke(); }
        else { disc(c, ex + 2, e[1] + 0.5, 3.3, '#33261f'); disc(c, ex + 3, e[1] - 0.8, 1.1, '#fff'); }
      });
      c.restore();
    }

    // shell
    c.save();
    c.translate(-9, -8 + tuck * 4 + wave);
    c.strokeStyle = line; c.lineWidth = 3;
    disc(c, 0, 0, 27, '#d9705a');
    disc(c, -3, -4, 21, '#e58a70');
    c.beginPath(); c.arc(0, 0, 27, 0, 7); c.stroke();
    c.strokeStyle = '#b04f3c'; c.lineWidth = 4;
    c.beginPath();
    for (let a = 0; a < 12.4; a += 0.25) { const r = 2 + a * 1.55; c.lineTo(Math.cos(a - 0.8) * r - 1, Math.sin(a - 0.8) * r - 2); }
    c.stroke();

    // mailbag
    c.strokeStyle = '#244f63'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(-19, -19); c.quadraticCurveTo(-14, -2, -10, 6); c.moveTo(15, 5); c.quadraticCurveTo(14, -12, 6, -26); c.stroke();
    if (o.letters) { envelope(c, -2, 0, 21, -0.2); if (o.letters > 1) envelope(c, 8, 1, 19, 0.2); }
    c.strokeStyle = '#244f63'; c.lineWidth = 2.6;
    box(c, -14, 4, 32, 23, 6, '#3f8099'); roundBox(c, -14, 4, 32, 23, 6); c.stroke();
    box(c, -14, 4, 32, 10, 5, '#5a9db5'); roundBox(c, -14, 4, 32, 10, 5); c.stroke();
    disc(c, 2, 14, 3, '#ffd873');
    c.restore();
    c.restore();
  }

  const ROOFS = ['#c8553d', '#3f7f8f', '#8b5f91', '#cf8427'], ROOFS_DARK = ['#9e3f2c', '#2d606d', '#6b456f', '#a66516'];
  function drawHouse(c, x, y, size, n, lit) {
    c.save(); c.translate(x, y); c.scale(size, size);
    c.lineJoin = 'round';
    oval(c, 0, 38, 56, 12, 'rgba(40,60,35,.28)');
    box(c, 17, -62, 14, 30, 3, '#a5776a'); box(c, 14, -65, 20, 8, 3, '#8a5f54');
    box(c, -42, -20, 84, 59, 9, '#fbeccb');
    box(c, -42, 29, 84, 10, 5, '#dcc295');
    c.fillStyle = ROOFS[n]; c.strokeStyle = ROOFS_DARK[n]; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-53, -12); c.quadraticCurveTo(-32, -28, -13, -54); c.quadraticCurveTo(0, -66, 13, -54); c.quadraticCurveTo(32, -28, 53, -12); c.quadraticCurveTo(0, -20, -53, -12); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 3; c.lineCap = 'round';
    [[-20, -29], [-2, -31], [16, -29], [-9, -43], [8, -43]].forEach(t => { c.beginPath(); c.arc(t[0], t[1], 6, 0.3, 2.8); c.stroke(); });
    // door
    box(c, -31, 0, 25, 38, 12, ROOFS_DARK[n]); box(c, -28, 3, 19, 35, 9, ROOFS[n]); disc(c, -13, 22, 2.2, '#ffe6a3');
    // window
    box(c, 3, -4, 32, 28, 6, '#8a6244');
    box(c, 6, -1, 26, 22, 4, lit ? '#ffdf6b' : '#5f7f92');
    c.strokeStyle = '#8a6244'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(19, -1); c.lineTo(19, 21); c.moveTo(6, 10); c.lineTo(32, 10); c.stroke();
    box(c, 1, 23, 36, 7, 3, '#6fa65b'); disc(c, 8, 24, 3.5, '#f28b82'); disc(c, 19, 23, 3.5, '#fff6e5'); disc(c, 30, 24, 3.5, '#f28b82');
    c.restore();
  }
  function drawSmoke(c, x, y, size) {
    for (let i = 0; i < 3; i++) {
      const t = (now * 0.35 + i / 3) % 1;
      disc(c, x + (24 + Math.sin(t * 5 + i) * 5) * size, y - (68 + t * 34) * size, (4 + t * 7) * size, 'rgba(255,255,255,' + (0.5 * (1 - t)).toFixed(3) + ')');
    }
  }
  function drawGlow(c, x, y, r, strength) {
    const g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,220,110,' + strength + ')'); g.addColorStop(1, 'rgba(255,205,90,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function drawSign(c, x, y, i) {
    const b = calm ? 0 : Math.sin(now * 2.6 + i * 1.7) * 4;
    c.save(); c.translate(x, y - 93 + b);
    c.fillStyle = '#ffd873'; c.strokeStyle = '#7b4a30'; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-9, 20); c.lineTo(0, 33); c.lineTo(9, 20); c.closePath(); c.fill(); c.stroke();
    roundBox(c, -31, -24, 62, 46, 16); c.fill(); c.stroke();
    envelope(c, 0, -1, 40);
    c.restore();
  }

  /* ---------- Whole pictures ---------- */
  // Shadows of the gathering clouds slide over the garden and deepen as the rain gets near.
  function drawCloudShadows(d) {
    const a = 0.09 * Math.min(1, clock / garden.time * 1.8);
    if (a < 0.005) return;
    ctx.save(); ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = 'rgba(30,48,84,' + a.toFixed(3) + ')';
    const s = Math.max(0.6, Math.min(1.3, view.w / 1000)), span = view.w + 640 * s;
    [[0.1, 0.24, 1], [0.62, 0.72, 1.25], [0.85, 0.12, 0.8]].forEach(q => {
      const k = s * q[2], x = (q[0] * span + (calm ? 0 : now * 13 * q[2])) % span - 320 * s, y = view.top + q[1] * (view.h - view.top);
      ctx.beginPath();
      [[-150, 14, 70], [-70, -34, 92], [40, -20, 104], [140, 16, 74], [-30, 40, 84], [70, 44, 76]].forEach(b => {
        ctx.moveTo(x + (b[0] + b[2]) * k, y + b[1] * k); ctx.arc(x + b[0] * k, y + b[1] * k, b[2] * k, 0, 6.2832);
      });
      ctx.fill();
    });
    ctx.restore();
  }
  function drawGame() {
    const d = view.dpr, k = d * view.s;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ground) ctx.drawImage(ground, 0, 0);
    ctx.setTransform(k, 0, 0, k, view.ox * d, view.oy * d);

    // slime trail: whole ribbons laid over each other, so it fades without beads
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.085)';
    for (let n = 0; n < 5; n++) {
      const from = Math.floor(trail.length * n / 5);
      if (trail.length - from < 2) break;
      ctx.lineWidth = 9 + n * 2;
      ctx.beginPath();
      for (let i = from; i < trail.length; i++) { const a = place(trail[i][0], trail[i][1]); ctx.lineTo(a[0], a[1] + 13); }
      ctx.stroke();
    }

    drawCloudShadows(d);
    const p = Math.min(1, clock / garden.time), dark = Math.pow(p, 1.25) * 0.5;
    const veil = a => {
      ctx.save(); ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.fillStyle = 'rgba(36,50,88,' + a.toFixed(3) + ')'; ctx.fillRect(0, 0, view.w, view.h); ctx.restore();
    };
    veil(dark);

    const homes = garden.houses.map((h, i) => { const q = place(h[0], h[1]); return { x: q[0], y: q[1], i }; });
    homes.forEach(h => {
      if (delivered[h.i] || mode === 'rain') return;
      ctx.strokeStyle = 'rgba(255,240,170,' + (0.6 + (calm ? 0 : Math.sin(now * 2.6) * 0.2)) + ')';
      ctx.lineWidth = 5; ctx.setLineDash([12, 13]);
      ctx.beginPath(); ctx.arc(h.x, h.y, REACH - 14, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    });

    if (pointer && mode === 'play') {
      const t = [(pointer.x - view.ox) / view.s, (pointer.y - view.oy) / view.s];
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(t[0], t[1], 19 + (calm ? 0 : Math.sin(now * 7) * 3), 0, 7); ctx.stroke();
      disc(ctx, t[0], t[1], 5, '#fff');
    }

    const s = place(snail.x, snail.y);
    const hop = mode === 'won' && !calm ? Math.abs(Math.sin(modeTime * 6)) * 12 * Math.max(0, 1 - modeTime / 2.4) : 0;
    const actors = homes.map(h => ({ y: h.y, draw: () => { drawHouse(ctx, h.x, h.y, 1, h.i, delivered[h.i]); if (delivered[h.i]) drawSmoke(ctx, h.x, h.y, 1); } }));
    actors.push({
      y: s[1], draw: () => drawSnail(ctx, s[0], s[1] - 6 - hop, 0.95, {
        face: snail.faceNow, tilt: snail.tilt, moving: snail.moving && mode === 'play', step: snail.step,
        tuck: snail.tuck, time: now, letters: lettersLeft(), happy: mode === 'won'
      })
    });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    veil(dark * 0.3);

    homes.forEach(h => {
      if (delivered[h.i]) drawGlow(ctx, h.x + 19, h.y + 10, 62, 0.45 + p * 0.35);
      else drawSign(ctx, h.x, h.y, h.i);
    });

    // letters on their way through the door
    fx.forEach(f => {
      const h = homes[f.house], a = place(f.x, f.y), t = Math.min(1, f.t / 0.45);
      if (t < 1) envelope(ctx, a[0] + (h.x - 18 - a[0]) * t, a[1] + (h.y + 16 - a[1]) * t - Math.sin(t * 3.14) * 46, 34 * (1 - t * 0.45), t * 6.28);
      const r = Math.max(0, f.t - 0.3) / 1.2;
      if (r > 0 && r < 1) {
        ctx.globalAlpha = Math.min(1, (1 - r) * 2.2);
        ctx.font = '700 32px "Baloo 2", "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 8;
        ctx.strokeStyle = '#23402f'; ctx.fillStyle = '#fff';
        ctx.strokeText('Delivered!', h.x, h.y - 76 - r * 26); ctx.fillText('Delivered!', h.x, h.y - 76 - r * 26);
        ctx.globalAlpha = 1;
      }
    });

    if (mode === 'rain') drawRain(d);
  }

  const drops = Array.from({ length: 110 }, () => [Math.random(), Math.random(), 0.7 + Math.random() * 0.6]);
  function drawRain(d) {
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const show = Math.min(1, modeTime / 1.2), speed = calm ? 0.25 : 0.75;
    ctx.lineCap = 'round'; ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(214,234,247,' + (0.6 * show).toFixed(3) + ')';
    ctx.beginPath();
    drops.forEach(r => {
      const fall = (r[1] + modeTime * speed * r[2]) % 1, y = view.top - 20 + fall * (view.h - view.top + 40), x = r[0] * (view.w + 60) - fall * 40;
      ctx.moveTo(x, y); ctx.lineTo(x - 2.5, y + 17 * r[2]);
    });
    ctx.stroke();
    ctx.lineWidth = 1.5;
    drops.forEach((r, i) => {
      if (i % 3) return;
      const t = (r[1] + modeTime * 0.9) % 1;
      ctx.strokeStyle = 'rgba(214,234,247,' + (0.55 * show * (1 - t)).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(r[0] * view.w, view.top + ((r[1] * 7.3 + r[2]) % 1) * (view.h - view.top), 2 + t * 12, 1 + t * 5, 0, 0, 7); ctx.stroke();
    });
  }

  function puff(c, x, y, s) {
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.beginPath(); c.arc(x - 34 * s, y, 20 * s, 0, 7); c.arc(x - 6 * s, y - 14 * s, 28 * s, 0, 7); c.arc(x + 28 * s, y - 2 * s, 22 * s, 0, 7); c.fill();
    box(c, x - 54 * s, y, 104 * s, 20 * s, 10 * s, 'rgba(255,255,255,.85)');
  }
  function drawTitle() {
    const w = view.w, h = view.h, d = view.dpr, wide = w > h;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#cfe8ea'); sky.addColorStop(0.7, '#fdf0cf');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

    let floor, size, sx;
    if (wide) {
      size = Math.min(w * 0.31 / 100, h * 0.5 / 80); sx = w * 0.7; floor = h * 0.86;
    } else {
      const text = $('titleText').getBoundingClientRect().bottom, room = Math.max(120, h - text);
      size = Math.min(w * 0.62 / 100, room * 0.5 / 80); sx = w * 0.4; floor = h - Math.max(26, room * 0.16);
    }
    const drift = calm ? 0 : Math.sin(now * 0.15) * 20;
    if (wide) {
      disc(ctx, w * 0.9, h * 0.17, Math.min(w, h) * 0.075, '#ffd873');
      puff(ctx, w * 0.66 + drift, h * 0.16, size * 0.36);
      puff(ctx, w * 0.93 - drift, h * 0.31, size * 0.25);
    }
    const hill = (y, rise, shift, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
      for (let i = 0; i <= 40; i++) { const x = i / 40; ctx.lineTo(x * w, y - Math.sin(x * 3.6 + shift) * rise); }
      ctx.lineTo(w, h); ctx.fill();
    };
    hill(floor - 34 * size, 13 * size, 4.4, '#d6e8b0');
    // the cottage waits on the far hill, with a path winding down to the snail
    const hx = wide ? w * 0.92 : w * 0.84, hs = size * 0.42, hy = floor - 52 * size;
    hill(floor - 13 * size, 8 * size, 3.6, '#c3dd97');
    const px = hx - 19 * hs, py = hy + 37 * hs, end = floor - 7 * size;
    ctx.fillStyle = '#efd6a5'; ctx.beginPath();
    ctx.moveTo(px - 10 * hs, py);
    ctx.bezierCurveTo(px - 14 * hs, py + 11 * size, px + 24 * hs, py + 9 * size, px - 14 * hs, end);
    ctx.lineTo(px + 40 * hs, end);
    ctx.bezierCurveTo(px + 56 * hs, py + 9 * size, px + 8 * hs, py + 9 * size, px + 10 * hs, py);
    ctx.fill();
    bush(ctx, hx - 52 * hs, hy + 30 * hs, 14 * hs); bush(ctx, hx + 50 * hs, hy + 28 * hs, 18 * hs);
    drawGlow(ctx, hx + 19 * hs, hy + 10 * hs, 60 * hs, 0.5);
    drawHouse(ctx, hx, hy, hs, 1, true);
    drawSmoke(ctx, hx, hy, hs);
    // the lane under the snail
    ctx.fillStyle = '#efd6a5'; ctx.beginPath();
    if (wide) { ctx.moveTo(w * 0.52, h); ctx.quadraticCurveTo(w * 0.6, floor - size * 5, w, floor - size * 8); }
    else { ctx.moveTo(0, h); ctx.lineTo(0, floor - size * 2); ctx.quadraticCurveTo(w * 0.6, floor - size * 7, w, floor - size * 8); }
    ctx.lineTo(w, h); ctx.fill();
    const creep = calm ? 0 : Math.sin(now * 0.4) * 5 * size;
    drawSnail(ctx, sx + creep, floor - 14 * size, size, { face: 1, tilt: 0, moving: !calm, step: now * 4, time: now, letters: 3 });

    // grass and flowers close to us
    const rnd = randomFrom(9), g = size * (wide ? 1 : 1.2);
    ctx.lineCap = 'round';
    for (let x = 0; x < w + g * 3; x += g * 1.7) {
      const tall = (4 + rnd() * 6) * g * (0.55 + 0.45 * Math.abs(Math.cos(x / w * 4.4))), lean = (rnd() - 0.5) * 5 * g + (calm ? 0 : Math.sin(now * 1.3 + x * 0.01) * g * 0.7);
      ctx.strokeStyle = ['#5f9440', '#74a84c', '#8fbf5c'][Math.floor(rnd() * 3)]; ctx.lineWidth = g * 1.1;
      ctx.beginPath(); ctx.moveTo(x, h + g); ctx.quadraticCurveTo(x, h - tall * 0.6, x + lean, h - tall); ctx.stroke();
    }
    [[0.03, 9, '#f28b82'], [0.09, 6, '#fff6e5'], [0.33, 6, '#f6b94c'], [0.4, 8, '#fff6e5'], [0.9, 7, '#f6b94c'], [0.96, 10, '#f28b82']].forEach(f => flower(ctx, f[0] * w, h - f[1] * g, 2.5 * g, f[2], f[2] === '#f6b94c' ? '#a5532a' : '#ffd873'));
  }

  /* ---------- Main loop ---------- */
  let last = 0;
  function frame(t) {
    const dt = last ? Math.min(0.05, Math.max(0, (t - last) / 1000)) : 0;
    last = t;
    if (!document.hidden) {
      update(dt);
      if (mode === 'title') drawTitle(); else drawGame();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Controls ---------- */
  const keyName = e => KEYMAP[e.code] ? e.code : (KEYMAP[e.key] ? e.key : null);
  window.addEventListener('keydown', e => {
    const k = keyName(e);
    if (!k || mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(k);
  });
  window.addEventListener('keyup', e => { const k = keyName(e); if (k) keys.delete(k); });

  const spot = e => { const r = canvas.getBoundingClientRect(); return { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    pointer = spot(e);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* still works */ }
  });
  canvas.addEventListener('pointermove', e => { if (pointer && pointer.id === e.pointerId) pointer = spot(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => canvas.addEventListener(n, e => { if (pointer && pointer.id === e.pointerId) pointer = null; }));
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function letGo() { keys.clear(); pointer = null; }
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => {
    letGo();
    last = 0;
    if (!audio) return;
    (document.hidden ? audio.suspend() : audio.resume()).catch(() => {});
  });

  $('startBtn').addEventListener('click', () => startLevel(0));
  $('restartBtn').addEventListener('click', () => startLevel(levelNo));
  $('panelBtn').addEventListener('click', () => { if (panelAction) panelAction(); });
  $('soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    save('sound', soundOn);
    wakeAudio();
    if (master) master.gain.value = soundOn ? 1 : 0;
    showSound();
    if (soundOn) note(659, 0, 0.3, 0.12);
  });

  window.addEventListener('resize', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  showSound();
  layout();
  requestAnimationFrame(frame);
})();
