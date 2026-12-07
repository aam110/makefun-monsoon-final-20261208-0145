// Monsoon Final — engine: match state, physics, AI, set pieces, stamina,
// offside, fouls/cards, momentum, possession, shot map, campaign progress.
// World pitch is 105 x 68 units. No Math.random / Date: one seeded LCG.
(function () {
  'use strict';
  var D = window.MONSOON_DATA;
  var rng = window.makeRng(20261208);

  var MATCH_LEN_SEC = 150; // 150 real seconds = 90 match minutes
  var GOAL_Y0 = 30, GOAL_Y1 = 38;

  function clonePlayers(team, side) {
    return team.players.map(function (p) {
      return {
        n: p.n, name: p.name, pos: p.pos, side: side,
        hx: p.x, hy: p.y, x: p.x, y: p.y, vx: 0, vy: 0,
        stamina: p.stamina, skill: p.skill, speed: 0.055 + p.skill * 0.00035,
        card: '', fouls: 0, goals: 0, hasBall: false
      };
    });
  }

  function freshState() {
    var s = {
      phase: 'play', tick: 0, elapsed: 0, minute: 0,
      scoreHome: 0, scoreAway: 0,
      ball: { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastShooter: null, noPickup: 0 },
      home: clonePlayers(D.HOME, 'home'),
      away: clonePlayers(D.AWAY, 'away'),
      subsHome: D.HOME.subs.map(function (p) { return { n: p.n, name: p.name, pos: p.pos, stamina: p.stamina, skill: p.skill, used: false }; }),
      subsAway: D.AWAY.subs.map(function (p) { return { n: p.n, name: p.name, pos: p.pos, stamina: p.stamina, skill: p.skill, used: false }; }),
      subsUsed: 0, tactic: 0, weather: 1, setPiece: 0,
      possessionHome: 50, possTicksHome: 0, possTicks: 0,
      momentum: 0, shotsHome: [], shotsAway: [],
      foulsHome: 0, foulsAway: 0, cardsHome: [], cardsAway: [],
      offsides: 0, corners: 0, events: [],
      message: 'Kick-off! Monsoon City vs Tide Rovers — rain lashing down.',
      messageT: 0, goalFlash: 0, scorer: '', controlled: 10,
      shotMode: -1, annotations: [], lastPass: null, celebrate: 0,
      muted: false, fullTime: false, winner: '',
      goalsHomeScorers: [], goalsAwayScorers: []
    };
    return s;
  }

  var state = freshState();

  function logEvent(text) {
    state.events.unshift(state.minute.toFixed(0) + "' " + text);
    if (state.events.length > 6) state.events.length = 6;
  }
  function setMessage(text) { state.message = text; state.messageT = 240; }

  function nearestToBall(list) {
    var best = null, bd = 1e9, i, d;
    for (i = 0; i < list.length; i++) {
      d = Math.hypot(list[i].x - state.ball.x, list[i].y - state.ball.y);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }

  function kickoffReset(scoredSide) {
    var i;
    for (i = 0; i < state.home.length; i++) { state.home[i].x = state.home[i].hx; state.home[i].y = state.home[i].hy; state.home[i].vx = 0; state.home[i].vy = 0; }
    for (i = 0; i < state.away.length; i++) { state.away[i].x = state.away[i].hx; state.away[i].y = state.away[i].hy; state.away[i].vx = 0; state.away[i].vy = 0; }
    state.ball.x = 52.5; state.ball.y = 34; state.ball.z = 0;
    state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
    state.ball.owner = null;
    state.phase = 'play';
    state.celebrate = 0;
    if (scoredSide === 'home') { state.ball.owner = state.away[10]; }
    else if (scoredSide === 'away') { state.ball.owner = state.home[10]; }
  }

  function doGoal(side, scorer) {
    if (side === 'home') {
      state.scoreHome++;
      state.goalsHomeScorers.push(scorer.name);
      scorer.goals++;
      state.shotsHome.push({ x: state.ball.x, y: state.ball.y, goal: true });
    } else {
      state.scoreAway++;
      state.goalsAwayScorers.push(scorer.name);
      scorer.goals++;
      state.shotsAway.push({ x: state.ball.x, y: state.ball.y, goal: true });
    }
    state.phase = 'goal';
    state.goalFlash = 150;
    state.celebrate = 150;
    state.scorer = scorer.name + ' scores!';
    state.momentum += side === 'home' ? 22 : -22;
    if (state.momentum > 100) state.momentum = 100;
    if (state.momentum < -100) state.momentum = -100;
    logEvent('GOAL! ' + scorer.name + ' — ' + state.scoreHome + '–' + state.scoreAway);
    setMessage('GOAL! ' + scorer.name + ' makes it ' + state.scoreHome + '–' + state.scoreAway + '!');
    window.MONSOON_AUDIO.cheer(true);
    window.MONSOON_AUDIO.whistle(1);
  }

  function checkGoal() {
    var b = state.ball;
    if (b.x >= 104.6 && b.y > GOAL_Y0 && b.y < GOAL_Y1 && b.z < 3.2) {
      var shooter = b.lastShooter || nearestToBall(state.home);
      doGoal('home', shooter);
      return true;
    }
    if (b.x <= 0.4 && b.y > GOAL_Y0 && b.y < GOAL_Y1 && b.z < 3.2) {
      var shooter2 = b.lastShooter || nearestToBall(state.away);
      doGoal('away', shooter2);
      return true;
    }
    return false;
  }

  function outOfPlay() {
    var b = state.ball;
    if (b.x > 105 || b.x < 0 || b.y > 68 || b.y < 0) {
      if (b.x > 105 || b.x < 0) {
        // Goal kick / corner
        if ((b.x > 105 && b.owner && b.owner.side === 'home') || (b.x < 0 && b.owner && b.owner.side === 'away')) {
          state.corners++;
          state.setPiece = 0;
          state.phase = 'corner';
          setMessage('Corner! Set-piece routine: near-post flick.');
          logEvent('Corner won — set piece ×3 routine');
        } else {
          setMessage('Goal kick — keeper restarts play.');
          b.x = b.x > 105 ? 96 : 9; b.y = 34; b.vx = 0; b.vy = 0; b.vz = 0;
          state.phase = 'play';
        }
      } else {
        setMessage('Throw-in — play resumes on the flank.');
        b.y = b.y > 68 ? 66 : 2; b.vy = 0;
        state.phase = 'play';
      }
      if (b.x > 105) b.x = 104; if (b.x < 0) b.x = 1;
      if (b.y > 68) b.y = 67; if (b.y < 0) b.y = 1;
    }
  }

  function passBall(from) {
    var mates = from.side === 'home' ? state.home : state.away;
    var dir = from.side === 'home' ? 1 : -1;
    var best = null, bs = -1e9, i, p, dx, dy, score;
    for (i = 0; i < mates.length; i++) {
      p = mates[i];
      if (p === from) continue;
      dx = p.x - from.x; dy = p.y - from.y;
      if (dx * dir < -2) continue;
      score = dx * dir * 2 - Math.abs(dy) * 1.4 + p.skill * 0.1;
      if (score > bs) { bs = score; best = p; }
    }
    if (!best) return;
    // Offside check: receiver beyond second-last defender?
    var defs = from.side === 'home' ? state.away : state.home;
    var sorted = defs.slice().sort(function (a, b) { return from.side === 'home' ? b.x - a.x : a.x - b.x; });
    var secondLast = sorted[1] ? sorted[1].x : 52;
    var offside = from.side === 'home' ? (best.x > secondLast && best.x > 52.5) : (best.x < secondLast && best.x < 52.5);
    state.lastPass = { from: from, to: best, offside: offside };
    var b = state.ball;
    var dist = Math.hypot(best.x - b.x, best.y - b.y);
    var sp = 0.55 + dist * 0.012;
    b.vx = (best.x - b.x) / dist * sp;
    b.vy = (best.y - b.y) / dist * sp;
    b.vz = 0.6;
    b.owner = null;
    b.lastShooter = from;
    b.noPickup = 14; // let the pass travel before anyone can collect it
    state.passTarget = best;
    window.MONSOON_AUDIO.kick(0.4);
    if (offside) {
      state.offsides++;
      state.message = 'OFFSIDE! ' + best.name + ' beyond the last defender.';
      logEvent('Offside — ' + best.name + ' caught by the trap');
      state.phase = 'freekick';
      state.setPiece = 1;
    } else {
      setMessage(from.name + ' → ' + best.name + ' (through-ball lane open)');
    }
  }

  function shootBall(from) {
    var b = state.ball;
    var targetY = GOAL_Y0 + 1 + rng() * (GOAL_Y1 - GOAL_Y0 - 2);
    var dir = from.side === 'home' ? 1 : -1;
    var gx = from.side === 'home' ? 105 : 0;
    var dist = Math.hypot(gx - b.x, targetY - b.y);
    var power = 0.85 + from.skill * 0.004;
    b.vx = (gx - b.x) / dist * power;
    b.vy = (targetY - b.y) / dist * power;
    b.vz = 0.5 + rng() * 0.5; // low rising shot: stays under the bar at the line
    b.lastShooter = from;
    b.owner = null; // the shot must leave the foot and fly
    b.noPickup = 20;
    state.shotFrom = from;
    if (from.side === 'home') state.shotsHome.push({ x: b.x, y: b.y, goal: false });
    else state.shotsAway.push({ x: b.x, y: b.y, goal: false });
    window.MONSOON_AUDIO.kick(1);
    setMessage(from.name + ' shoots! Rising shot through the rain…');
  }

  function tackle(from) {
    var b = state.ball;
    var carrier = b.owner;
    if (!carrier || carrier.side === from.side) return;
    var d = Math.hypot(carrier.x - from.x, carrier.y - from.y);
    if (d > 3.2) return;
    var chance = 0.55 + (from.skill - carrier.skill) * 0.01;
    if (rng() < chance) {
      b.owner = from;
      from.hasBall = true;
      setMessage(from.name + ' wins the tackle — clean!');
      logEvent('Tackle won by ' + from.name);
    } else {
      // Foul?
      if (rng() < 0.45) {
        from.fouls++;
        if (from.side === 'home') { state.foulsHome++; } else { state.foulsAway++; }
        var card = from.fouls >= 2 ? 'yellow' : 'foul';
        if (card === 'yellow') {
          from.card = 'Y';
          if (from.side === 'home') state.cardsHome.push(from.name); else state.cardsAway.push(from.name);
          setMessage('YELLOW CARD — ' + from.name + ' (foul ×' + from.fouls + ')');
          logEvent('Yellow card: ' + from.name);
        } else {
          setMessage('Foul by ' + from.name + ' — free kick.');
          logEvent('Foul: ' + from.name);
        }
        window.MONSOON_AUDIO.whistle(1);
        state.phase = 'freekick';
        state.setPiece = 1;
        b.vx = 0; b.vy = 0; b.vz = 0;
        b.x = carrier.x + 2; b.y = carrier.y;
      }
    }
  }

  function makeSub(index) {
    if (state.subsUsed >= 5) { setMessage('No subs left — all 5 used.'); return; }
    var sub = state.subsHome[index];
    if (!sub || sub.used) { setMessage('Substitute already used.'); return; }
    var tired = null, worst = 101, i;
    for (i = 1; i < state.home.length; i++) {
      if (state.home[i].stamina < worst) { worst = state.home[i].stamina; tired = state.home[i]; }
    }
    if (!tired) return;
    sub.used = true;
    state.subsUsed++;
    var old = tired.name;
    tired.name = sub.name; tired.n = sub.n; tired.stamina = sub.stamina; tired.skill = sub.skill;
    setMessage('SUBSTITUTION ×' + state.subsUsed + ': ' + sub.name + ' on for ' + old);
    logEvent('Sub: ' + sub.name + ' replaces ' + old);
  }

  function cycleTactic() {
    state.tactic = (state.tactic + 1) % D.TACTICS.length;
    setMessage('Tactic: ' + D.TACTICS[state.tactic].name + ' — ' + D.TACTICS[state.tactic].desc);
    logEvent('Tactic switched: ' + D.TACTICS[state.tactic].name);
  }
  function cycleWeather() {
    state.weather = (state.weather + 1) % D.WEATHER.length;
    setMessage('Weather: ' + D.WEATHER[state.weather].name + ' — ' + D.WEATHER[state.weather].desc);
  }

  function aiMove(p, dt) {
    var b = state.ball;
    var tx, ty, sp;
    var tac = D.TACTICS[state.tactic];
    if (p.pos === 'GK') {
      tx = p.side === 'home' ? 5 : 100;
      ty = 34 + (b.y - 34) * 0.35;
      if (Math.abs(b.x - tx) < 18) ty = b.y;
    } else {
      var ballPull = 0.45;
      tx = p.hx + (b.x - p.hx) * ballPull * 0.55;
      ty = p.hy + (b.y - p.hy) * ballPull * 0.55;
      // Press the ball carrier
      var carrier = b.owner;
      if (carrier && carrier.side !== p.side) {
        var d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
        if (d < 16) { tx = carrier.x; ty = carrier.y; }
      }
      if (b.owner === p) { tx = p.x; ty = p.y; }
      // Push up with tactic line
      if (p.side === 'home') tx = Math.min(tx, tac.line + 18);
      else tx = Math.max(tx, 105 - tac.line - 18);
    }
    var dx = tx - p.x, dy = ty - p.y;
    var dist = Math.hypot(dx, dy);
    sp = p.speed * (0.55 + p.stamina / 220);
    if (dist > 0.4) {
      p.vx = dx / dist * sp; p.vy = dy / dist * sp;
    } else { p.vx *= 0.8; p.vy *= 0.8; }
    p.x += p.vx; p.y += p.vy;
    p.x = Math.max(2, Math.min(103, p.x));
    p.y = Math.max(2, Math.min(66, p.y));
    if (dist > 0.4) p.stamina = Math.max(30, p.stamina - 0.004);
  }

  function controlledPlayer() {
    var best = null, bd = 1e9, i, d;
    for (i = 1; i < state.home.length; i++) {
      d = Math.hypot(state.home[i].x - state.ball.x, state.home[i].y - state.ball.y);
      if (d < bd) { bd = d; best = state.home[i]; }
    }
    return best || state.home[10];
  }

  function update(input, dt) {
    if (state.fullTime) return;
    state.tick++;
    state.elapsed += dt;
    state.minute = Math.min(90, state.elapsed / MATCH_LEN_SEC * 90);
    if (state.messageT > 0) state.messageT--;
    if (state.goalFlash > 0) state.goalFlash--;
    if (state.celebrate > 0) state.celebrate--;

    if (state.phase === 'goal') {
      if (state.goalFlash === 0) {
        kickoffReset(state.scoreHome > state.scoreAway ? 'home' : 'away');
        setMessage('Play resumes — ' + state.scoreHome + '–' + state.scoreAway);
      }
      return; // celebration freeze: no physics while the crowd roars
    }
    if (state.phase === 'corner') {
      // Corner routine: ball at corner, then crossed in after a beat
      state.ball.x = 103; state.ball.y = 2; state.ball.z = 0;
      state.ball.vx = 0; state.ball.vy = 0;
      if (state.tick % 120 === 0) {
        state.ball.vx = -0.7; state.ball.vy = 0.55; state.ball.vz = 1.8;
        state.ball.owner = null;
        state.phase = 'play';
        setMessage('Corner swung in — near-post flick!');
      }
      return;
    }
    if (state.phase === 'freekick') {
      if (state.tick % 150 === 0) {
        state.ball.vx = 0.5; state.ball.vy = -0.2; state.ball.vz = 0.8;
        state.ball.owner = null;
        state.phase = 'play';
        setMessage('Free kick taken — play on.');
      }
      return;
    }

    // Possession + momentum drift
    state.possTicks++;
    if (state.ball.owner) {
      if (state.ball.owner.side === 'home') state.possTicksHome++;
      state.possessionHome = Math.round(state.possTicksHome / Math.max(1, state.possTicks) * 100);
    }

    // Controlled player movement
    var ctrl = controlledPlayer();
    state.controlled = ctrl;
    var mx = 0, my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx || my) {
      var len = Math.hypot(mx, my);
      var sprint = input.sprint ? 1.55 : 1;
      var spd = ctrl.speed * 1.9 * sprint * (0.6 + ctrl.stamina / 200);
      ctrl.x += mx / len * spd;
      ctrl.y += my / len * spd;
      ctrl.x = Math.max(2, Math.min(103, ctrl.x));
      ctrl.y = Math.max(2, Math.min(66, ctrl.y));
      if (input.sprint) ctrl.stamina = Math.max(30, ctrl.stamina - 0.03);
    }

    // Ball pickup (blocked briefly after a pass/shot so it can travel)
    var b = state.ball;
    if (b.noPickup > 0) b.noPickup--;
    if (!b.owner && b.noPickup <= 0) {
      var near = nearestToBall(state.home.concat(state.away));
      if (near && Math.hypot(near.x - b.x, near.y - b.y) < 1.6 && b.z < 1.2) {
        b.owner = near;
        b.vx = 0; b.vy = 0; b.vz = 0;
      }
    }
    if (b.owner) {
      var o = b.owner;
      b.x = o.x + (o.side === 'home' ? 1.1 : -1.1);
      b.y = o.y;
      b.z = 0;
      // Dribble: ball follows owner, slight rain skid
      if (o === ctrl && (mx || my)) { b.x = o.x + mx * 0.4; b.y = o.y + my * 0.4; }
    } else {
      // Ball physics: slick pitch = low friction (always < 1), wind pushes
      var w = D.WEATHER[state.weather];
      var fric = 0.982 + (w.slick - 1) * 0.008;
      b.vx *= fric; b.vy *= fric;
      b.vx += w.wind * 0.00012;
      b.x += b.vx; b.y += b.vy;
      if (b.z > 0 || b.vz !== 0) {
        b.z += b.vz;
        b.vz -= 0.09;
        if (b.z <= 0) { b.z = 0; b.vz = 0; }
      }
      if (b.y < 1 || b.y > 67) b.vy *= -0.6;
      if (Math.abs(b.vx) < 0.002 && Math.abs(b.vy) < 0.002) { b.vx = 0; b.vy = 0; }
      if (checkGoal()) return;
      outOfPlay();
    }

    // AI for everyone except the controlled player
    var i;
    for (i = 0; i < state.home.length; i++) {
      if (state.home[i] !== ctrl) aiMove(state.home[i], dt);
    }
    for (i = 0; i < state.away.length; i++) aiMove(state.away[i], dt);

    // Away AI shoots when close to goal
    var st = state.away[10];
    if (b.owner === st && st.x > 88 && rng() < 0.02) shootBall(st);
    var st2 = state.away[7];
    if (b.owner === st2 && st2.x > 90 && rng() < 0.01) shootBall(st2);
    // Away AI passes forward sometimes
    if (b.owner && b.owner.side === 'away' && rng() < 0.004) passBall(b.owner);

    // Actions
    if (input.passPressed && b.owner === ctrl) passBall(ctrl);
    if (input.shootPressed && b.owner === ctrl) shootBall(ctrl);
    if (input.tacklePressed) tackle(ctrl);
    if (input.click) {
      var wx = input.click.wx, wy = input.click.wy;
      if (b.owner === ctrl) {
        if (ctrl.x > 78) shootBall(ctrl);
        else {
          var dx2 = wx - b.x, dy2 = wy - b.y;
          var dd = Math.hypot(dx2, dy2) || 1;
          b.vx = dx2 / dd * 0.7; b.vy = dy2 / dd * 0.7; b.vz = 0.5;
          b.owner = null;
          b.lastShooter = ctrl;
          b.noPickup = 14;
          window.MONSOON_AUDIO.kick(0.5);
          setMessage(ctrl.name + ' plays it toward the click');
        }
      }
      input.click = null;
    }

    // Full time
    if (state.minute >= 90) {
      state.fullTime = true;
      state.phase = 'fulltime';
      state.winner = state.scoreHome > state.scoreAway ? 'Monsoon City FC win the Grand Monsoon Final!'
        : state.scoreAway > state.scoreHome ? 'Tide Rovers steal the Grand Monsoon Final!'
        : 'Honours even — the Grand Monsoon Final ends level!';
      logEvent('FULL TIME: ' + state.scoreHome + '–' + state.scoreAway);
      window.MONSOON_AUDIO.whistle(3);
      window.MONSOON_AUDIO.cheer(true);
    }
  }

  function restart() {
    var keepShot = state.shotMode;
    state = freshState();
    state.shotMode = keepShot;
  }

  // ---- Screenshot staging: deterministic scenes per ?shot= ----
  function stageShot(n) {
    state.shotMode = n;
    var i;
    if (n === 0) {
      // Kickoff open play: spec sentence + rain + annotations
      state.minute = 0.2; state.elapsed = 0.33;
      state.ball.x = 52.5; state.ball.y = 34; state.ball.owner = state.home[10];
      state.home[10].x = 51; state.home[10].y = 34;
      state.home[6].x = 44; state.home[6].y = 14;
      state.away[10].x = 58; state.away[10].y = 30;
      state.weather = 1;
      state.annotations = [
        { x: 58, y: 22, text: 'Through-ball lane — Arif Hidayat makes the run' },
        { x: 40, y: 48, text: 'Offside line — last defender Viktor Lindqvist' },
        { x: 30, y: 12, text: 'High Press ×4 — front line hunts in pairs' },
        { x: 70, y: 52, text: 'Slick pitch — passes skid 25% further' }
      ];
      setMessage('Kick-off! Grand Monsoon Final — downpour at Stadion Hujan Lebat.');
    } else if (n === 1) {
      // Set piece: corner routine
      state.minute = 34; state.elapsed = 34 / 90 * MATCH_LEN_SEC;
      state.scoreHome = 1; state.scoreAway = 0;
      state.phase = 'corner';
      state.corners = 3;
      state.setPiece = 0;
      state.ball.x = 103; state.ball.y = 2;
      state.home[2].x = 96; state.home[2].y = 30;
      state.home[3].x = 96; state.home[3].y = 38;
      state.home[10].x = 98; state.home[10].y = 34;
      state.home[7].x = 100; state.home[7].y = 6;
      state.away[0].x = 99; state.away[0].y = 34;
      state.away[2].x = 97; state.away[2].y = 31;
      state.away[3].x = 97; state.away[3].y = 37;
      state.shotsHome.push({ x: 88, y: 30, goal: true }, { x: 80, y: 40, goal: false });
      state.shotsAway.push({ x: 20, y: 30, goal: false });
      state.possessionHome = 58; state.possTicksHome = 58; state.possTicks = 100;
      state.momentum = 18;
      state.annotations = [
        { x: 88, y: 18, text: 'Set piece ×3 — Corner: near-post flick routine' },
        { x: 70, y: 50, text: 'Offside line held by Tide Rovers back four' },
        { x: 40, y: 14, text: 'Free Kick + Penalty routines in the book' },
        { x: 96, y: 46, text: 'Arif Hidayat attacks the near post' }
      ];
      setMessage('Corner ×3 — Monsoon City lead 1–0. Near-post flick routine!');
      logEvent("34' GOAL! Arif Hidayat — 1–0");
    } else if (n === 2) {
      // Goal moment: ball in the net, crowd roaring
      state.minute = 78; state.elapsed = 78 / 90 * MATCH_LEN_SEC;
      state.scoreHome = 2; state.scoreAway = 1;
      state.phase = 'goal';
      state.goalFlash = 150; state.celebrate = 150;
      state.scorer = 'Rizky Ramadhan scores!';
      state.ball.x = 104; state.ball.y = 34; state.ball.z = 0.5;
      state.home[6].x = 92; state.home[6].y = 32;
      state.home[10].x = 88; state.home[10].y = 36;
      state.away[0].x = 100; state.away[0].y = 36;
      state.shotsHome.push({ x: 88, y: 30, goal: true }, { x: 80, y: 40, goal: false }, { x: 92, y: 33, goal: true });
      state.shotsAway.push({ x: 20, y: 30, goal: false }, { x: 14, y: 38, goal: true });
      state.possessionHome = 54; state.possTicksHome = 54; state.possTicks = 100;
      state.momentum = 34;
      state.foulsHome = 6; state.foulsAway = 8;
      state.cardsAway.push('Marco Bellini');
      state.goalsHomeScorers = ['Arif Hidayat', 'Rizky Ramadhan'];
      state.goalsAwayScorers = ['Rafael Duarte'];
      state.annotations = [
        { x: 84, y: 16, text: 'GOAL! Rising shot — Rizky Ramadhan, 78th minute' },
        { x: 46, y: 52, text: 'Momentum +34 — crowd on its feet' },
        { x: 20, y: 12, text: 'Shot map: 3 on target, 2 goals' }
      ];
      setMessage('GOAL! Rizky Ramadhan makes it 2–1! The crowd erupts!');
      logEvent("78' GOAL! Rizky Ramadhan — 2–1");
      logEvent("61' GOAL! Rafael Duarte — 1–1");
      logEvent("34' GOAL! Arif Hidayat — 1–0");
    } else if (n === 3) {
      // Full-time results screen
      state.minute = 90; state.elapsed = MATCH_LEN_SEC;
      state.scoreHome = 3; state.scoreAway = 1;
      state.fullTime = true;
      state.phase = 'fulltime';
      state.winner = 'Monsoon City FC win the Grand Monsoon Final!';
      state.ball.x = 52.5; state.ball.y = 34;
      state.possessionHome = 56; state.possTicksHome = 56; state.possTicks = 100;
      state.momentum = 42;
      state.foulsHome = 7; state.foulsAway = 9;
      state.cardsAway.push('Marco Bellini');
      state.cardsHome.push('Eko Wijaya');
      state.goalsHomeScorers = ['Arif Hidayat', 'Rizky Ramadhan', 'Putra Mahesa'];
      state.goalsAwayScorers = ['Rafael Duarte'];
      state.shotsHome.push({ x: 88, y: 30, goal: true }, { x: 80, y: 40, goal: false }, { x: 92, y: 33, goal: true }, { x: 84, y: 36, goal: true });
      state.shotsAway.push({ x: 20, y: 30, goal: false }, { x: 14, y: 38, goal: true });
      state.corners = 5; state.offsides = 2;
      state.subsUsed = 3;
      state.annotations = [];
      setMessage('FULL TIME — Monsoon City FC 3–1 Tide Rovers!');
      logEvent("90' FULL TIME: 3–1");
      logEvent("84' GOAL! Putra Mahesa — 3–1");
      logEvent("78' GOAL! Rizky Ramadhan — 2–1");
    }
    for (i = 0; i < state.home.length; i++) { if (state.home[i].stamina > 70) state.home[i].stamina = 62 + (i * 3) % 28; }
    for (i = 0; i < state.away.length; i++) { if (state.away[i].stamina > 70) state.away[i].stamina = 58 + (i * 5) % 30; }
  }

  window.MONSOON_ENGINE = {
    getState: function () { return state; },
    freshState: freshState,
    update: update,
    passBall: passBall,
    shootBall: shootBall,
    tackle: tackle,
    makeSub: makeSub,
    cycleTactic: cycleTactic,
    cycleWeather: cycleWeather,
    restart: restart,
    stageShot: stageShot,
    setMessage: setMessage,
    MATCH_LEN_SEC: MATCH_LEN_SEC
  };
})();
