(function () {
  'use strict';

  const state = {
    running: false,
    pending: 0,
    onTypingStart: null,
    onTypingEnd: null,
    onReply: null,
    timers: []
  };

  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      const t = setTimeout(resolve, ms);
      state.timers.push(t);
    });
  }

  async function processQueue(texts, opts) {
    if (state.running) return;
    state.running = true;
    state.pending = texts.length;

    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      if (!text) { state.pending--; continue; }

      if (state.onTypingStart) state.onTypingStart();
      await sleep(rand(1000, 3000));
      if (state.onTypingEnd) state.onTypingEnd();

      if (state.onReply) await state.onReply(text);
      state.pending--;

      if (i < texts.length - 1) {
        await sleep(rand(500, 2000));
      }
    }

    state.running = false;
    state.pending = 0;
  }

  function isRunning() { return state.running; }
  function getPending() { return state.pending; }

  function clearTimers() {
    state.timers.forEach(function (t) { clearTimeout(t); });
    state.timers = [];
  }

  window.Queue = {
    processQueue, isRunning, getPending, clearTimers,
    set onTypingStart(fn) { state.onTypingStart = fn; },
    set onTypingEnd(fn) { state.onTypingEnd = fn; },
    set onReply(fn) { state.onReply = fn; }
  };
})();
