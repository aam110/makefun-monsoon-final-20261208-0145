// Monsoon Final — main: boot, keyboard + mouse input, game loop, ?shot= staging.
// The loop runs at requestAnimationFrame; simulation steps at a fixed 1/60 s.
(function () {
  'use strict';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var ENG = window.MONSOON_ENGINE;
  var RENDER = window.MONSOON_RENDER;

  var input = {
    left: false, right: false, up: false, down: false, sprint: false,
    passPressed: false, shootPressed: false, tacklePressed: false, click: null
  };

  var params = new URLSearchParams(window.location.search);
  var shotParam = params.get('shot');
  var staged = shotParam !== null && shotParam !== '';
  var shotMode = staged ? parseInt(shotParam, 10) : -1;

  var state = ENG.getState();
  if (staged && shotMode >= 0 && shotMode <= 3) {
    ENG.stageShot(shotMode);
    state = ENG.getState();
    // Staged screenshots use the full 1280x480 frame (no help bar).
    var help = document.getElementById('help');
    if (help) help.style.display = 'none';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.maxHeight = '100vh';
  }

  function keyCode(e) { return e.key ? e.key.toLowerCase() : ''; }

  window.addEventListener('keydown', function (e) {
    var k = keyCode(e);
    if (k === 'arrowleft' || k === 'a') input.left = true;
    else if (k === 'arrowright' || k === 'd') input.right = true;
    else if (k === 'arrowup' || k === 'w') input.up = true;
    else if (k === 'arrowdown' || k === 's') input.down = true;
    else if (k === 'shift') input.sprint = true;
    else if (k === ' ') { input.passPressed = true; e.preventDefault(); }
    else if (k === 'x') input.shootPressed = true;
    else if (k === 'c') input.tacklePressed = true;
    else if (k === 't') ENG.cycleTactic();
    else if (k === 'v') ENG.cycleWeather();
    else if (k === 'm') { window.MONSOON_AUDIO.toggleMute(); }
    else if (k === 'r') { ENG.restart(); state = ENG.getState(); }
    else if (k >= '1' && k <= '5') ENG.makeSub(parseInt(k, 10) - 1);
    if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    var k = keyCode(e);
    if (k === 'arrowleft' || k === 'a') input.left = false;
    else if (k === 'arrowright' || k === 'd') input.right = false;
    else if (k === 'arrowup' || k === 'w') input.up = false;
    else if (k === 'arrowdown' || k === 's') input.down = false;
    else if (k === 'shift') input.sprint = false;
  });

  canvas.addEventListener('mousedown', function (e) {
    var r = canvas.getBoundingClientRect();
    var cx = (e.clientX - r.left) * (canvas.width / r.width);
    var cy = (e.clientY - r.top) * (canvas.height / r.height);
    // pitch rect: x 10..868, y 70..410 in canvas space
    if (cx >= 10 && cx <= 868 && cy >= 70 && cy <= 410) {
      input.click = { wx: (cx - 10) / (858 / 105), wy: (cy - 70) / (340 / 68) };
    }
  });

  var last = 0;
  function frame(ts) {
    var dt = 1 / 60;
    if (!staged) {
      ENG.update(input, dt);
      state = ENG.getState();
    } else {
      // Staged screenshot: freeze the match, animate only rain + crowd.
      state.tick++;
    }
    input.passPressed = false;
    input.shootPressed = false;
    input.tacklePressed = false;
    RENDER.render(ctx, state);
    requestAnimationFrame(frame);
  }

  window.MONSOON_AUDIO.rain(true);
  requestAnimationFrame(frame);

  // Test / debug handle for automated play-testing (CDP).
  window.__monsoon = {
    state: function () { return ENG.getState(); },
    engine: ENG,
    input: input,
    shotMode: shotMode,
    skipToFullTime: function () {
      var s = ENG.getState();
      s.elapsed = ENG.MATCH_LEN_SEC - 0.05;
      s.minute = 89.9;
    },
    forceGoal: function () {
      var s = ENG.getState();
      s.ball.x = 103; s.ball.y = 34; s.ball.z = 0;
      s.ball.vx = 0.8; s.ball.vy = 0; s.ball.owner = null;
    }
  };
})();
