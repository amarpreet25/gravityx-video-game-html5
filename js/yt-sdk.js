/**
 * YouTube Playables SDK wrapper with safe local fallback.
 * Satisfies lifecycle, pause/resume, audio state, score, and saveData APIs.
 *
 * IMPORTANT: Only query/gate on host SDK state (like isAudioEnabled / loadData)
 * when ytgame.IN_PLAYABLES_ENV is true. When opened locally outside YouTube
 * while online, the loaded game_api/v1 script reports isAudioEnabled() === false
 * by default because there is no YouTube host iframe.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'gravityx_save_v1';
  const hasSDK =
    typeof global.ytgame !== 'undefined' &&
    global.ytgame !== null &&
    typeof global.ytgame.game !== 'undefined';

  const inPlayablesEnv = hasSDK && Boolean(global.ytgame.IN_PLAYABLES_ENV);

  let firstFrameSent = false;
  let gameReadySent = false;
  let audioEnabled = true;

  const pauseListeners = new Set();
  const resumeListeners = new Set();
  const audioListeners = new Set();

  function safeCall(fn) {
    try {
      return fn();
    } catch (err) {
      // Never crash gameplay if host SDK throws in non-standard environments
      return undefined;
    }
  }

  function initSystemHooks() {
    if (!inPlayablesEnv || !global.ytgame.system) return;

    const sys = global.ytgame.system;

    safeCall(() => {
      if (typeof sys.isAudioEnabled === 'function') {
        audioEnabled = Boolean(sys.isAudioEnabled());
      }
    });

    safeCall(() => {
      if (typeof sys.onAudioEnabledChange === 'function') {
        sys.onAudioEnabledChange((enabled) => {
          audioEnabled = Boolean(enabled);
          audioListeners.forEach((cb) => safeCall(() => cb(audioEnabled)));
        });
      }
    });

    safeCall(() => {
      if (typeof sys.onPause === 'function') {
        sys.onPause(() => {
          pauseListeners.forEach((cb) => safeCall(cb));
        });
      }
    });

    safeCall(() => {
      if (typeof sys.onResume === 'function') {
        sys.onResume(() => {
          resumeListeners.forEach((cb) => safeCall(cb));
        });
      }
    });
  }

  initSystemHooks();

  const YTSDK = {
    isInPlayablesEnv: inPlayablesEnv,

    firstFrameReady() {
      if (firstFrameSent) return;
      firstFrameSent = true;
      if (inPlayablesEnv && typeof global.ytgame.game.firstFrameReady === 'function') {
        safeCall(() => global.ytgame.game.firstFrameReady());
      }
    },

    gameReady() {
      if (gameReadySent) return;
      gameReadySent = true;
      if (inPlayablesEnv && typeof global.ytgame.game.gameReady === 'function') {
        safeCall(() => global.ytgame.game.gameReady());
      }
    },

    isAudioEnabled() {
      return audioEnabled;
    },

    onAudioEnabledChange(cb) {
      if (typeof cb === 'function') audioListeners.add(cb);
    },

    onPause(cb) {
      if (typeof cb === 'function') pauseListeners.add(cb);
    },

    onResume(cb) {
      if (typeof cb === 'function') resumeListeners.add(cb);
    },

    getLanguage() {
      if (inPlayablesEnv && global.ytgame.system && typeof global.ytgame.system.getLanguage === 'function') {
        return safeCall(() => global.ytgame.system.getLanguage()) || 'en';
      }
      return (navigator.language || 'en').slice(0, 2);
    },

    sendScore(score) {
      const value = Math.max(0, Math.floor(Number(score) || 0));
      if (
        inPlayablesEnv &&
        global.ytgame.engagement &&
        typeof global.ytgame.engagement.sendScore === 'function'
      ) {
        safeCall(() => global.ytgame.engagement.sendScore({ value }));
      }
    },

    async loadData(defaultData) {
      let raw = '';
      if (inPlayablesEnv && typeof global.ytgame.game.loadData === 'function') {
        raw = await safeCall(async () => await global.ytgame.game.loadData());
      }
      if (!raw) {
        raw = safeCall(() => global.localStorage.getItem(STORAGE_KEY)) || '';
      }
      if (!raw) return Object.assign({}, defaultData);
      try {
        const parsed = JSON.parse(raw);
        return Object.assign({}, defaultData, parsed);
      } catch (e) {
        return Object.assign({}, defaultData);
      }
    },

    saveData(dataObj) {
      const raw = JSON.stringify(dataObj);
      safeCall(() => global.localStorage.setItem(STORAGE_KEY, raw));
      if (inPlayablesEnv && typeof global.ytgame.game.saveData === 'function') {
        safeCall(() => global.ytgame.game.saveData(raw));
      }
    },
  };

  global.YTSDK = YTSDK;
})(window);
