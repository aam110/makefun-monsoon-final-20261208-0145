// Monsoon Final — audio: all sound is WebAudio oscillators, no audio files.
(function () {
  'use strict';
  var ctx = null;
  var muted = false;
  var crowdGain = null;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      crowdGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  function kickSound(power) {
    tone(140 + power * 60, 0.12, 'triangle', 0.22, 55);
  }
  function whistleSound(times) {
    var i;
    for (i = 0; i < (times || 1); i++) {
      (function (n) {
        setTimeout(function () { tone(2350, 0.28, 'square', 0.06); }, n * 320);
      })(i);
    }
  }
  function crowdCheer(big) {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    var i, o, g;
    for (i = 0; i < (big ? 14 : 7); i++) {
      o = c.createOscillator();
      g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(180 + (i * 53) % 420, c.currentTime);
      o.frequency.linearRampToValueAtTime(320 + (i * 71) % 380, c.currentTime + 0.7);
      g.gain.setValueAtTime(0.0, c.currentTime);
      g.gain.linearRampToValueAtTime(big ? 0.05 : 0.03, c.currentTime + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.6);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 1.7);
    }
  }
  function rainAmbience(on) {
    var c = ensureCtx();
    if (!c || !crowdGain) return;
    crowdGain.gain.linearRampToValueAtTime(on ? 0.015 : 0.0, c.currentTime + 1.0);
  }
  function toggleMute() { muted = !muted; return muted; }

  window.MONSOON_AUDIO = {
    kick: kickSound, whistle: whistleSound, cheer: crowdCheer,
    rain: rainAmbience, toggleMute: toggleMute,
    isMuted: function () { return muted; }
  };
})();
