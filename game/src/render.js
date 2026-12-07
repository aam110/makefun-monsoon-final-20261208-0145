// Monsoon Final — render: every pixel on the 1280x480 canvas.
// Pitch + stands + crowd + floodlights + rain + players + ball + HUD panel
// + annotations + shot map + minimap + full-time results. Procedural only.
(function () {
  'use strict';
  var D = window.MONSOON_DATA;
  var W = 1280, H = 480;
  var PX = 10, PY = 70, PW = 858, PH = 340; // pitch rect
  var HX = 880, HW = 392;                    // HUD panel rect
  var SX = PW / 105, SY = PH / 68;
  var rngTex = window.makeRng(777);
  var rngCrowd = window.makeRng(4242);
  var rngRain = window.makeRng(99);

  function wx(x) { return PX + x * SX; }
  function wy(y) { return PY + y * SY; }

  // ---- precomputed texture + crowd + rain seeds (deterministic) ----
  var grass = null;
  function buildGrass() {
    grass = document.createElement('canvas');
    grass.width = PW; grass.height = PH;
    var g = grass.getContext('2d');
    var i, s;
    for (i = 0; i < 15; i++) {
      g.fillStyle = i % 2 === 0 ? '#1d7a33' : '#227f38';
      g.fillRect(Math.floor(i * PW / 15), 0, Math.ceil(PW / 15), PH);
    }
    for (i = 0; i < 2600; i++) {
      s = rngTex();
      g.fillStyle = s > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      g.fillRect(Math.floor(rngTex() * PW), Math.floor(rngTex() * PH), 2, 2);
    }
    // worn patches near goals + centre
    g.fillStyle = 'rgba(120,90,40,0.18)';
    g.beginPath(); g.ellipse(40, PH / 2, 46, 60, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(PW - 40, PH / 2, 46, 60, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(PW / 2, PH / 2, 60, 40, 0, 0, 7); g.fill();
  }

  var crowdTop = [], crowdBot = [];
  function buildCrowd() {
    var i, colors = ['#ff5a5a', '#ffd23e', '#5aa9ff', '#ffffff', '#7CFC00', '#ff9f1c', '#e07bff', '#222222'];
    for (i = 0; i < 900; i++) {
      crowdTop.push({ x: 10 + rngCrowd() * 858, y: 10 + rngCrowd() * 50, c: colors[Math.floor(rngCrowd() * colors.length)], s: 2 + rngCrowd() * 2 });
    }
    for (i = 0; i < 900; i++) {
      crowdBot.push({ x: 10 + rngCrowd() * 858, y: 420 + rngCrowd() * 50, c: colors[Math.floor(rngCrowd() * colors.length)], s: 2 + rngCrowd() * 2 });
    }
  }

  var rainDrops = [];
  function buildRain() {
    var i;
    for (i = 0; i < 420; i++) {
      rainDrops.push({ x: rngRain() * W, y: rngRain() * H, l: 8 + rngRain() * 14, v: 9 + rngRain() * 7 });
    }
  }

  function surname(name) {
    var parts = name.split(' ');
    return parts[parts.length - 1];
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawPitch(g, st) {
    // grass
    if (!grass) buildGrass();
    g.drawImage(grass, PX, PY);
    // floodlight pools (living light)
    var pools = [[140, 130], [730, 130], [140, 380], [730, 380], [440, 240]];
    var i, gr;
    for (i = 0; i < pools.length; i++) {
      gr = g.createRadialGradient(pools[i][0], pools[i][1], 8, pools[i][0], pools[i][1], 190);
      gr.addColorStop(0, 'rgba(255,244,180,0.20)');
      gr.addColorStop(1, 'rgba(255,244,180,0)');
      g.fillStyle = gr;
      g.fillRect(PX, PY, PW, PH);
    }
    // markings
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    g.lineWidth = 2;
    g.strokeRect(PX, PY, PW, PH);
    g.beginPath(); g.moveTo(PX + PW / 2, PY); g.lineTo(PX + PW / 2, PY + PH); g.stroke();
    g.beginPath(); g.arc(PX + PW / 2, PY + PH / 2, 42, 0, 7); g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(PX + PW / 2, PY + PH / 2, 3, 0, 7); g.fill();
    // penalty boxes
    g.strokeRect(PX, PY + PH / 2 - 78, 92, 156);
    g.strokeRect(PX + PW - 92, PY + PH / 2 - 78, 92, 156);
    g.strokeRect(PX, PY + PH / 2 - 42, 38, 84);
    g.strokeRect(PX + PW - 38, PY + PH / 2 - 42, 38, 84);
    g.beginPath(); g.arc(PX + 92, PY + PH / 2, 3, 0, 7); g.fill();
    g.beginPath(); g.arc(PX + PW - 92, PY + PH / 2, 3, 0, 7); g.fill();
    // corner arcs
    var cx, cy;
    var corners = [[PX, PY], [PX + PW, PY], [PX, PY + PH], [PX + PW, PY + PH]];
    for (i = 0; i < 4; i++) {
      cx = corners[i][0]; cy = corners[i][1];
      g.beginPath(); g.arc(cx, cy, 12, 0, 7); g.stroke();
    }
    // goals (white frames + net)
    g.fillStyle = '#ffffff';
    g.fillRect(PX - 12, wy(30), 12, wy(38) - wy(30));
    g.fillRect(PX + PW, wy(30), 12, wy(38) - wy(30));
    g.strokeStyle = '#dfe6ee'; g.lineWidth = 1;
    for (i = 0; i < 5; i++) {
      g.beginPath(); g.moveTo(PX - 12, wy(30) + i * 8); g.lineTo(PX, wy(30) + i * 8); g.stroke();
      g.beginPath(); g.moveTo(PX + PW + 12, wy(30) + i * 8); g.lineTo(PX + PW, wy(30) + i * 8); g.stroke();
    }
    // offside line (dashed, home attacking right)
    if (st.annotations.length > 0 || st.phase !== 'fulltime') {
      var defs = st.away.slice().sort(function (a, b) { return b.x - a.x; });
      var lx = defs[1] ? defs[1].x : 85;
      g.strokeStyle = 'rgba(255,210,62,0.85)';
      g.setLineDash([6, 5]);
      g.beginPath(); g.moveTo(wx(lx), PY); g.lineTo(wx(lx), PY + PH); g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#ffd23e';
      g.font = 'bold 9px Verdana';
      g.fillText('OFFSIDE LINE', wx(lx) + 4, PY + 12);
    }
  }

  function drawStands(g, st) {
    if (crowdTop.length === 0) buildCrowd();
    var i, d, wave = st.celebrate > 0 ? Math.sin(st.tick * 0.35) * 3 : 0;
    g.fillStyle = '#12233a';
    g.fillRect(10, 8, 858, 54);
    g.fillRect(10, 418, 858, 54);
    g.fillStyle = '#0d1a2c';
    g.fillRect(10, 8, 858, 6);
    g.fillRect(10, 466, 858, 6);
    for (i = 0; i < crowdTop.length; i++) {
      d = crowdTop[i];
      g.fillStyle = d.c;
      g.fillRect(d.x, d.y + (i % 7 === 0 ? wave : 0), d.s, d.s);
    }
    for (i = 0; i < crowdBot.length; i++) {
      d = crowdBot[i];
      g.fillStyle = d.c;
      g.fillRect(d.x, d.y + (i % 7 === 0 ? -wave : 0), d.s, d.s);
    }
    // banners
    g.font = 'bold 11px Verdana';
    g.fillStyle = '#ffd23e';
    g.fillText('★ MONSOON CITY ULTRAS ★', 330, 30);
    g.fillStyle = '#ff8a8a';
    g.fillText('TIDE ROVERS AWAY END', 640, 446);
    g.fillStyle = '#9fd8ff';
    g.fillText(D.STADIUM.name.toUpperCase() + '  •  ' + D.STADIUM.attendance.toLocaleString('en-US') + ' / ' + D.STADIUM.capacity.toLocaleString('en-US'), 24, 446);
    // ad boards
    var j;
    g.font = 'bold 9px Verdana';
    for (j = 0; j < 6; j++) {
      g.fillStyle = j % 2 === 0 ? '#0b3d91' : '#7a1010';
      g.fillRect(14 + j * 144, 63, 138, 7);
      g.fillStyle = '#ffffff';
      g.fillText(D.ADS[j], 20 + j * 144, 69.5);
      g.fillStyle = j % 2 === 0 ? '#7a1010' : '#0b3d91';
      g.fillRect(14 + j * 144, 411, 138, 7);
      g.fillStyle = '#ffffff';
      g.fillText(D.ADS[(j + 3) % 6], 20 + j * 144, 417.5);
    }
    // floodlight towers
    var towers = [[16, 10], [852, 10], [16, 462], [852, 462]];
    for (i = 0; i < 4; i++) {
      g.fillStyle = '#c8d4e0';
      g.fillRect(towers[i][0], towers[i][1], 4, 10);
      g.fillStyle = '#fff6b0';
      g.beginPath(); g.arc(towers[i][0] + 2, towers[i][1], 5, 0, 7); g.fill();
    }
  }

  function drawPlayer(g, p, st, isCtrl) {
    var x = wx(p.x), y = wy(p.y);
    var col = p.side === 'home' ? D.HOME.kit : D.AWAY.kit;
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(x + 2, y + 7, 8, 3, 0, 0, 7); g.fill();
    // ring for controlled player
    if (isCtrl) {
      g.strokeStyle = '#ffd23e'; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke();
    }
    if (p.card === 'Y') {
      g.fillStyle = '#ffd23e';
      g.fillRect(x + 8, y - 12, 5, 7);
    }
    g.fillStyle = col;
    g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke();
    g.fillStyle = '#ffffff';
    g.font = 'bold 8px Verdana';
    g.textAlign = 'center';
    g.fillText(String(p.n), x, y + 3);
    g.textAlign = 'left';
    // name label
    g.font = '8px Verdana';
    g.fillStyle = 'rgba(0,0,0,0.65)';
    var nm = surname(p.name) + ' ' + p.n;
    var tw = g.measureText(nm).width;
    g.fillRect(x - tw / 2 - 2, y + 10, tw + 4, 10);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.fillText(nm, x, y + 18);
    g.textAlign = 'left';
    // stamina pip
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(x - 8, y - 14, 16, 3);
    g.fillStyle = p.stamina > 60 ? '#7CFC00' : p.stamina > 45 ? '#ffd23e' : '#ff5a5a';
    g.fillRect(x - 8, y - 14, 16 * p.stamina / 100, 3);
  }

  function drawBall(g, st) {
    var b = st.ball;
    var x = wx(b.x), y = wy(b.y) - b.z * 6;
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath(); g.ellipse(wx(b.x) + 1, wy(b.y) + 4, 6, 2.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill();
    g.strokeStyle = '#111111'; g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.stroke();
    g.fillStyle = '#111111';
    g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
    // motion trail
    if (Math.abs(b.vx) > 0.2 || Math.abs(b.vy) > 0.2) {
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.beginPath();
      g.moveTo(x - b.vx * 22, y - b.vy * 22);
      g.lineTo(x, y);
      g.stroke();
    }
  }

  function drawAnnotations(g, st) {
    var i, a, ax, ay, bx, by;
    g.font = 'bold 10px Verdana';
    for (i = 0; i < st.annotations.length; i++) {
      a = st.annotations[i];
      ax = wx(a.x); ay = wy(a.y);
      bx = Math.max(PX + 4, Math.min(PX + PW - 250, ax - 120));
      by = ay < PY + PH / 2 ? ay - 34 : ay + 26;
      g.strokeStyle = '#ffd23e'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx + 8, by + 8); g.stroke();
      g.fillStyle = '#ffd23e';
      g.beginPath(); g.arc(ax, ay, 3.5, 0, 7); g.fill();
      var tw = g.measureText(a.text).width;
      g.fillStyle = 'rgba(6,18,31,0.92)';
      roundRect(g, bx, by, tw + 14, 20, 4); g.fill();
      g.strokeStyle = '#ffd23e'; g.stroke();
      g.fillStyle = '#ffe9a8';
      g.fillText(a.text, bx + 7, by + 13.5);
    }
    // pass lane arrow from last pass
    if (st.lastPass && st.tick - (st.lastPassTick || 0) < 200) {
      var f = st.lastPass.from, t = st.lastPass.to;
      g.strokeStyle = st.lastPass.offside ? '#ff5a5a' : '#7CFC00';
      g.lineWidth = 2; g.setLineDash([7, 4]);
      g.beginPath(); g.moveTo(wx(f.x), wy(f.y)); g.lineTo(wx(t.x), wy(t.y)); g.stroke();
      g.setLineDash([]);
    }
  }

  function drawRain(g, st) {
    if (rainDrops.length === 0) buildRain();
    var w = D.WEATHER[st.weather];
    var i, d, x, y;
    g.strokeStyle = 'rgba(190,220,255,0.4)';
    g.lineWidth = 1;
    g.beginPath();
    for (i = 0; i < w.rain; i++) {
      d = rainDrops[i % rainDrops.length];
      x = (d.x + st.tick * 0.6) % W;
      y = (d.y + st.tick * d.v * 0.12) % H;
      g.moveTo(x, y);
      g.lineTo(x - 3, y + d.l);
    }
    g.stroke();
    // reflections: glossy streaks on the pitch
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (i = 0; i < 8; i++) {
      var rx = PX + ((i * 173 + st.tick * 2) % PW);
      g.fillRect(rx, PY, 26, PH);
    }
  }

  function bar(g, x, y, w, h, frac, col, bg) {
    g.fillStyle = bg || 'rgba(255,255,255,0.15)';
    g.fillRect(x, y, w, h);
    g.fillStyle = col;
    g.fillRect(x, y, Math.max(0, Math.min(w, w * frac)), h);
  }

  function drawHUD(g, st) {
    var x0 = HX, y = 8;
    g.fillStyle = 'rgba(5,16,28,0.96)';
    roundRect(g, x0, 8, HW, 464, 8); g.fill();
    g.strokeStyle = '#2c4a68'; g.lineWidth = 1; g.stroke();
    // Title
    g.fillStyle = '#ffd23e';
    g.font = 'bold 15px Verdana';
    g.fillText('MONSOON FINAL', x0 + 12, y + 19);
    g.fillStyle = '#9fd8ff';
    g.font = '9px Verdana';
    g.fillText(D.STADIUM.name + ' • ' + D.STADIUM.surface, x0 + 12, y + 32);
    g.fillStyle = '#ffd23e';
    g.font = 'bold 9px Verdana';
    g.fillText('22 PLAYERS • 4 TACTICS • 3 SET PIECES • 5 SUBS • 5 TOURNAMENTS', x0 + 12, y + 43);
    y += 48;
    // Scoreboard + clock
    g.fillStyle = '#0b2a4a';
    roundRect(g, x0 + 8, y, HW - 16, 46, 6); g.fill();
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px Verdana';
    g.fillText('MNC  ' + st.scoreHome + ' – ' + st.scoreAway + '  TDR', x0 + 16, y + 24);
    g.font = 'bold 15px Verdana';
    g.fillStyle = '#ffd23e';
    var mm = Math.floor(st.minute), ss = Math.floor((st.minute - mm) * 60);
    g.fillText((mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss, x0 + 268, y + 23);
    g.font = '9px Verdana';
    g.fillStyle = '#cfe8ff';
    g.fillText('Monsoon City FC  vs  Tide Rovers', x0 + 16, y + 39);
    g.fillText(st.fullTime ? 'FULL TIME' : (st.minute < 45 ? '1st half • live' : '2nd half • live'), x0 + 268, y + 39);
    y += 52;
    // Weather + tactic
    var wthr = D.WEATHER[st.weather], tac = D.TACTICS[st.tactic];
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Weather ×3: ' + wthr.name + '  (wind ' + wthr.wind + ' • slick ×' + wthr.slick + ')', x0 + 12, y + 10);
    g.font = '10px Verdana'; g.fillStyle = '#cfe8ff';
    g.fillText('Tactic ×4: ' + tac.name + ' — ' + tac.desc + '  [T]', x0 + 12, y + 23);
    g.fillText('Set piece ×3: ' + D.SET_PIECES[st.setPiece].name + ' — ' + D.SET_PIECES[st.setPiece].desc, x0 + 12, y + 35);
    y += 40;
    // Momentum + possession
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Momentum', x0 + 12, y + 9);
    var mom = (st.momentum + 100) / 200;
    bar(g, x0 + 90, y + 1, 180, 9, mom, '#1e6fff');
    g.fillStyle = '#ffd23e';
    g.fillText((st.momentum >= 0 ? '+' : '') + st.momentum, x0 + 278, y + 10);
    g.fillStyle = '#cfe8ff'; g.font = '9px Verdana';
    g.fillText('MNC', x0 + 90, y + 21);
    g.fillText('TDR', x0 + 252, y + 21);
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Possession  ' + st.possessionHome + '% – ' + (100 - st.possessionHome) + '%', x0 + 12, y + 35);
    bar(g, x0 + 12, y + 40, 180, 7, st.possessionHome / 100, '#1e6fff');
    bar(g, x0 + 192, y + 40, 180, 7, (100 - st.possessionHome) / 100, '#e5322d');
    y += 50;
    // Stamina (home XI)
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Stamina — Monsoon City XI (sprint drains, subs restore)', x0 + 12, y + 9);
    var i, p;
    for (i = 0; i < 11; i++) {
      p = st.home[i];
      var col = i < 6 ? 0 : 1;
      var row = i < 6 ? i : i - 6;
      var bx = col === 0 ? x0 + 12 : x0 + 200;
      var yy = y + 14 + row * 7.8;
      g.fillStyle = '#cfe8ff'; g.font = '8px Verdana';
      g.fillText(p.n + ' ' + surname(p.name), bx, yy + 3);
      bar(g, bx + 96, yy, 62, 5, p.stamina / 100, p.stamina > 60 ? '#7CFC00' : p.stamina > 45 ? '#ffd23e' : '#ff5a5a');
      g.fillStyle = '#9fd8ff';
      g.fillText(Math.round(p.stamina) + '', bx + 162, yy + 3);
      if (p.card) { g.fillStyle = '#ffd23e'; g.fillRect(bx + 178, yy - 2, 6, 8); }
    }
    y += 64;
    // Subs
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Substitutes ×5  (keys 1–5, used ' + st.subsUsed + '/5)', x0 + 12, y + 9);
    g.font = '9px Verdana'; g.fillStyle = '#cfe8ff';
    var subsTxt = st.subsHome.map(function (s, k) { return (k + 1) + ' ' + s.name + (s.used ? ' ✓' : ''); }).join('  •  ');
    g.fillText(subsTxt.slice(0, 62), x0 + 12, y + 21);
    g.fillText(subsTxt.slice(62), x0 + 12, y + 32);
    y += 36;
    // Minimap + shot map side by side
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Minimap', x0 + 12, y + 9);
    g.fillText('Shot map — MNC ' + st.shotsHome.length + ' • TDR ' + st.shotsAway.length, x0 + 200, y + 9);
    var mmx = x0 + 12, mmy = y + 13, mmw = 170, mmh = 40;
    g.fillStyle = '#1d7a33'; g.fillRect(mmx, mmy, mmw, mmh);
    g.strokeStyle = '#ffffff'; g.strokeRect(mmx, mmy, mmw, mmh);
    var j;
    for (j = 0; j < st.home.length; j++) { g.fillStyle = '#1e6fff'; g.fillRect(mmx + st.home[j].x / 105 * mmw - 2, mmy + st.home[j].y / 68 * mmh - 2, 4, 4); }
    for (j = 0; j < st.away.length; j++) { g.fillStyle = '#ff5a5a'; g.fillRect(mmx + st.away[j].x / 105 * mmw - 2, mmy + st.away[j].y / 68 * mmh - 2, 4, 4); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(mmx + st.ball.x / 105 * mmw, mmy + st.ball.y / 68 * mmh, 3, 0, 7); g.fill();
    var smx = x0 + 200, smy = y + 13, smw = 170, smh = 40;
    g.fillStyle = '#0b2a4a'; g.fillRect(smx, smy, smw, smh);
    g.strokeStyle = '#ffffff'; g.strokeRect(smx, smy, smw, smh);
    for (j = 0; j < st.shotsHome.length; j++) {
      var s1 = st.shotsHome[j];
      g.fillStyle = s1.goal ? '#7CFC00' : '#9fd8ff';
      g.beginPath(); g.arc(smx + s1.x / 105 * smw, smy + s1.y / 68 * smh, s1.goal ? 4 : 2.5, 0, 7); g.fill();
    }
    for (j = 0; j < st.shotsAway.length; j++) {
      var s2 = st.shotsAway[j];
      g.fillStyle = s2.goal ? '#ffd23e' : '#ff8a8a';
      g.beginPath(); g.arc(smx + s2.x / 105 * smw, smy + s2.y / 68 * smh, s2.goal ? 4 : 2.5, 0, 7); g.fill();
    }
    y += 58;
    // Fouls / cards / events
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Fouls ' + st.foulsHome + '–' + st.foulsAway + '  •  Cards: MNC ' + st.cardsHome.length + '  TDR ' + st.cardsAway.length + '  •  Offsides ' + st.offsides + '  •  Corners ' + st.corners, x0 + 12, y + 9);
    g.font = '9px Verdana'; g.fillStyle = '#cfe8ff';
    for (i = 0; i < Math.min(2, st.events.length); i++) {
      g.fillText(st.events[i], x0 + 12, y + 21 + i * 11);
    }
    y += 34;
    // Campaign
    g.fillStyle = '#ffffff'; g.font = 'bold 11px Verdana';
    g.fillText('Campaign ×5 — Monsoon Cup road to the Final', x0 + 12, y + 9);
    g.font = '9px Verdana';
    for (i = 0; i < D.CAMPAIGN.length; i++) {
      var c = D.CAMPAIGN[i];
      g.fillStyle = i === 4 ? '#ffd23e' : '#cfe8ff';
      g.fillText((i + 1) + '. ' + c.name + ' vs ' + c.opp + ' — ' + c.result + '  [' + c.medal + ']', x0 + 12, y + 21 + i * 10);
    }
    y += 21 + 5 * 10 + 2;
    // Legend (one line; full controls are in the page help bar)
    g.fillStyle = '#9fd8ff'; g.font = '9px Verdana';
    g.fillText('Legend: blue MNC • red TDR • gold ring = you • yellow = card • dashed = offside', x0 + 12, y + 8);
    // Message ticker at bottom of HUD
    if (st.message) {
      g.fillStyle = '#ffd23e'; g.font = 'bold 10px Verdana';
      var msg = st.message.length > 52 ? st.message.slice(0, 52) + '…' : st.message;
      g.fillText('▶ ' + msg, x0 + 12, 462);
    }
  }

  function drawGoalBanner(g, st) {
    if (st.goalFlash <= 0 && st.phase !== 'goal') return;
    var cx = PX + PW / 2, cy = PY + PH / 2;
    g.fillStyle = 'rgba(6,18,31,0.85)';
    roundRect(g, cx - 210, cy - 46, 420, 92, 10); g.fill();
    g.strokeStyle = '#ffd23e'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffd23e';
    g.font = 'bold 44px Verdana';
    g.textAlign = 'center';
    g.fillText('GOAL!', cx, cy + 2);
    g.font = 'bold 14px Verdana';
    g.fillStyle = '#ffffff';
    g.fillText(st.scorer + '   ' + st.scoreHome + '–' + st.scoreAway, cx, cy + 28);
    g.textAlign = 'left';
  }

  function drawFullTime(g, st) {
    var x = PX + 30, y = PY + 12, w = PW - 60, h = PH - 24;
    g.fillStyle = 'rgba(5,16,28,0.96)';
    roundRect(g, x, y, w, h, 10); g.fill();
    g.strokeStyle = '#ffd23e'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#ffd23e';
    g.font = 'bold 26px Verdana';
    g.textAlign = 'center';
    g.fillText('FULL TIME — ' + st.scoreHome + '–' + st.scoreAway, x + w / 2, y + 38);
    g.font = 'bold 13px Verdana';
    g.fillStyle = '#ffffff';
    g.fillText(st.winner, x + w / 2, y + 62);
    g.textAlign = 'left';
    // medals
    g.font = 'bold 12px Verdana';
    g.fillStyle = '#ffd23e';
    g.fillText('🏆 MEDALS', x + 24, y + 92);
    g.fillStyle = '#ffffff'; g.font = '11px Verdana';
    g.fillText('🥇 Champions — Monsoon City FC (Grand Monsoon Final)', x + 24, y + 110);
    g.fillText('🥈 Runners-up — Tide Rovers', x + 24, y + 126);
    g.fillText('🥉 Best player — Arif Hidayat (9 goals, Golden Boot)', x + 24, y + 142);
    // top scorers
    g.fillStyle = '#ffd23e'; g.font = 'bold 12px Verdana';
    g.fillText('TOP SCORERS', x + 430, y + 92);
    g.fillStyle = '#ffffff'; g.font = '11px Verdana';
    var i;
    for (i = 0; i < D.TOP_SCORERS.length; i++) {
      var t = D.TOP_SCORERS[i];
      g.fillText((i + 1) + '. ' + t.name + ' (' + t.team + ') — ' + t.goals + ' goals', x + 430, y + 110 + i * 16);
    }
    // campaign table
    g.fillStyle = '#ffd23e'; g.font = 'bold 12px Verdana';
    g.fillText('CAMPAIGN — 5 MATCHES', x + 24, y + 172);
    g.fillStyle = '#ffffff'; g.font = '11px Verdana';
    for (i = 0; i < D.CAMPAIGN.length; i++) {
      var c = D.CAMPAIGN[i];
      var res = i === 4 ? 'W 3–1' : c.result;
      g.fillText((i + 1) + '. ' + c.name + ' — ' + res + '  [' + (i === 4 ? 'Gold' : c.medal) + ']', x + 24, y + 190 + i * 16);
    }
    // scorers this match
    g.fillStyle = '#ffd23e'; g.font = 'bold 12px Verdana';
    g.fillText('THIS MATCH', x + 470, y + 196);
    g.fillStyle = '#ffffff'; g.font = '11px Verdana';
    g.fillText('MNC: ' + (st.goalsHomeScorers.join(', ') || '—'), x + 470, y + 214);
    g.fillText('TDR: ' + (st.goalsAwayScorers.join(', ') || '—'), x + 470, y + 230);
    g.fillText('Possession ' + st.possessionHome + '%–' + (100 - st.possessionHome) + '%', x + 470, y + 246);
    g.fillText('Shots ' + st.shotsHome.length + '–' + st.shotsAway.length + '  •  Fouls ' + st.foulsHome + '–' + st.foulsAway, x + 470, y + 262);
    g.fillStyle = '#9fd8ff'; g.font = '10px Verdana';
    g.fillText('Press R to play again — the monsoon never stops.', x + 24, y + h - 16);
  }

  function render(ctx, st) {
    var g = ctx;
    g.fillStyle = '#06121f';
    g.fillRect(0, 0, W, H);
    drawStands(g, st);
    drawPitch(g, st);
    var i, ctrl = st.controlled;
    for (i = 0; i < st.away.length; i++) drawPlayer(g, st.away[i], st, false);
    for (i = 0; i < st.home.length; i++) drawPlayer(g, st.home[i], st, st.home[i] === ctrl);
    drawBall(g, st);
    drawAnnotations(g, st);
    drawGoalBanner(g, st);
    if (st.fullTime) drawFullTime(g, st);
    drawRain(g, st);
    drawHUD(g, st);
  }

  window.MONSOON_RENDER = { render: render, W: W, H: H };
})();
