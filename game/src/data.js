// Monsoon Final — data: every named entity in the game.
// Teams, players, tactics, set pieces, substitutes, weather and the campaign.
// All names are original inventions for this game.
(function () {
  'use strict';

  // Deterministic seeded PRNG (no Math.random, no Date) so every match
  // replays identically from the same seed.
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  window.makeRng = makeRng;

  var HOME = {
    name: 'Monsoon City FC', short: 'MNC', kit: '#1e6fff', kit2: '#ffd23e',
    coach: 'Coach Dewa Prasetyo', style: 'High Press',
    players: [
      { n: 1,  name: 'Bima Sakti',     pos: 'GK',  x: 6,  y: 34, stamina: 96, skill: 88 },
      { n: 2,  name: 'Raka Anggara',   pos: 'RB',  x: 24, y: 12, stamina: 91, skill: 79 },
      { n: 3,  name: 'Dimas Prasaja',  pos: 'CB',  x: 20, y: 27, stamina: 90, skill: 82 },
      { n: 4,  name: 'Agus Santoso',   pos: 'CB',  x: 20, y: 41, stamina: 89, skill: 81 },
      { n: 5,  name: 'Fajar Nugroho',  pos: 'LB',  x: 24, y: 56, stamina: 92, skill: 78 },
      { n: 6,  name: 'Eko Wijaya',     pos: 'DM',  x: 36, y: 34, stamina: 88, skill: 84 },
      { n: 7,  name: 'Rizky Ramadhan', pos: 'RM',  x: 48, y: 12, stamina: 93, skill: 85 },
      { n: 8,  name: 'Andi Kurniawan', pos: 'CM',  x: 46, y: 28, stamina: 90, skill: 86 },
      { n: 9,  name: 'Yoga Saputra',   pos: 'CM',  x: 46, y: 40, stamina: 89, skill: 83 },
      { n: 10, name: 'Putra Mahesa',   pos: 'LM',  x: 48, y: 56, stamina: 91, skill: 84 },
      { n: 11, name: 'Arif Hidayat',   pos: 'ST',  x: 64, y: 34, stamina: 94, skill: 92 }
    ],
    subs: [
      { n: 12, name: 'Taufik Hidayat', pos: 'GK', stamina: 95, skill: 80 },
      { n: 14, name: 'Bagas Prakoso',  pos: 'DF', stamina: 90, skill: 77 },
      { n: 16, name: 'Ilham Maulana',  pos: 'MF', stamina: 92, skill: 82 },
      { n: 19, name: 'Sandi Firmansyah', pos: 'FW', stamina: 93, skill: 86 },
      { n: 21, name: 'Dedi Supriadi',  pos: 'FW', stamina: 91, skill: 84 }
    ]
  };

  var AWAY = {
    name: 'Tide Rovers', short: 'TDR', kit: '#e5322d', kit2: '#ffffff',
    coach: 'Coach Marina Solano', style: 'Counter Attack',
    players: [
      { n: 1,  name: 'Omar Haddad',    pos: 'GK',  x: 99, y: 34, stamina: 95, skill: 87 },
      { n: 2,  name: 'Liam Okafor',    pos: 'RB',  x: 81, y: 56, stamina: 90, skill: 78 },
      { n: 3,  name: 'Viktor Lindqvist', pos: 'CB', x: 85, y: 41, stamina: 89, skill: 81 },
      { n: 4,  name: 'Marco Bellini',  pos: 'CB',  x: 85, y: 27, stamina: 88, skill: 82 },
      { n: 5,  name: 'Kenji Watanabe', pos: 'LB',  x: 81, y: 12, stamina: 91, skill: 79 },
      { n: 6,  name: 'Tomas Novak',    pos: 'DM',  x: 69, y: 34, stamina: 87, skill: 83 },
      { n: 7,  name: 'Diego Ferreira', pos: 'RM',  x: 57, y: 56, stamina: 92, skill: 84 },
      { n: 8,  name: 'Sven Halvorsen', pos: 'CM',  x: 59, y: 40, stamina: 89, skill: 85 },
      { n: 9,  name: 'Pavel Kovac',    pos: 'CM',  x: 59, y: 28, stamina: 88, skill: 84 },
      { n: 10, name: 'Lucas Meyer',    pos: 'LM',  x: 57, y: 12, stamina: 90, skill: 83 },
      { n: 11, name: 'Rafael Duarte',  pos: 'ST',  x: 41, y: 34, stamina: 93, skill: 91 }
    ],
    subs: [
      { n: 12, name: 'Jonas Berg',     pos: 'GK', stamina: 94, skill: 79 },
      { n: 15, name: 'Felix Arnold',   pos: 'DF', stamina: 89, skill: 76 },
      { n: 17, name: 'Noah Petersen',  pos: 'MF', stamina: 90, skill: 81 },
      { n: 18, name: 'Carlos Mendez',  pos: 'FW', stamina: 92, skill: 85 },
      { n: 20, name: 'Adam Kowalski',  pos: 'FW', stamina: 90, skill: 83 }
    ]
  };

  var TACTICS = [
    { id: 0, name: 'High Press',    desc: 'Front 4 hunt the ball',      line: 62, press: 95 },
    { id: 1, name: 'Counter Attack', desc: 'Sit deep, spring forward',  line: 42, press: 45 },
    { id: 2, name: 'Possession',    desc: 'Short passes, keep the ball', line: 55, press: 70 },
    { id: 3, name: 'Long Ball',     desc: 'Direct to the striker',      line: 50, press: 55 }
  ];

  var SET_PIECES = [
    { id: 0, name: 'Corner',    desc: 'Near-post flick routine', key: 'Corner kick' },
    { id: 1, name: 'Free Kick', desc: 'Wall + curling shot',     key: 'Free kick' },
    { id: 2, name: 'Penalty',   desc: 'Top-corner placement',    key: 'Penalty' }
  ];

  var WEATHER = [
    { id: 0, name: 'Drizzle',   rain: 120, wind: 2,  slick: 1.05, desc: 'Light rain, pitch damp' },
    { id: 1, name: 'Downpour',  rain: 320, wind: 6,  slick: 1.25, desc: 'Heavy rain, slick pitch' },
    { id: 2, name: 'Storm Gusts', rain: 480, wind: 14, slick: 1.45, desc: 'Driving rain + strong wind' }
  ];

  var CAMPAIGN = [
    { id: 1, name: 'Monsoon Cup — Group A',  opp: 'Harbor Lights',  result: 'W 3–1', medal: 'Gold' },
    { id: 2, name: 'Liga Hujan — Round 12',  opp: 'Ember United',   result: 'W 2–0', medal: 'Gold' },
    { id: 3, name: 'Piala Petir — Semi-final', opp: 'Lantern City', result: 'W 2–1', medal: 'Silver' },
    { id: 4, name: 'Floodlight Shield — Final', opp: 'Derby Rovers', result: 'D 1–1 (P 4–3)', medal: 'Gold' },
    { id: 5, name: 'Grand Monsoon Final',    opp: 'Tide Rovers',    result: 'LIVE',  medal: '—' }
  ];

  var TOP_SCORERS = [
    { name: 'Arif Hidayat', team: 'MNC', goals: 9 },
    { name: 'Rafael Duarte', team: 'TDR', goals: 8 },
    { name: 'Rizky Ramadhan', team: 'MNC', goals: 6 },
    { name: 'Diego Ferreira', team: 'TDR', goals: 5 },
    { name: 'Putra Mahesa', team: 'MNC', goals: 4 }
  ];

  var STADIUM = {
    name: 'Stadion Hujan Lebat', city: 'Monsoon Arena, Jakarta',
    capacity: 42180, attendance: 39847, surface: 'Slick wet grass'
  };

  var ADS = ['MONSOON COLA', 'HUJAN SPORTS', 'PETIR ENERGY', 'TIDE BANK', 'RAINBOOTS.ID', 'STADION FM 98.7'];

  window.MONSOON_DATA = {
    HOME: HOME, AWAY: AWAY, TACTICS: TACTICS, SET_PIECES: SET_PIECES,
    WEATHER: WEATHER, CAMPAIGN: CAMPAIGN, TOP_SCORERS: TOP_SCORERS,
    STADIUM: STADIUM, ADS: ADS
  };
})();
