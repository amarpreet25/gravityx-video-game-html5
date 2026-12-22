/**
 * GravityX Audio Engine — Real MP3 playback via HTML5 <audio>
 *
 * Why HTML5 <audio>:
 * - Works identically on file://, http://, mobile Safari/Chrome, AND YouTube Playables (zero CORS fetch failures!).
 * - Instant preload with tiny normalized MP3 assets (~300 KB total for BGM + 15 SFX!).
 * - Seamless looping background music with dynamic Fever speed/energy lift & title/gameover ducking.
 * - Pooled clones for overlapping rapid SFX (stars, flips, near-misses) with pitch climb!
 * - Strictly honors YouTube Playables host mute (isAudioEnabled / onAudioEnabledChange).
 * - Persistent unlock across pointerdown/click/keydown/touchstart.
 */
(function (global) {
  'use strict';

  const AUDIO_BASE = 'assets/audio/';

  const SFX_FILES = {
    click: 'sfx-click.mp3',
    flipUp: 'sfx-flip-up.mp3',
    flipDown: 'sfx-flip-down.mp3',
    land: 'sfx-land.mp3',
    star: 'sfx-star.mp3',
    nearMiss: 'sfx-nearmiss.mp3',
    feverStart: 'sfx-fever.mp3',
    comboDrop: 'sfx-combodrop.mp3',
    zoneUp: 'sfx-zoneup.mp3',
    boost: 'sfx-boost.mp3',
    shieldPickup: 'sfx-shield-pickup.mp3',
    shieldPop: 'sfx-shield-pop.mp3',
    bonk: 'sfx-bonk.mp3',
    newBest: 'sfx-newbest.mp3',
    unlockSkin: 'sfx-unlock.mp3',
  };

  class SoundEngine {
    constructor() {
      this.bgmEnabled = true;
      this.sfxEnabled = true;
      this.bgmVolume = 0.72;
      this.sfxVolume = 0.85;
      this.hostAudioEnabled = true;
      this.paused = false;

      this.mode = 'title'; // 'title' | 'playing' | 'gameover'
      this.combo = 1;
      this.zoneIndex = 0;

      this.unlocked = false;
      this.starChainIndex = 0;
      this.lastStarTime = 0;

      // Primary looping music track
      this.bgm = new Audio(AUDIO_BASE + 'bgm-theme.mp3');
      this.bgm.loop = true;
      this.bgm.preload = 'auto';
      this.bgm.playsInline = true;

      // SFX element pools (allows crisp overlapping sounds)
      this.sfxPools = {};
      Object.keys(SFX_FILES).forEach((key) => {
        const poolSize = key === 'star' || key === 'flipUp' || key === 'flipDown' || key === 'land' ? 3 : 2;
        const pool = [];
        for (let i = 0; i < poolSize; i++) {
          const el = new Audio(AUDIO_BASE + SFX_FILES[key]);
          el.preload = 'auto';
          el.playsInline = true;
          pool.push(el);
        }
        this.sfxPools[key] = { pool, idx: 0 };
      });

      this.applyBgmState();
    }

    canOutput() {
      return this.hostAudioEnabled && !this.paused;
    }

    unlock() {
      this.unlocked = true;
      this.applyBgmState();
    }

    applyBgmState() {
      const shouldPlay = this.canOutput() && this.bgmEnabled && this.bgmVolume > 0.001;
      const modeScale = this.mode === 'playing' ? 1.0 : this.mode === 'title' ? 0.65 : 0.35;
      const targetVol = shouldPlay ? Math.min(1, Math.max(0, this.bgmVolume * modeScale * 0.78)) : 0;

      this.bgm.volume = targetVol;
      this.bgm.muted = !this.hostAudioEnabled;

      // Joyful subtle speed/pitch lift during FEVER x5!
      const targetRate = this.mode === 'playing' && this.combo >= 5 ? 1.07 : this.mode === 'playing' ? 1.0 : 0.96;
      try {
        this.bgm.preservesPitch = false;
        this.bgm.playbackRate = targetRate;
      } catch (e) {}

      if (!shouldPlay) {
        if (!this.bgm.paused) {
          this.bgm.pause();
        }
        return;
      }

      if (this.unlocked && this.bgm.paused) {
        const p = this.bgm.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Browser blocked autoplay until next real user gesture; retry automatically on next input!
          });
        }
      }
    }

    setConfig({ bgmEnabled, sfxEnabled, bgmVolume, sfxVolume, hostAudioEnabled, paused }) {
      if (typeof bgmEnabled === 'boolean') this.bgmEnabled = bgmEnabled;
      if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
      if (typeof bgmVolume === 'number') this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
      if (typeof sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
      if (typeof hostAudioEnabled === 'boolean') this.hostAudioEnabled = hostAudioEnabled;
      if (typeof paused === 'boolean') this.paused = paused;
      this.applyBgmState();
    }

    setMusicState({ mode, combo, zoneIndex }) {
      if (typeof mode === 'string') this.mode = mode;
      if (typeof combo === 'number') this.combo = combo;
      if (typeof zoneIndex === 'number') this.zoneIndex = zoneIndex;
      this.applyBgmState();
    }

    setFever(active) {
      this.combo = active ? Math.max(5, this.combo) : Math.min(4, this.combo);
      this.applyBgmState();
    }

    playSfx(key, { vol = 1.0, rate = 1.0 } = {}) {
      if (!this.canOutput() || !this.sfxEnabled || this.sfxVolume <= 0.001) return;
      const entry = this.sfxPools[key];
      if (!entry) return;
      const el = entry.pool[entry.idx];
      entry.idx = (entry.idx + 1) % entry.pool.length;

      try {
        el.pause();
        el.currentTime = 0;
        el.volume = Math.min(1, Math.max(0, this.sfxVolume * vol));
        el.muted = false;
        el.preservesPitch = false;
        el.playbackRate = Math.max(0.5, Math.min(2.0, rate));
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) {}
    }

    // ---- Game SFX Methods ----
    click() {
      this.playSfx('click', { vol: 0.72 });
    }

    flip(goingDown) {
      const jitter = 0.96 + Math.random() * 0.08;
      this.playSfx(goingDown ? 'flipDown' : 'flipUp', { vol: 0.85, rate: jitter });
    }

    land(intensity = 0.7) {
      const v = Math.min(0.85, Math.max(0.28, intensity * 0.85));
      this.playSfx('land', { vol: v });
    }

    star() {
      const now = performance.now();
      if (now - this.lastStarTime < 1350) {
        this.starChainIndex = Math.min(7, this.starChainIndex + 1);
      } else {
        this.starChainIndex = 0;
      }
      this.lastStarTime = now;
      // Ascending musical pitch scale on star streaks!
      const rate = Math.pow(2, this.starChainIndex / 12);
      this.playSfx('star', { vol: 0.85, rate });
    }

    nearMiss(combo) {
      const rate = Math.pow(1.06, Math.min(6, Math.max(0, combo - 1)));
      this.playSfx('nearMiss', { vol: 0.9, rate });
    }

    feverStart() {
      this.playSfx('feverStart', { vol: 0.95 });
    }

    comboDrop() {
      this.playSfx('comboDrop', { vol: 0.55 });
    }

    zoneUp() {
      this.playSfx('zoneUp', { vol: 0.8 });
    }

    boost() {
      this.playSfx('boost', { vol: 0.92 });
    }

    shieldPickup() {
      this.playSfx('shieldPickup', { vol: 0.88 });
    }

    shieldPop() {
      this.playSfx('shieldPop', { vol: 0.92 });
    }

    bonk() {
      this.playSfx('bonk', { vol: 0.95 });
    }

    newBest() {
      this.playSfx('newBest', { vol: 0.95 });
    }

    unlockSkin() {
      this.playSfx('unlockSkin', { vol: 0.92 });
    }
  }

  global.SoundEngine = new SoundEngine();
})(window);
