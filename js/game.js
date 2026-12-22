/**
 * GravityX — Cute, colorful one-tap gravity-flip arcade game
 * Built for YouTube Playables certification (responsive, zero external assets, instant play).
 */
(function (global) {
  'use strict';

  const YTSDK = global.YTSDK;
  const Sound = global.SoundEngine;
  const Skins = global.GRAVITYX_SKINS;

  // ---- World Constants ----
  const WORLD_H = 600;
  const RAIL_H = 52;
  const LANE_TOP = RAIL_H;
  const LANE_BOTTOM = WORLD_H - RAIL_H; // 548
  const PLAYER_VISUAL_R = 24;
  const PLAYER_HIT_R = 16.5; // Forgiving arcade hitbox
  const GRAVITY = 2750;
  const FLIP_IMPULSE = 210;
  const MAX_VY = 920;
  const BASE_SPEED = 320;
  const MAX_SPEED = 590;
  const NEAR_MISS_PAD = 46;
  const COMBO_DURATION = 4.5;

  // ---- Joyful Sky Biomes ----
  const BIOMES = [
    {
      name: 'CLOUD CANDY',
      skyTop: [108, 198, 255],
      skyMid: [186, 228, 255],
      skyBot: [255, 221, 236],
      cloud: [255, 255, 255],
      cloudShade: [223, 236, 255],
      railTop: '#ff7aa2',
      railBot: '#7c6cf0',
      pillarA: '#ff8fab',
      pillarB: '#fb6f92',
      pillarCap: '#ffe5ec',
      hillFar: 'rgba(167, 139, 250, 0.25)',
      hillNear: 'rgba(244, 114, 182, 0.22)',
      planet: '#fde68a',
      planetRing: '#f9a8d4',
    },
    {
      name: 'MINT BREEZE',
      skyTop: [78, 205, 196],
      skyMid: [168, 240, 230],
      skyBot: [224, 242, 254],
      cloud: [255, 255, 255],
      cloudShade: [204, 245, 238],
      railTop: '#34d399',
      railBot: '#0ea5e9',
      pillarA: '#38bdf8',
      pillarB: '#0284c7',
      pillarCap: '#e0f2fe',
      hillFar: 'rgba(56, 189, 248, 0.22)',
      hillNear: 'rgba(52, 211, 153, 0.22)',
      planet: '#fbcfe8',
      planetRing: '#7dd3fc',
    },
    {
      name: 'HONEY SUNSET',
      skyTop: [255, 154, 139],
      skyMid: [255, 206, 158],
      skyBot: [255, 243, 196],
      cloud: [255, 251, 242],
      cloudShade: [255, 224, 194],
      railTop: '#fb923c',
      railBot: '#f43f5e',
      pillarA: '#a78bfa',
      pillarB: '#7c3aed',
      pillarCap: '#f3e8ff',
      hillFar: 'rgba(251, 146, 60, 0.24)',
      hillNear: 'rgba(244, 63, 94, 0.18)',
      planet: '#a5f3fc',
      planetRing: '#fef08a',
    },
    {
      name: 'STARLIGHT POP',
      skyTop: [109, 93, 252],
      skyMid: [176, 132, 255],
      skyBot: [255, 168, 222],
      cloud: [255, 242, 255],
      cloudShade: [224, 204, 255],
      railTop: '#fde047',
      railBot: '#ec4899',
      pillarA: '#2dd4bf',
      pillarB: '#0d9488',
      pillarCap: '#ccfbf1',
      hillFar: 'rgba(236, 72, 153, 0.22)',
      hillNear: 'rgba(253, 224, 71, 0.18)',
      planet: '#fef08a',
      planetRing: '#67e8f9',
    },
  ];

  // ---- Save Data Defaults ----
  const DEFAULT_SAVE = {
    bestScore: 0,
    totalStars: 0,
    unlockedSkins: ['pip'],
    selectedSkin: 'pip',
    bgmEnabled: true,
    sfxEnabled: true,
    bgmVolume: 0.72,
    sfxVolume: 0.85,
    hapticsEnabled: true,
  };

  // ---- DOM References ----
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    hud: document.getElementById('hud'),
    hudScore: document.getElementById('hudScore'),
    hudStars: document.getElementById('hudStars'),
    hudCombo: document.getElementById('hudCombo'),
    hudComboText: document.getElementById('hudComboText'),
    zoneBadge: document.getElementById('zoneBadge'),
    tapHint: document.getElementById('tapHint'),

    screenTitle: document.getElementById('screenTitle'),
    titleStars: document.getElementById('titleStars'),
    titleBest: document.getElementById('titleBest'),
    titleBestChip: document.getElementById('titleBestChip'),

    screenPause: document.getElementById('screenPause'),
    pauseScore: document.getElementById('pauseScore'),
    pauseBest: document.getElementById('pauseBest'),

    screenGameOver: document.getElementById('screenGameOver'),
    newBestBadge: document.getElementById('newBestBadge'),
    goScore: document.getElementById('goScore'),
    goBest: document.getElementById('goBest'),
    goStars: document.getElementById('goStars'),
    goNearMiss: document.getElementById('goNearMiss'),

    screenSkins: document.getElementById('screenSkins'),
    skinsStars: document.getElementById('skinsStars'),
    skinsGrid: document.getElementById('skinsGrid'),

    screenSettings: document.getElementById('screenSettings'),
    toggleBgm: document.getElementById('toggleBgm'),
    toggleSfx: document.getElementById('toggleSfx'),
    sliderBgm: document.getElementById('sliderBgm'),
    sliderSfx: document.getElementById('sliderSfx'),
    toggleHaptics: document.getElementById('toggleHaptics'),
    ytAudioNotice: document.getElementById('ytAudioNotice'),

    btnPlay: document.getElementById('btnPlay'),
    btnSkins: document.getElementById('btnSkins'),
    btnSettings: document.getElementById('btnSettings'),
    btnPause: document.getElementById('btnPause'),
    btnResume: document.getElementById('btnResume'),
    btnPauseRestart: document.getElementById('btnPauseRestart'),
    btnPauseHome: document.getElementById('btnPauseHome'),
    btnRetry: document.getElementById('btnRetry'),
    btnGoSkins: document.getElementById('btnGoSkins'),
    btnGoHome: document.getElementById('btnGoHome'),
    btnSkinsClose: document.getElementById('btnSkinsClose'),
    btnSettingsClose: document.getElementById('btnSettingsClose'),
  };

  // ---- Runtime State ----
  let saveData = Object.assign({}, DEFAULT_SAVE);
  let state = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
  let hostPaused = false;
  let activeModal = null; // null | 'skins' | 'settings'
  let modalReturnState = 'title';

  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;
  let worldScale = 1;
  let worldOffsetY = 0;
  let visibleWorldW = 1000;
  let playerScreenAnchorX = 220;

  let lastTime = 0;
  let animTime = 0;
  let hitStopTimer = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let zoomPunch = 0;

  // World entities
  let distance = 0;
  let speed = BASE_SPEED;
  let score = 0;
  let runStars = 0;
  let nearMissCount = 0;
  let combo = 1;
  let comboTimer = 0;
  let zoneIndex = 0;
  let biomeBlend = 0;
  let zoneBadgeTimer = 0;
  let tapHintTimer = 0;
  let hasFlippedThisRun = false;
  let nextSpawnX = 650;
  let lastPattern = -1;
  let patternCount = 0;
  let newBestTriggered = false;
  let railScroll = 0;
  let deathTimer = 0;
  let gameOverShowQueued = false;

  const player = {
    x: 0,
    y: LANE_BOTTOM - PLAYER_VISUAL_R,
    vy: 0,
    gravityDir: 1, // 1 = down, -1 = up
    grounded: true,
    scaleX: 1,
    scaleY: 1,
    rot: 0,
    blinkTimer: 2.4,
    isBlinking: false,
    mood: 'happy', // 'happy' | 'wow' | 'dizzy' | 'fever'
    moodTimer: 0,
    shield: false,
    invulnTimer: 0,
    trail: [],
    flipCooldown: 0,
    aiCooldown: 0,
  };

  let obstacles = [];
  let stars = [];
  let pickups = [];
  let rings = [];
  let particles = [];
  let popups = [];
  let shockwaves = [];
  let clouds = [];
  let bgStars = [];
  let planets = [];

  // ---- Utilities ----
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    return `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function vibrate(pattern) {
    if (!saveData.hapticsEnabled) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  }

  function roundedRectPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy <= cr * cr;
  }

  // ---- Resize Handling (Preserves state across any aspect ratio) ----
  function resize() {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(300, rect.width || global.innerWidth);
    viewH = Math.max(300, rect.height || global.innerHeight);
    dpr = Math.min(global.devicePixelRatio || 1, 2.5);

    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ensure full corridor fits vertically AND plenty of forward sightline on narrow portrait screens
    const scaleByH = viewH / 710;
    const scaleByW = viewW / 540;
    worldScale = Math.max(0.45, Math.min(scaleByH, scaleByW));

    visibleWorldW = viewW / worldScale;
    const corridorPixelH = WORLD_H * worldScale;
    worldOffsetY = (viewH - corridorPixelH) / 2;

    // Give generous lookahead on every screen
    playerScreenAnchorX = clamp(visibleWorldW * 0.24, 105, 250);
  }

  // ---- Decorative Background Generation ----
  function initBackdrop() {
    clouds = [];
    for (let i = 0; i < 12; i++) {
      clouds.push({
        x: Math.random() * 1800,
        y: randRange(-140, WORLD_H + 140),
        scale: randRange(0.55, 1.35),
        speed: randRange(18, 52),
        layer: Math.random() > 0.5 ? 1 : 0,
      });
    }

    bgStars = [];
    for (let i = 0; i < 42; i++) {
      bgStars.push({
        x: Math.random() * 1800,
        y: randRange(-180, WORLD_H + 180),
        size: randRange(2, 6),
        phase: Math.random() * Math.PI * 2,
        speed: randRange(8, 22),
      });
    }

    planets = [
      { x: 320, y: 150, r: 44, speed: 12, ringed: true },
      { x: 960, y: 410, r: 30, speed: 16, ringed: false },
      { x: 1480, y: 190, r: 22, speed: 10, ringed: true },
    ];
  }

  // ---- Reset Run ----
  function resetWorld(forTitle = false) {
    distance = 0;
    speed = forTitle ? 295 : BASE_SPEED;
    score = 0;
    runStars = 0;
    nearMissCount = 0;
    combo = 1;
    comboTimer = 0;
    zoneIndex = 0;
    biomeBlend = 0;
    zoneBadgeTimer = 0;
    tapHintTimer = forTitle ? 0 : 2.8;
    hasFlippedThisRun = false;
    nextSpawnX = forTitle ? 560 : 620;
    lastPattern = -1;
    patternCount = 0;
    newBestTriggered = false;
    deathTimer = 0;
    gameOverShowQueued = false;

    hitStopTimer = 0;
    shakeTime = 0;
    zoomPunch = 0;

    player.x = 0;
    player.y = LANE_BOTTOM - PLAYER_VISUAL_R;
    player.vy = 0;
    player.gravityDir = 1;
    player.grounded = true;
    player.scaleX = 1;
    player.scaleY = 1;
    player.rot = 0;
    player.mood = 'happy';
    player.moodTimer = 0;
    player.shield = false;
    player.invulnTimer = 0;
    player.trail = [];
    player.flipCooldown = 0;
    player.aiCooldown = 0;

    obstacles = [];
    stars = [];
    pickups = [];
    rings = [];
    particles = [];
    popups = [];
    shockwaves = [];

    Sound.setFever(false);
    updateHUD();
  }

  // ---- Spawning Fair, Exciting Patterns ----
  function spawnStarLine(startX, yFn, count, stepX) {
    for (let i = 0; i < count; i++) {
      stars.push({
        x: startX + i * stepX,
        y: clamp(yFn(i, count), LANE_TOP + 42, LANE_BOTTOM - 42),
        r: 14,
        collected: false,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnPattern() {
    const difficulty = clamp(score / 400, 0, 1);
    const x = nextSpawnX;

    // Pick a varied pattern
    let pool = [0, 1, 2, 3];
    if (score >= 45 || state === 'title') pool.push(4);
    if (score >= 95 || state === 'title') pool.push(5);
    let choice = pool[Math.floor(Math.random() * pool.length)];
    if (choice === lastPattern && pool.length > 1) {
      choice = pool[(pool.indexOf(choice) + 1) % pool.length];
    }
    lastPattern = choice;
    patternCount++;

    const spacingBase = lerp(420, 315, difficulty);
    const jitter = randRange(-25, 35);

    if (choice === 0) {
      // Single candy pillar (top or bottom) + inviting star arc on opposite side
      const fromTop = Math.random() > 0.5;
      const w = randRange(58, 74);
      const h = randRange(155, lerp(215, 250, difficulty));
      obstacles.push({
        kind: 'pillar',
        x,
        y: fromTop ? LANE_TOP : LANE_BOTTOM - h,
        w,
        h,
        fromTop,
        nearMissed: false,
        passed: false,
      });
      const safeY = fromTop ? LANE_BOTTOM - 72 : LANE_TOP + 72;
      spawnStarLine(x - 60, (i) => safeY + (fromTop ? -Math.sin(i * 0.8) * 32 : Math.sin(i * 0.8) * 32), 4, 48);
      nextSpawnX = x + spacingBase * 0.92 + jitter;
    } else if (choice === 1) {
      // Alternating slalom (classic GravityX flow!)
      const startTop = Math.random() > 0.5;
      const w = 60;
      const h1 = randRange(155, 210);
      const h2 = randRange(155, 210);
      const gapX = lerp(285, 225, difficulty);

      obstacles.push({
        kind: 'pillar',
        x,
        y: startTop ? LANE_TOP : LANE_BOTTOM - h1,
        w,
        h: h1,
        fromTop: startTop,
        nearMissed: false,
        passed: false,
      });
      obstacles.push({
        kind: 'pillar',
        x: x + gapX,
        y: !startTop ? LANE_TOP : LANE_BOTTOM - h2,
        w,
        h: h2,
        fromTop: !startTop,
        nearMissed: false,
        passed: false,
      });

      // Diagonal star ribbon showing the smooth flip line
      const yStart = startTop ? LANE_BOTTOM - 78 : LANE_TOP + 78;
      const yEnd = startTop ? LANE_TOP + 78 : LANE_BOTTOM - 78;
      spawnStarLine(x + 25, (i, n) => lerp(yStart, yEnd, i / (n - 1)), 5, gapX / 4);
      nextSpawnX = x + gapX + spacingBase * 0.98 + jitter;
    } else if (choice === 2) {
      // Spinning cute macaron/star bumper floating mid-lane
      const r = randRange(36, 44);
      const cy = randRange(LANE_TOP + 165, LANE_BOTTOM - 165);
      obstacles.push({
        kind: 'bumper',
        x: x + r,
        y: cy,
        r,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * randRange(1.4, 2.4),
        nearMissed: false,
        passed: false,
      });
      // Stars above AND below so players pick their style
      const goHigh = Math.random() > 0.5;
      const starY = goHigh ? LANE_TOP + 62 : LANE_BOTTOM - 62;
      spawnStarLine(x - 35, () => starY, 3, 52);
      nextSpawnX = x + spacingBase * 0.88 + jitter;
    } else if (choice === 3) {
      // Twin candy gate with generous middle gap + bonus Rainbow Boost Ring!
      const gapSize = lerp(220, 178, difficulty);
      const centerMin = LANE_TOP + 95 + gapSize / 2;
      const centerMax = LANE_BOTTOM - 95 - gapSize / 2;
      const gapCenter = randRange(centerMin, centerMax);
      const w = 64;
      const topH = gapCenter - gapSize / 2 - LANE_TOP;
      const botY = gapCenter + gapSize / 2;
      const botH = LANE_BOTTOM - botY;

      obstacles.push({
        kind: 'pillar',
        x,
        y: LANE_TOP,
        w,
        h: topH,
        fromTop: true,
        nearMissed: false,
        passed: false,
      });
      obstacles.push({
        kind: 'pillar',
        x,
        y: botY,
        w,
        h: botH,
        fromTop: false,
        nearMissed: false,
        passed: false,
      });

      if (Math.random() < 0.72) {
        rings.push({
          x: x + w / 2,
          y: gapCenter,
          ry: 46,
          rx: 18,
          collected: false,
          phase: Math.random() * Math.PI * 2,
        });
      } else {
        spawnStarLine(x - 20, () => gapCenter, 3, 50);
      }
      nextSpawnX = x + spacingBase * 1.05 + jitter;
    } else if (choice === 4) {
      // Floating jelly block with gentle rounded corners
      const w = randRange(82, 118);
      const h = randRange(66, 86);
      const cy = randRange(LANE_TOP + 150, LANE_BOTTOM - 150);
      obstacles.push({
        kind: 'jelly',
        x,
        y: cy - h / 2,
        baseY: cy - h / 2,
        w,
        h,
        amp: 0,
        phase: 0,
        nearMissed: false,
        passed: false,
      });
      spawnStarLine(x, () => (cy > WORLD_H / 2 ? LANE_TOP + 68 : LANE_BOTTOM - 68), 3, 44);
      nextSpawnX = x + spacingBase * 0.9 + jitter;
    } else {
      // Moving bobbing jelly block (telegraphed dotted vertical track!)
      const w = 74;
      const h = 76;
      const amp = randRange(70, 108);
      const midY = WORLD_H / 2 - h / 2;
      obstacles.push({
        kind: 'jelly',
        x,
        y: midY,
        baseY: midY,
        w,
        h,
        amp,
        freq: randRange(1.5, 2.2),
        phase: Math.random() * Math.PI * 2,
        nearMissed: false,
        passed: false,
      });
      nextSpawnX = x + spacingBase * 1.0 + jitter;
    }

    // Occasionally spawn a cute bubble shield pickup (every ~8 patterns when player lacks one)
    if (
      state === 'playing' &&
      !player.shield &&
      patternCount >= 5 &&
      Math.random() < 0.14
    ) {
      pickups.push({
        kind: 'shield',
        x: x + spacingBase * 0.45,
        y: randRange(LANE_TOP + 100, LANE_BOTTOM - 100),
        r: 20,
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
    }
  }

  // ---- Particle / FX Helpers ----
  function spawnBurst(x, y, colors, count, speedMin, speedMax, sizeMin = 4, sizeMax = 9) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + randRange(-0.28, 0.28);
      const spd = randRange(speedMin, speedMax);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: randRange(0.28, 0.58),
        maxLife: 0.58,
        size: randRange(sizeMin, sizeMax),
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'star' : 'circle',
        rot: Math.random() * Math.PI * 2,
        rotSpeed: randRange(-6, 6),
        gravity: 220,
      });
    }
  }

  function spawnConfetti(x, y, count = 24) {
    const palette = ['#fde047', '#ff7aa2', '#38bdf8', '#34d399', '#c084fc', '#fb923c'];
    for (let i = 0; i < count; i++) {
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(120, 400);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        life: randRange(0.55, 1.0),
        maxLife: 1.0,
        size: randRange(6, 11),
        color: palette[i % palette.length],
        shape: 'rect',
        rot: Math.random() * Math.PI * 2,
        rotSpeed: randRange(-10, 10),
        gravity: 480,
      });
    }
  }

  function spawnPopup(x, y, text, color = '#fff', size = 26) {
    const safeY = clamp(y, LANE_TOP + 30, LANE_BOTTOM - 30);
    popups.push({
      x,
      y: safeY,
      text,
      color,
      size,
      life: 0.82,
      maxLife: 0.82,
    });
  }

  function spawnShockwave(x, y, color, maxR = 82) {
    shockwaves.push({
      x,
      y,
      r: 12,
      maxR,
      color,
      life: 0.36,
      maxLife: 0.36,
    });
  }

  function addShake(mag, dur = 0.16) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  // ---- Player Actions ----
  function flipGravity(fromAI = false) {
    if (player.flipCooldown > 0) return;
    player.gravityDir *= -1;
    player.grounded = false;
    player.vy = player.gravityDir * FLIP_IMPULSE;
    player.scaleX = 0.74;
    player.scaleY = 1.3;
    player.flipCooldown = 0.06;

    const skin = Skins.getById(saveData.selectedSkin);
    spawnBurst(player.x, player.y, [skin.belly, '#ffffff', skin.accent], 7, 60, 180, 4, 8);

    if (!fromAI) {
      hasFlippedThisRun = true;
      tapHintTimer = 0;
      dom.tapHint.classList.add('hidden');
      Sound.flip(player.gravityDir === 1);
      vibrate(12);
    }
  }

  function triggerNearMiss(ox, oy) {
    if (state !== 'playing') return;
    nearMissCount++;
    const prevCombo = combo;
    combo = Math.min(5, combo + 1);
    comboTimer = COMBO_DURATION;

    const bonus = 15 * combo;
    score += bonus;

    const labels = ['CLOSE!', 'SWOOSH!', 'WOW!', 'AMAZING!', 'FEVER!'];
    const label = combo >= 5 ? 'FEVER! +' + bonus : `${labels[Math.min(labels.length - 1, combo - 1)]} +${bonus}`;
    const color = combo >= 5 ? '#fde047' : '#ffffff';

    spawnPopup(ox, oy - 34, label, color, combo >= 5 ? 30 : 25);
    spawnShockwave(player.x, player.y, combo >= 5 ? '#fde047' : '#ffffff', 72);
    spawnBurst(player.x, player.y, ['#fde047', '#ffffff', '#ff8fab'], 10, 90, 260, 4, 8);

    player.mood = combo >= 5 ? 'fever' : 'wow';
    player.moodTimer = 0.65;
    hitStopTimer = 0.022;
    zoomPunch = 0.022;

    Sound.setMusicState({ mode: 'playing', combo, zoneIndex });
    if (combo >= 5 && prevCombo < 5) {
      Sound.feverStart();
    } else {
      Sound.nearMiss(combo);
    }
    vibrate(18);
    updateHUD();
  }

  function triggerCrash() {
    if (player.invulnTimer > 0) return;

    if (player.shield) {
      player.shield = false;
      player.invulnTimer = 1.15;
      player.vy = -player.gravityDir * 240;
      player.gravityDir *= -1;
      spawnShockwave(player.x, player.y, '#67e8f9', 110);
      spawnBurst(player.x, player.y, ['#67e8f9', '#e0f2fe', '#ffffff'], 18, 120, 340, 5, 10);
      spawnPopup(player.x, player.y - 40, 'SAVED!', '#a5f3fc', 30);
      addShake(9, 0.22);
      Sound.shieldPop();
      vibrate([25, 30, 25]);
      return;
    }

    // Real bonk!
    state = 'gameover';
    deathTimer = 0;
    gameOverShowQueued = true;
    player.mood = 'dizzy';
    player.moodTimer = 99;
    player.scaleX = 1.38;
    player.scaleY = 0.64;

    addShake(14, 0.34);
    hitStopTimer = 0.055;
    spawnShockwave(player.x, player.y, '#fb7185', 105);
    spawnBurst(player.x, player.y, ['#fde047', '#ff7aa2', '#ffffff', '#38bdf8'], 24, 110, 390, 5, 12);

    Sound.setMusicState({ mode: 'gameover', combo: 1, zoneIndex });
    Sound.bonk();
    vibrate([45, 30, 60]);

    // Persist score & stars
    const finalScore = Math.floor(score);
    saveData.totalStars += runStars;
    const isNewBest = finalScore > saveData.bestScore;
    if (isNewBest) {
      saveData.bestScore = finalScore;
      newBestTriggered = true;
    }
    YTSDK.saveData(saveData);
    YTSDK.sendScore(finalScore);

    if (isNewBest && finalScore > 0) {
      setTimeout(() => {
        if (state === 'gameover') {
          Sound.newBest();
          spawnConfetti(player.x, player.y - 40, 32);
        }
      }, 280);
    }

    updateTitleStats();
  }

  // ---- Simple Attract-Mode AI for Title Screen ----
  function runTitleAutopilot(dt) {
    player.aiCooldown = Math.max(0, player.aiCooldown - dt);
    if (player.aiCooldown > 0) return;

    const lookAhead = 210;
    const dangerY = player.y;

    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      const ox = ob.kind === 'bumper' ? ob.x : ob.x + ob.w / 2;
      const dist = ox - player.x;
      if (dist < -10 || dist > lookAhead) continue;

      if (ob.kind === 'bumper') {
        if (Math.abs(dangerY - ob.y) < ob.r + 54) {
          flipGravity(true);
          player.aiCooldown = 0.28;
          return;
        }
      } else {
        if (dangerY + 34 > ob.y && dangerY - 34 < ob.y + ob.h) {
          flipGravity(true);
          player.aiCooldown = 0.3;
          return;
        }
      }
    }
  }

  // ---- Simulation Step ----
  function update(dt) {
    animTime += dt;

    // Gentle cloud/star drift even on pause? No, freeze world while paused!
    if (state === 'paused' || hostPaused) return;

    if (hitStopTimer > 0) {
      hitStopTimer -= dt;
      return;
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }
    zoomPunch = lerp(zoomPunch, 0, Math.min(1, dt * 10));

    // Advance death animation briefly before showing modal
    if (state === 'gameover') {
      deathTimer += dt;
      player.scaleX = lerp(player.scaleX, 1, dt * 6);
      player.scaleY = lerp(player.scaleY, 1, dt * 6);
      updateParticles(dt);
      if (gameOverShowQueued && deathTimer >= 0.42) {
        gameOverShowQueued = false;
        showGameOverModal();
      }
      return;
    }

    // Active play or Title attract mode
    const isPlaying = state === 'playing';
    if (isPlaying) {
      speed = clamp(BASE_SPEED + score * 0.45, BASE_SPEED, MAX_SPEED);
      const comboBoost = combo >= 5 ? 1.08 : 1;
      const dx = speed * comboBoost * dt;
      distance += dx;
      player.x += dx;
      railScroll += dx;

      score += dx * 0.032 * (combo >= 5 ? 1.5 : 1);

      // New best live pop!
      if (!newBestTriggered && saveData.bestScore > 0 && Math.floor(score) > saveData.bestScore) {
        newBestTriggered = true;
        spawnPopup(player.x, player.y - 52, 'NEW BEST!', '#fde047', 30);
        spawnConfetti(player.x, player.y, 18);
        Sound.newBest();
      }

      // Biome shift every 220 points
      const targetZone = Math.floor(score / 220) % BIOMES.length;
      if (targetZone !== zoneIndex) {
        zoneIndex = targetZone;
        zoneBadgeTimer = 2.0;
        dom.zoneBadge.textContent = BIOMES[zoneIndex].name;
        dom.zoneBadge.classList.remove('hidden');
        Sound.setMusicState({ mode: 'playing', combo, zoneIndex });
        Sound.zoneUp();
      }
      if (zoneBadgeTimer > 0) {
        zoneBadgeTimer -= dt;
        if (zoneBadgeTimer <= 0) dom.zoneBadge.classList.add('hidden');
      }

      if (tapHintTimer > 0) {
        tapHintTimer -= dt;
        if (tapHintTimer <= 0 || hasFlippedThisRun) {
          dom.tapHint.classList.add('hidden');
        }
      }

      // Combo decay
      if (combo > 1) {
        comboTimer -= dt;
        if (comboTimer <= 0) {
          combo = 1;
          Sound.setMusicState({ mode: 'playing', combo: 1, zoneIndex });
          Sound.comboDrop();
        }
      }
    } else {
      // Title attract mode
      const dx = 285 * dt;
      distance += dx;
      player.x += dx;
      railScroll += dx;
      runTitleAutopilot(dt);
    }

    // Player physics
    player.flipCooldown = Math.max(0, player.flipCooldown - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

    player.vy += player.gravityDir * GRAVITY * dt;
    player.vy = clamp(player.vy, -MAX_VY, MAX_VY);
    player.y += player.vy * dt;

    // Rail clamping + pillowy squash landing
    const minY = LANE_TOP + PLAYER_VISUAL_R;
    const maxY = LANE_BOTTOM - PLAYER_VISUAL_R;
    if (player.y >= maxY) {
      if (!player.grounded && Math.abs(player.vy) > 150) {
        player.scaleX = 1.32;
        player.scaleY = 0.7;
        const skin = Skins.getById(saveData.selectedSkin);
        spawnBurst(player.x, LANE_BOTTOM - 4, ['#ffffff', skin.belly], 6, 40, 140, 3, 7);
        if (isPlaying) Sound.land(Math.abs(player.vy) / 800);
      }
      player.y = maxY;
      player.vy = 0;
      player.grounded = true;
    } else if (player.y <= minY) {
      if (!player.grounded && Math.abs(player.vy) > 150) {
        player.scaleX = 1.32;
        player.scaleY = 0.7;
        const skin = Skins.getById(saveData.selectedSkin);
        spawnBurst(player.x, LANE_TOP + 4, ['#ffffff', skin.belly], 6, 40, 140, 3, 7);
        if (isPlaying) Sound.land(Math.abs(player.vy) / 800);
      }
      player.y = minY;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }

    // Spring squash-and-stretch back to 1,1
    player.scaleX = lerp(player.scaleX, 1, Math.min(1, dt * 13));
    player.scaleY = lerp(player.scaleY, 1, Math.min(1, dt * 13));
    player.rot = clamp(player.vy * 0.00028, -0.22, 0.22);

    // Cute blink timer
    player.blinkTimer -= dt;
    if (player.blinkTimer <= 0) {
      player.isBlinking = !player.isBlinking;
      player.blinkTimer = player.isBlinking ? 0.11 : randRange(2.1, 4.2);
    }
    if (player.moodTimer > 0) {
      player.moodTimer -= dt;
      if (player.moodTimer <= 0) player.mood = combo >= 5 ? 'fever' : 'happy';
    } else {
      player.mood = combo >= 5 ? 'fever' : 'happy';
    }

    // Smooth rainbow ribbon trail
    player.trail.push({ x: player.x - 10, y: player.y, life: 1 });
    if (player.trail.length > 26) player.trail.shift();
    for (let i = 0; i < player.trail.length; i++) {
      player.trail[i].life = (i + 1) / player.trail.length;
    }

    // Ambient fever sparkles
    if (isPlaying && combo >= 5 && Math.random() < 0.45) {
      particles.push({
        x: player.x - 12,
        y: player.y + randRange(-18, 18),
        vx: -randRange(60, 150),
        vy: randRange(-60, 60),
        life: 0.45,
        maxLife: 0.45,
        size: randRange(4, 8),
        color: ['#fde047', '#ff7aa2', '#38bdf8', '#c084fc'][Math.floor(Math.random() * 4)],
        shape: 'star',
        rot: Math.random() * Math.PI,
        rotSpeed: 6,
        gravity: 0,
      });
    }

    // Spawn ahead of camera
    while (nextSpawnX < player.x + visibleWorldW + 360) {
      spawnPattern();
    }

    // Update Obstacles & Collisions
    const cullX = player.x - playerScreenAnchorX - 240;
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      if (ob.kind === 'bumper') {
        ob.rot += ob.rotSpeed * dt;
        const dx = player.x - ob.x;
        const dy = player.y - ob.y;
        const dSq = dx * dx + dy * dy;
        const hitDist = PLAYER_HIT_R + ob.r - 6;
        const nearDist = hitDist + NEAR_MISS_PAD;

        if (isPlaying && dSq < hitDist * hitDist) {
          triggerCrash();
          return;
        }
        if (isPlaying && !ob.nearMissed && dSq < nearDist * nearDist && player.x > ob.x - ob.r) {
          ob.nearMissed = true;
          triggerNearMiss(ob.x, ob.y - ob.r);
        }
        if (ob.x + ob.r < cullX) obstacles.splice(i, 1);
      } else {
        if (ob.kind === 'jelly' && ob.amp > 0) {
          ob.y = ob.baseY + Math.sin(animTime * ob.freq + ob.phase) * ob.amp;
        }
        if (isPlaying && circleRectHit(player.x, player.y, PLAYER_HIT_R, ob.x, ob.y, ob.w, ob.h)) {
          triggerCrash();
          return;
        }
        if (
          isPlaying &&
          !ob.nearMissed &&
          player.x > ob.x + 8 &&
          player.x < ob.x + ob.w + 20 &&
          circleRectHit(
            player.x,
            player.y,
            PLAYER_HIT_R + NEAR_MISS_PAD,
            ob.x,
            ob.y,
            ob.w,
            ob.h
          )
        ) {
          ob.nearMissed = true;
          triggerNearMiss(player.x, player.y);
        }
        if (ob.x + ob.w < cullX) obstacles.splice(i, 1);
      }
    }

    // Update Stars
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      if (!s.collected) {
        const bobY = s.y + Math.sin(animTime * 4 + s.phase) * 5;
        const dx = player.x - s.x;
        const dy = player.y - bobY;
        if (dx * dx + dy * dy < (PLAYER_VISUAL_R + s.r + 10) ** 2) {
          s.collected = true;
          if (isPlaying) {
            const gain = combo >= 5 ? 2 : 1;
            runStars += gain;
            score += 5 * combo;
            spawnBurst(s.x, bobY, ['#fde047', '#fff59d', '#ffffff'], 8, 70, 210, 4, 8);
            Sound.star();
          }
        }
      }
      if (s.collected || s.x < cullX) stars.splice(i, 1);
    }

    // Update Shield Pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      const bobY = p.y + Math.sin(animTime * 3.2 + p.phase) * 8;
      const dx = player.x - p.x;
      const dy = player.y - bobY;
      if (!p.collected && dx * dx + dy * dy < (PLAYER_VISUAL_R + p.r + 10) ** 2) {
        p.collected = true;
        if (isPlaying) {
          player.shield = true;
          spawnShockwave(player.x, player.y, '#67e8f9', 80);
          spawnPopup(p.x, bobY - 30, 'SHIELD!', '#a5f3fc', 26);
          Sound.shieldPickup();
        }
      }
      if (p.collected || p.x < cullX) pickups.splice(i, 1);
    }

    // Update Rainbow Boost Rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      if (
        !rg.collected &&
        Math.abs(player.x - rg.x) < 26 &&
        Math.abs(player.y - rg.y) < rg.ry + 10
      ) {
        rg.collected = true;
        if (isPlaying) {
          const bonus = 25 * combo;
          score += bonus;
          player.mood = 'fever';
          player.moodTimer = 0.7;
          spawnConfetti(rg.x, rg.y, 18);
          spawnShockwave(rg.x, rg.y, '#fde047', 96);
          spawnPopup(rg.x, rg.y - 42, `BOOST +${bonus}`, '#fde047', 28);
          Sound.boost();
          vibrate(20);
        }
      }
      if (rg.x < cullX) rings.splice(i, 1);
    }

    // Parallax backdrop movement
    clouds.forEach((c) => {
      c.x -= c.speed * dt;
      if (c.x < -220) {
        c.x = visibleWorldW + 220;
        c.y = randRange(-140, WORLD_H + 140);
      }
    });
    bgStars.forEach((st) => {
      st.x -= st.speed * dt;
      if (st.x < -40) st.x = visibleWorldW + 40;
    });
    planets.forEach((pl) => {
      pl.x -= pl.speed * dt;
      if (pl.x < -140) pl.x = visibleWorldW + 180;
    });

    updateParticles(dt);

    if (isPlaying) {
      updateHUD();
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.rotSpeed * dt;
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.life -= dt;
      pp.y -= 52 * dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const t = 1 - sw.life / sw.maxLife;
      sw.r = lerp(14, sw.maxR, t);
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
  }

  // ---- Crisp Procedural Vector Rendering ----
  function drawStarShape(c, cx, cy, outerR, innerR, points = 5) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = (Math.PI * i) / points - Math.PI / 2;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawFluffyCloud(c, x, y, s, topCol, shadeCol) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = shadeCol;
    c.beginPath();
    c.arc(-32, 8, 26, 0, Math.PI * 2);
    c.arc(0, 6, 34, 0, Math.PI * 2);
    c.arc(36, 10, 24, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = topCol;
    c.beginPath();
    c.arc(-34, 2, 24, 0, Math.PI * 2);
    c.arc(-6, -12, 32, 0, Math.PI * 2);
    c.arc(26, -2, 26, 0, Math.PI * 2);
    c.arc(44, 6, 18, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawMascot(c, skin, opts) {
    const {
      x, y, r, scaleX = 1, scaleY = 1, rot = 0,
      gravityDir = 1, isBlinking = false, mood = 'happy',
      shield = false, invuln = false, time = 0, isFever = false,
    } = opts;

    c.save();
    c.translate(x, y);
    if (invuln && Math.floor(time * 16) % 2 === 0) {
      c.globalAlpha = 0.52;
    }

    // Fever aura glow
    if (isFever) {
      const auraR = r * (1.75 + Math.sin(time * 14) * 0.14);
      const grad = c.createRadialGradient(0, 0, r * 0.4, 0, 0, auraR);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
      grad.addColorStop(0.55, 'rgba(244, 114, 182, 0.35)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, auraR, 0, Math.PI * 2);
      c.fill();
    }

    c.rotate(rot);
    // Flip cute ears/top smoothly based on gravity orientation!
    c.scale(scaleX, scaleY * gravityDir);

    // Accessory BEHIND body
    if (skin.accessory === 'bunny') {
      c.fillStyle = skin.bodyTop;
      c.strokeStyle = skin.outline;
      c.lineWidth = 3;
      [-11, 10].forEach((ex, idx) => {
        c.save();
        c.translate(ex, -r + 2);
        c.rotate(idx === 0 ? -0.22 : 0.2);
        c.beginPath();
        c.ellipse(0, -11, 6.5, 13, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#fecdd3';
        c.beginPath();
        c.ellipse(0, -10, 3.2, 8, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      });
    } else if (skin.accessory === 'bear') {
      c.fillStyle = skin.bodyTop;
      c.strokeStyle = skin.outline;
      c.lineWidth = 3;
      [-14, 14].forEach((ex) => {
        c.beginPath();
        c.arc(ex, -r + 7, 8, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = skin.belly;
        c.beginPath();
        c.arc(ex, -r + 7, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = skin.bodyTop;
      });
    } else if (skin.accessory === 'cat') {
      c.fillStyle = skin.bodyTop;
      c.strokeStyle = skin.outline;
      c.lineWidth = 3;
      [-1, 1].forEach((side) => {
        c.beginPath();
        c.moveTo(side * 6, -r + 6);
        c.lineTo(side * 18, -r - 10);
        c.lineTo(side * 20, -r + 12);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = skin.accent;
        c.beginPath();
        c.moveTo(side * 10, -r + 6);
        c.lineTo(side * 16, -r - 4);
        c.lineTo(side * 17, -r + 8);
        c.closePath();
        c.fill();
        c.fillStyle = skin.bodyTop;
      });
    } else if (skin.accessory === 'antenna') {
      const sway = Math.sin(time * 9) * 3;
      c.strokeStyle = skin.outline;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-2, -r + 2);
      c.quadraticCurveTo(-5 + sway, -r - 10, -1 + sway, -r - 15);
      c.stroke();
      c.fillStyle = skin.accent;
      c.beginPath();
      c.arc(-1 + sway, -r - 16, 5.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (skin.accessory === 'sprout') {
      c.strokeStyle = '#15803d';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, -r + 2);
      c.lineTo(0, -r - 10);
      c.stroke();
      c.fillStyle = '#4ade80';
      c.beginPath();
      c.ellipse(-6, -r - 12, 7, 4, -0.45, 0, Math.PI * 2);
      c.ellipse(6, -r - 11, 7, 4, 0.45, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (skin.accessory === 'crown') {
      c.fillStyle = '#fde047';
      c.strokeStyle = '#92400e';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-13, -r + 5);
      c.lineTo(-15, -r - 11);
      c.lineTo(-5, -r - 4);
      c.lineTo(0, -r - 15);
      c.lineTo(6, -r - 4);
      c.lineTo(15, -r - 11);
      c.lineTo(13, -r + 5);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Little squishy side-paws / stubby feet
    c.fillStyle = skin.bodyBottom;
    c.strokeStyle = skin.outline;
    c.lineWidth = 2.8;
    const pawBob = Math.sin(time * 16) * 3;
    c.beginPath();
    c.ellipse(-r + 2, 6 + pawBob, 7, 5, -0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(-10, r - 2 - pawBob * 0.4, 7.5, 5, 0, 0, Math.PI * 2);
    c.ellipse(10, r - 2 + pawBob * 0.4, 7.5, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Main jelly body (rounded squircle)
    const bodyGrad = c.createLinearGradient(0, -r, 0, r);
    bodyGrad.addColorStop(0, skin.bodyTop);
    bodyGrad.addColorStop(1, skin.bodyBottom);
    c.fillStyle = bodyGrad;
    c.strokeStyle = skin.outline;
    c.lineWidth = 3.2;
    roundedRectPath(c, -r, -r, r * 2, r * 2, r * 0.86);
    c.fill();
    c.stroke();

    // Soft belly highlight
    c.fillStyle = skin.belly;
    c.globalAlpha *= 0.86;
    c.beginPath();
    c.ellipse(4, 7, r * 0.56, r * 0.42, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = invuln && Math.floor(time * 16) % 2 === 0 ? 0.52 : 1;

    // Glossy candy top sheen
    c.fillStyle = 'rgba(255,255,255,0.68)';
    c.beginPath();
    c.ellipse(-7, -r + 9, 8.5, 4.2, -0.35, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(4, -r + 9, 2.6, 0, Math.PI * 2);
    c.fill();

    // Rosy blush cheeks
    c.fillStyle = skin.cheek;
    c.globalAlpha *= 0.72;
    c.beginPath();
    c.ellipse(-6, 4, 5.2, 3.2, 0, 0, Math.PI * 2);
    c.ellipse(17, 4, 5.2, 3.2, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = invuln && Math.floor(time * 16) % 2 === 0 ? 0.52 : 1;

    // Expressive eyes
    const eyeY = -3;
    const eyeL = -1;
    const eyeR = 13;
    c.strokeStyle = '#1e293b';
    c.fillStyle = '#1e293b';
    c.lineWidth = 2.6;
    c.lineCap = 'round';

    if (mood === 'dizzy') {
      [eyeL, eyeR].forEach((ex) => {
        c.beginPath();
        c.moveTo(ex - 3.5, eyeY - 3.5);
        c.lineTo(ex + 3.5, eyeY + 3.5);
        c.moveTo(ex + 3.5, eyeY - 3.5);
        c.lineTo(ex - 3.5, eyeY + 3.5);
        c.stroke();
      });
    } else if (mood === 'fever') {
      // Ecstatic ^ ^ eyes
      [eyeL, eyeR].forEach((ex) => {
        c.beginPath();
        c.arc(ex, eyeY + 2, 4.2, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      });
    } else if (isBlinking) {
      [eyeL, eyeR].forEach((ex) => {
        c.beginPath();
        c.moveTo(ex - 4, eyeY);
        c.lineTo(ex + 4, eyeY);
        c.stroke();
      });
    } else {
      const er = mood === 'wow' ? 5 : 4.2;
      [eyeL, eyeR].forEach((ex) => {
        c.beginPath();
        c.arc(ex, eyeY, er, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(ex + 1.5, eyeY - 1.5, er * 0.42, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1e293b';
      });
    }

    // Cute tiny mouth
    c.strokeStyle = '#1e293b';
    c.lineWidth = 2.3;
    c.beginPath();
    if (mood === 'dizzy' || mood === 'wow') {
      c.arc(6, 5.5, 3, 0, Math.PI * 2);
      c.fillStyle = '#fb7185';
      c.fill();
    } else {
      c.arc(6, 3.2, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    c.stroke();

    c.restore();

    // Shimmering Bubble Shield
    if (shield) {
      c.save();
      c.translate(x, y);
      const sr = r + 13 + Math.sin(time * 6) * 2;
      const sGrad = c.createRadialGradient(-8, -8, 4, 0, 0, sr);
      sGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
      sGrad.addColorStop(0.75, 'rgba(103, 232, 249, 0.25)');
      sGrad.addColorStop(1, 'rgba(56, 189, 248, 0.65)');
      c.fillStyle = sGrad;
      c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(0, 0, sr, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  function render() {
    const b = BIOMES[zoneIndex];
    const nextB = BIOMES[(zoneIndex + 1) % BIOMES.length];
    const t = clamp((score % 220) / 220, 0, 1);
    const blend = t > 0.78 ? (t - 0.78) / 0.22 : 0;

    // Full-viewport vibrant sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    skyGrad.addColorStop(0, lerpColor(b.skyTop, nextB.skyTop, blend));
    skyGrad.addColorStop(0.55, lerpColor(b.skyMid, nextB.skyMid, blend));
    skyGrad.addColorStop(1, lerpColor(b.skyBot, nextB.skyBot, blend));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Apply subtle shake & zoom punch around canvas center
    ctx.save();
    if (shakeTime > 0 || zoomPunch > 0.001) {
      const sx = shakeTime > 0 ? randRange(-shakeMag, shakeMag) : 0;
      const sy = shakeTime > 0 ? randRange(-shakeMag, shakeMag) : 0;
      const z = 1 + zoomPunch;
      ctx.translate(viewW / 2 + sx, viewH / 2 + sy);
      ctx.scale(z, z);
      ctx.translate(-viewW / 2, -viewH / 2);
    }

    // Enter responsive world coordinates
    ctx.save();
    ctx.translate(0, worldOffsetY);
    ctx.scale(worldScale, worldScale);

    // Parallax twinkling stars
    bgStars.forEach((st) => {
      const tw = 0.5 + 0.5 * Math.sin(animTime * 3.5 + st.phase);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.55})`;
      drawStarShape(ctx, st.x, st.y, st.size * (0.8 + tw * 0.35), st.size * 0.32, 4);
      ctx.fill();
    });

    // Cute pastel planets
    planets.forEach((pl) => {
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.fillStyle = b.planet;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(0, 0, pl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-pl.r * 0.28, -pl.r * 0.25, pl.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      if (pl.ringed) {
        ctx.strokeStyle = b.planetRing;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, 0, pl.r * 1.55, pl.r * 0.34, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Back clouds
    const cTop = `rgb(${b.cloud[0]},${b.cloud[1]},${b.cloud[2]})`;
    const cShade = `rgb(${b.cloudShade[0]},${b.cloudShade[1]},${b.cloudShade[2]})`;
    clouds.forEach((cl) => {
      if (cl.layer === 0) drawFluffyCloud(ctx, cl.x, cl.y, cl.scale, cTop, cShade);
    });

    // Camera-anchored game space
    const camX = player.x - playerScreenAnchorX;

    // Soft pastel lane interior tint for crystal-clear figure-ground contrast
    const laneGrad = ctx.createLinearGradient(0, LANE_TOP, 0, LANE_BOTTOM);
    laneGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    laneGrad.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    laneGrad.addColorStop(1, 'rgba(255,255,255,0.16)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(-60, LANE_TOP, visibleWorldW + 120, LANE_BOTTOM - LANE_TOP);

    ctx.save();
    ctx.translate(-camX, 0);

    // Draw Rainbow Boost Rings
    rings.forEach((rg) => {
      if (rg.collected) return;
      ctx.save();
      ctx.translate(rg.x, rg.y);
      const pulse = 1 + Math.sin(animTime * 8 + rg.phase) * 0.08;
      ctx.scale(pulse, pulse);
      const rGrad = ctx.createLinearGradient(0, -rg.ry, 0, rg.ry);
      rGrad.addColorStop(0, '#fde047');
      rGrad.addColorStop(0.5, '#ff7aa2');
      rGrad.addColorStop(1, '#38bdf8');
      ctx.strokeStyle = rGrad;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, rg.rx, rg.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, rg.rx, rg.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Draw Obstacles
    obstacles.forEach((ob) => {
      if (ob.kind === 'pillar') {
        // Soft drop shadow
        ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
        roundedRectPath(ctx, ob.x + 6, ob.y + (ob.fromTop ? 4 : -2), ob.w, ob.h, 18);
        ctx.fill();

        // Glossy candy body
        const pGrad = ctx.createLinearGradient(ob.x, 0, ob.x + ob.w, 0);
        pGrad.addColorStop(0, b.pillarA);
        pGrad.addColorStop(1, b.pillarB);
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        roundedRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 18);
        ctx.fill();

        // Diagonal candy stripes clipped inside
        ctx.save();
        roundedRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 18);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let sy = ob.y - 40; sy < ob.y + ob.h + 40; sy += 34) {
          ctx.beginPath();
          ctx.moveTo(ob.x - 10, sy);
          ctx.lineTo(ob.x + ob.w + 10, sy - 22);
          ctx.lineTo(ob.x + ob.w + 10, sy - 8);
          ctx.lineTo(ob.x - 10, sy + 14);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // White crisp border + glossy cap
        roundedRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 18);
        ctx.stroke();

        const capH = 18;
        const capY = ob.fromTop ? ob.y + ob.h - capH - 3 : ob.y + 3;
        ctx.fillStyle = b.pillarCap;
        roundedRectPath(ctx, ob.x + 5, capY, ob.w - 10, capH, 9);
        ctx.fill();
      } else if (ob.kind === 'jelly') {
        // Dotted vertical track telegraph if moving
        if (ob.amp > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 10]);
          ctx.beginPath();
          ctx.moveTo(ob.x + ob.w / 2, ob.baseY - ob.amp + ob.h / 2);
          ctx.lineTo(ob.x + ob.w / 2, ob.baseY + ob.amp + ob.h / 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
        roundedRectPath(ctx, ob.x + 6, ob.y + 7, ob.w, ob.h, 22);
        ctx.fill();

        const jGrad = ctx.createLinearGradient(ob.x, ob.y, ob.x, ob.y + ob.h);
        jGrad.addColorStop(0, '#c084fc');
        jGrad.addColorStop(1, '#7c3aed');
        ctx.fillStyle = jGrad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        roundedRectPath(ctx, ob.x, ob.y, ob.w, ob.h, 22);
        ctx.fill();
        ctx.stroke();

        // Glossy sheen + sleepy cute eyes on jelly block!
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        roundedRectPath(ctx, ob.x + 12, ob.y + 8, ob.w - 24, 10, 5);
        ctx.fill();
        const cx = ob.x + ob.w / 2;
        const cy = ob.y + ob.h / 2 + 4;
        ctx.fillStyle = '#3b0764';
        ctx.beginPath();
        ctx.arc(cx - 12, cy, 4, 0, Math.PI * 2);
        ctx.arc(cx + 12, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 8);
        ctx.lineTo(cx + 5, cy + 8);
        ctx.stroke();
      } else if (ob.kind === 'bumper') {
        ctx.save();
        ctx.translate(ob.x, ob.y);
        ctx.rotate(ob.rot);
        // Cute shadow
        ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
        drawStarShape(ctx, 4, 6, ob.r + 6, ob.r * 0.68, 8);
        ctx.fill();
        // Spinning candy star bumper
        const stGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, ob.r + 6);
        stGrad.addColorStop(0, '#ff8fab');
        stGrad.addColorStop(1, '#e11d48');
        ctx.fillStyle = stGrad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        drawStarShape(ctx, 0, 0, ob.r + 5, ob.r * 0.68, 8);
        ctx.fill();
        ctx.stroke();
        // Center button
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, ob.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Draw Collectible Gold Stars
    stars.forEach((s) => {
      if (s.collected) return;
      const bobY = s.y + Math.sin(animTime * 4 + s.phase) * 5;
      const pulse = 1 + Math.sin(animTime * 6 + s.phase) * 0.12;
      ctx.save();
      ctx.translate(s.x, bobY);
      ctx.scale(pulse, pulse);
      // Warm glow
      ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
      ctx.beginPath();
      ctx.arc(0, 0, s.r + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      drawStarShape(ctx, 0, 0, s.r, s.r * 0.48, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      drawStarShape(ctx, -2, -2, s.r * 0.45, s.r * 0.22, 5);
      ctx.fill();
      ctx.restore();
    });

    // Draw Shield Pickups
    pickups.forEach((p) => {
      if (p.collected) return;
      const bobY = p.y + Math.sin(animTime * 3.2 + p.phase) * 8;
      ctx.save();
      ctx.translate(p.x, bobY);
      const sg = ctx.createRadialGradient(-5, -6, 3, 0, 0, p.r + 6);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.55, '#67e8f9');
      sg.addColorStop(1, '#0284c7');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Draw Smooth Tapered Rainbow Ribbon Trail (seamless continuous fill!)
    const skin = Skins.getById(saveData.selectedSkin);
    if (player.trail.length > 2) {
      const pts = player.trail;
      const n = pts.length;
      const leftSide = [];
      const rightSide = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(n - 1, i + 1)];
        let tx = next.x - prev.x;
        let ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        tx /= len;
        ty /= len;
        const nx = -ty;
        const ny = tx;
        const halfW = (i / (n - 1)) * 13;
        leftSide.push({ x: p.x + nx * halfW, y: p.y + ny * halfW });
        rightSide.push({ x: p.x - nx * halfW, y: p.y - ny * halfW });
      }
      const tailGrad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[n - 1].x, pts[n - 1].y);
      const tColors = combo >= 5
        ? ['#ff7aa2', '#fde047', '#34d399', '#38bdf8', '#c084fc']
        : skin.trail;
      tColors.forEach((col, idx) => {
        tailGrad.addColorStop(idx / Math.max(1, tColors.length - 1), col);
      });
      ctx.save();
      ctx.globalAlpha = combo >= 5 ? 0.92 : 0.78;
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(leftSide[0].x, leftSide[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(leftSide[i].x, leftSide[i].y);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightSide[i].x, rightSide[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Draw Cute Mascot!
    drawMascot(ctx, skin, {
      x: player.x,
      y: player.y,
      r: PLAYER_VISUAL_R,
      scaleX: player.scaleX,
      scaleY: player.scaleY,
      rot: player.rot,
      gravityDir: player.gravityDir,
      isBlinking: player.isBlinking,
      mood: player.mood,
      shield: player.shield,
      invuln: player.invulnTimer > 0,
      time: animTime,
      isFever: combo >= 5,
    });

    // Shockwaves
    shockwaves.forEach((sw) => {
      const alpha = sw.life / sw.maxLife;
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 6 * alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Particles & Confetti
    particles.forEach((pt) => {
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        drawStarShape(ctx, 0, 0, pt.size, pt.size * 0.45, 5);
        ctx.fill();
      } else if (pt.shape === 'rect') {
        ctx.fillRect(-pt.size / 2, -pt.size * 0.3, pt.size, pt.size * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Floating Text Popups
    popups.forEach((pp) => {
      const alpha = clamp(pp.life / (pp.maxLife * 0.6), 0, 1);
      const popScale = pp.life > pp.maxLife * 0.78 ? 1.25 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pp.x, pp.y);
      ctx.scale(popScale, popScale);
      ctx.font = `900 ${pp.size}px "Trebuchet MS", "Segoe UI Rounded", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
      ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, 0, 0);
      ctx.restore();
    });

    ctx.restore(); // end camera-anchored space

    // Draw Glossy Top & Bottom Gravity Rails (spanning full viewport width!)
    drawRails(ctx, b);

    ctx.restore(); // end world transform
    ctx.restore(); // end shake transform
  }

  function drawRails(c, b) {
    const railX = -60;
    const railW = visibleWorldW + 120;
    const drawSingleRail = (y, isTop) => {
      const grad = c.createLinearGradient(0, y, 0, y + RAIL_H);
      grad.addColorStop(0, isTop ? b.railBot : b.railTop);
      grad.addColorStop(1, isTop ? b.railTop : b.railBot);
      c.fillStyle = grad;
      c.fillRect(railX, y, railW, RAIL_H);

      // Animated diagonal candy chevrons
      c.save();
      c.beginPath();
      c.rect(railX, y, railW, RAIL_H);
      c.clip();
      c.fillStyle = 'rgba(255,255,255,0.22)';
      const step = 68;
      const offset = -(railScroll % step);
      for (let x = offset - step; x < railW + step; x += step) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 28, y);
        c.lineTo(x + (isTop ? 12 : 44), y + RAIL_H);
        c.lineTo(x + (isTop ? -16 : 16), y + RAIL_H);
        c.closePath();
        c.fill();
      }
      c.restore();

      // Crisp inner rim highlight facing lane
      const rimY = isTop ? y + RAIL_H - 7 : y;
      c.fillStyle = 'rgba(255,255,255,0.92)';
      c.fillRect(railX, rimY, railW, 7);
    };

    drawSingleRail(0, true);
    drawSingleRail(LANE_BOTTOM, false);
  }

  // ---- Main Loop ----
  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = clamp(isNaN(rawDt) ? 0.016 : rawDt, 0, 0.05);

    update(dt);
    render();
    global.requestAnimationFrame(loop);
  }

  // ---- UI & State Transitions ----
  function updateHUD() {
    dom.hudScore.textContent = String(Math.floor(score));
    dom.hudStars.textContent = String(runStars);
    if (combo > 1) {
      dom.hudCombo.classList.remove('hidden');
      dom.hudComboText.textContent = combo >= 5 ? 'FEVER x5' : `x${combo}`;
      dom.hudCombo.classList.toggle('fever', combo >= 5);
    } else {
      dom.hudCombo.classList.add('hidden');
    }
  }

  function updateTitleStats() {
    dom.titleStars.textContent = String(saveData.totalStars);
    dom.titleBest.textContent = String(saveData.bestScore);
    dom.skinsStars.textContent = String(saveData.totalStars);
  }

  function updateSettingsUI() {
    const setToggle = (el, on) => {
      el.setAttribute('aria-checked', on ? 'true' : 'false');
      el.classList.toggle('is-on', on);
    };
    setToggle(dom.toggleBgm, saveData.bgmEnabled);
    setToggle(dom.toggleSfx, saveData.sfxEnabled);
    setToggle(dom.toggleHaptics, saveData.hapticsEnabled);

    dom.sliderBgm.value = String(Math.round((saveData.bgmVolume ?? 0.72) * 100));
    dom.sliderSfx.value = String(Math.round((saveData.sfxVolume ?? 0.85) * 100));
    dom.sliderBgm.disabled = !saveData.bgmEnabled;
    dom.sliderSfx.disabled = !saveData.sfxEnabled;

    const hostMuted = !YTSDK.isAudioEnabled();
    dom.ytAudioNotice.hidden = !hostMuted;
  }

  function syncAudioConfig() {
    Sound.setMusicState({
      mode: state === 'playing' ? 'playing' : state === 'gameover' ? 'gameover' : 'title',
      combo,
      zoneIndex,
    });
    Sound.setConfig({
      bgmEnabled: saveData.bgmEnabled,
      sfxEnabled: saveData.sfxEnabled,
      bgmVolume: saveData.bgmVolume ?? 0.72,
      sfxVolume: saveData.sfxVolume ?? 0.85,
      hostAudioEnabled: YTSDK.isAudioEnabled(),
      paused: hostPaused || state === 'paused',
    });
    updateSettingsUI();
  }

  function startGame() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    Sound.unlock();
    Sound.click();
    activeModal = null;
    dom.screenTitle.classList.add('hidden');
    dom.screenPause.classList.add('hidden');
    dom.screenGameOver.classList.add('hidden');
    dom.screenSkins.classList.add('hidden');
    dom.screenSettings.classList.add('hidden');
    dom.hud.classList.remove('hidden');
    dom.zoneBadge.classList.add('hidden');
    dom.tapHint.classList.remove('hidden');

    resetWorld(false);
    state = 'playing';
    syncAudioConfig();
  }

  function goHome() {
    Sound.click();
    activeModal = null;
    dom.hud.classList.add('hidden');
    dom.tapHint.classList.add('hidden');
    dom.zoneBadge.classList.add('hidden');
    dom.screenPause.classList.add('hidden');
    dom.screenGameOver.classList.add('hidden');
    dom.screenSkins.classList.add('hidden');
    dom.screenSettings.classList.add('hidden');
    dom.screenTitle.classList.remove('hidden');
    resetWorld(true);
    state = 'title';
    updateTitleStats();
    syncAudioConfig();
  }

  function pauseGame() {
    if (state !== 'playing') return;
    Sound.click();
    state = 'paused';
    dom.pauseScore.textContent = String(Math.floor(score));
    dom.pauseBest.textContent = String(Math.max(saveData.bestScore, Math.floor(score)));
    dom.screenPause.classList.remove('hidden');
    syncAudioConfig();
  }

  function resumeGame() {
    if (state !== 'paused' || hostPaused) return;
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    Sound.click();
    state = 'playing';
    dom.screenPause.classList.add('hidden');
    lastTime = performance.now();
    syncAudioConfig();
  }

  function showGameOverModal() {
    dom.hud.classList.add('hidden');
    dom.tapHint.classList.add('hidden');
    dom.zoneBadge.classList.add('hidden');
    dom.goScore.textContent = String(Math.floor(score));
    dom.goBest.textContent = String(saveData.bestScore);
    dom.goStars.textContent = `+${runStars}`;
    dom.goNearMiss.textContent = String(nearMissCount);
    dom.newBestBadge.classList.toggle('hidden', !newBestTriggered || Math.floor(score) === 0);
    dom.screenGameOver.classList.remove('hidden');
  }

  function openModal(type) {
    Sound.unlock();
    Sound.click();
    modalReturnState = state;
    activeModal = type;
    if (type === 'skins') {
      renderSkinsGrid();
      dom.skinsStars.textContent = String(saveData.totalStars);
      dom.screenSkins.classList.remove('hidden');
    } else if (type === 'settings') {
      updateSettingsUI();
      dom.screenSettings.classList.remove('hidden');
    }
  }

  function closeModal() {
    if (!activeModal) return;
    Sound.click();
    dom.screenSkins.classList.add('hidden');
    dom.screenSettings.classList.add('hidden');
    activeModal = null;
    if (modalReturnState === 'gameover') {
      // keep gameover visible underneath
    }
  }

  // ---- Skins Shop Grid with live procedural mascot previews ----
  function renderSkinsGrid() {
    dom.skinsGrid.innerHTML = '';
    Skins.list.forEach((skin) => {
      const unlocked = saveData.unlockedSkins.includes(skin.id);
      const selected = saveData.selectedSkin === skin.id;
      const canAfford = saveData.totalStars >= skin.cost;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `skin-card${selected ? ' is-selected' : ''}${unlocked ? ' is-unlocked' : ''}`;
      if (!unlocked && !canAfford) {
        card.disabled = true;
      }

      const preview = document.createElement('canvas');
      preview.width = 128;
      preview.height = 128;
      preview.className = 'skin-preview';
      const pCtx = preview.getContext('2d');
      drawMascot(pCtx, skin, {
        x: 64,
        y: 74,
        r: 28,
        time: 0.4,
      });

      const nameEl = document.createElement('span');
      nameEl.className = 'skin-name';
      nameEl.textContent = skin.name;

      const badgeEl = document.createElement('span');
      badgeEl.className = 'skin-badge';
      if (selected) {
        badgeEl.textContent = 'EQUIPPED';
        badgeEl.classList.add('badge-equipped');
      } else if (unlocked) {
        badgeEl.textContent = 'SELECT';
        badgeEl.classList.add('badge-select');
      } else {
        badgeEl.textContent = `★ ${skin.cost}`;
        badgeEl.classList.add(canAfford ? 'badge-buy' : 'badge-locked');
      }

      card.appendChild(preview);
      card.appendChild(nameEl);
      card.appendChild(badgeEl);

      card.addEventListener('click', () => {
        Sound.unlock();
        if (unlocked) {
          saveData.selectedSkin = skin.id;
          YTSDK.saveData(saveData);
          Sound.click();
          renderSkinsGrid();
        } else if (saveData.totalStars >= skin.cost) {
          saveData.totalStars -= skin.cost;
          saveData.unlockedSkins.push(skin.id);
          saveData.selectedSkin = skin.id;
          YTSDK.saveData(saveData);
          Sound.unlockSkin();
          updateTitleStats();
          renderSkinsGrid();
        }
      });

      dom.skinsGrid.appendChild(card);
    });
  }

  // ---- Input Binding ----
  function handlePlayPointer(e) {
    if (state !== 'playing' || activeModal || hostPaused) return;
    // Ignore clicks on HUD buttons
    if (e.target && e.target.closest && e.target.closest('button')) return;
    Sound.unlock();
    flipGravity(false);
  }

  function handleKeyDown(e) {
    // IMPORTANT: Never call preventDefault() on Escape (YouTube Playables fullscreen requirement!)
    if (e.key === 'Escape') {
      if (activeModal) {
        closeModal();
      } else if (state === 'playing') {
        pauseGame();
      } else if (state === 'paused') {
        resumeGame();
      }
      return;
    }

    const isFlipKey =
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'KeyW' ||
      e.code === 'KeyS' ||
      e.code === 'Enter';

    if (isFlipKey) {
      if (state === 'playing' && !activeModal && !hostPaused) {
        e.preventDefault();
        if (!e.repeat) {
          Sound.unlock();
          flipGravity(false);
        }
      } else if (e.code === 'Space' && !activeModal) {
        if (state === 'title') {
          e.preventDefault();
          startGame();
        } else if (state === 'gameover' && !gameOverShowQueued) {
          e.preventDefault();
          startGame();
        }
      }
    }

    if ((e.code === 'KeyP' || e.code === 'Pause') && !activeModal) {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
    }
  }

  function bindEvents() {
    global.addEventListener('resize', resize);
    global.addEventListener('orientationchange', () => setTimeout(resize, 120));
    global.addEventListener('keydown', handleKeyDown);

    // Use pointerdown for zero-latency touch + mouse flip!
    canvas.addEventListener('pointerdown', handlePlayPointer);
    dom.hud.addEventListener('pointerdown', handlePlayPointer);

    // Buttons
    dom.btnPlay.addEventListener('click', startGame);
    dom.btnRetry.addEventListener('click', startGame);
    dom.btnPauseRestart.addEventListener('click', startGame);
    dom.btnPause.addEventListener('click', pauseGame);
    dom.btnResume.addEventListener('click', resumeGame);
    dom.btnPauseHome.addEventListener('click', goHome);
    dom.btnGoHome.addEventListener('click', goHome);
    dom.btnSkins.addEventListener('click', () => openModal('skins'));
    dom.btnGoSkins.addEventListener('click', () => openModal('skins'));
    dom.btnSkinsClose.addEventListener('click', closeModal);
    dom.btnSettings.addEventListener('click', () => openModal('settings'));
    dom.btnSettingsClose.addEventListener('click', closeModal);

    // Separate BGM / SFX toggles & volume sliders + Haptics toggle
    dom.toggleBgm.addEventListener('click', () => {
      Sound.unlock();
      saveData.bgmEnabled = !saveData.bgmEnabled;
      YTSDK.saveData(saveData);
      syncAudioConfig();
      Sound.click();
    });
    dom.sliderBgm.addEventListener('input', () => {
      Sound.unlock();
      saveData.bgmVolume = clamp(Number(dom.sliderBgm.value) / 100, 0, 1);
      YTSDK.saveData(saveData);
      syncAudioConfig();
    });
    dom.toggleSfx.addEventListener('click', () => {
      Sound.unlock();
      saveData.sfxEnabled = !saveData.sfxEnabled;
      YTSDK.saveData(saveData);
      syncAudioConfig();
      Sound.click();
    });
    dom.sliderSfx.addEventListener('input', () => {
      Sound.unlock();
      saveData.sfxVolume = clamp(Number(dom.sliderSfx.value) / 100, 0, 1);
      YTSDK.saveData(saveData);
      syncAudioConfig();
    });
    dom.sliderSfx.addEventListener('change', () => {
      Sound.click();
    });
    dom.toggleHaptics.addEventListener('click', () => {
      Sound.unlock();
      saveData.hapticsEnabled = !saveData.hapticsEnabled;
      YTSDK.saveData(saveData);
      updateSettingsUI();
      Sound.click();
      if (saveData.hapticsEnabled) vibrate(15);
    });

    // Unlock audio reliably on user gesture (retries cleanly if browser blocked first attempt)
    const tryUnlock = () => Sound.unlock();
    global.addEventListener('pointerdown', tryUnlock, { passive: true });
    global.addEventListener('touchstart', tryUnlock, { passive: true });
    global.addEventListener('keydown', tryUnlock);

    // Close modals when tapping backdrop
    dom.screenSkins.addEventListener('click', (e) => {
      if (e.target === dom.screenSkins) closeModal();
    });
    dom.screenSettings.addEventListener('click', (e) => {
      if (e.target === dom.screenSettings) closeModal();
    });

    // YouTube Playables system hooks
    YTSDK.onAudioEnabledChange(() => syncAudioConfig());

    YTSDK.onPause(() => {
      hostPaused = true;
      if (state === 'playing') {
        state = 'paused';
        dom.pauseScore.textContent = String(Math.floor(score));
        dom.pauseBest.textContent = String(Math.max(saveData.bestScore, Math.floor(score)));
        dom.screenPause.classList.remove('hidden');
      }
      syncAudioConfig();
    });

    YTSDK.onResume(() => {
      hostPaused = false;
      lastTime = performance.now();
      syncAudioConfig();
    });

    // Pause cleanly if browser tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state === 'playing') {
        pauseGame();
      }
    });
  }

  // ---- Boot Sequence (Strictly follows YT Playables firstFrameReady -> gameReady) ----
  async function boot() {
    resize();
    initBackdrop();
    resetWorld(true);
    bindEvents();

    // Render very first frame immediately and notify YouTube host
    render();
    YTSDK.firstFrameReady();

    // Load saved progress & settings
    saveData = await YTSDK.loadData(DEFAULT_SAVE);
    if (!Array.isArray(saveData.unlockedSkins) || saveData.unlockedSkins.length === 0) {
      saveData.unlockedSkins = ['pip'];
    }
    if (!saveData.unlockedSkins.includes(saveData.selectedSkin)) {
      saveData.selectedSkin = saveData.unlockedSkins[0];
    }

    updateTitleStats();
    syncAudioConfig();

    // Start live attract-mode animation loop
    lastTime = performance.now();
    global.requestAnimationFrame(loop);

    // Title screen is fully interactive right now!
    YTSDK.gameReady();
  }

  boot();
})(window);
