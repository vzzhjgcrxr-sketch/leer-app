'use strict';

/* =========================================================
   Breinbrekers (deel 1): denkpuzzels
     - Figuren tekenen (gedeeld met spellen.js)
     - Patronen, Getallenreeksen, Puzzelvakken,
       Wat hoort er niet bij?, Dit is tot dat als…, Redeneren
   Alle puzzels worden steeds nieuw gemaakt, met een vaste regel erachter.
   ========================================================= */


/* ---------- Figuren ---------- */

const KLEUR = { rood: '#e5484d', blauw: '#4f8dff', groen: '#2fb36d', geel: '#f2b01e', paars: '#a66bff', oranje: '#ff8a3d' };
const KLEUREN_LIJST = Object.keys(KLEUR);
const VORMEN = ['rondje', 'vierkant', 'driehoek', 'ster', 'ruit', 'hart'];
const DRAAIBAAR = ['pijl', 'driehoek', 'hart'];
const VORM_MEERVOUD = { rondje: 'rondjes', vierkant: 'vierkanten', driehoek: 'driehoeken', ster: 'sterren', ruit: 'ruiten', hart: 'hartjes', pijl: 'pijlen' };

function sterPunten(r1, r2, n = 5) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? r2 : r1;
    const a = (i * Math.PI) / n;
    return `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`;
  }).join(' ');
}

const VORM_PAD = {
  rondje: '<circle r="40"/>',
  vierkant: '<rect x="-36" y="-36" width="72" height="72" rx="6"/>',
  driehoek: '<polygon points="0,-42 42,34 -42,34"/>',
  ruit: '<polygon points="0,-46 34,0 0,46 -34,0"/>',
  ster: `<polygon points="${sterPunten(46, 20)}"/>`,
  hart: '<path d="M0 38 C-58 0 -40 -44 0 -18 C40 -44 58 0 0 38Z"/>',
  pijl: '<polygon points="0,-44 32,-6 12,-6 12,42 -12,42 -12,-6 -32,-6"/>',
};

/* Een figuur: { vorm, kleur, klein, draai, leeg, aantal } of { stippen: n } */
// Rooster van 3 × 3; de randvakjes met de klok mee: 0 1 2 5 8 7 6 3
const RAND = [0, 1, 2, 5, 8, 7, 6, 3];

function figuurSvg(f) {
  if (f.rooster) {
    const lijnen = [-15, 15].map((p) => `<line x1="${p}" y1="-45" x2="${p}" y2="45"/><line x1="-45" y1="${p}" x2="45" y2="${p}"/>`).join('');
    const figs = f.rooster.map((r) => {
      const x = ((r.cel % 3) - 1) * 30;
      const y = (Math.floor(r.cel / 3) - 1) * 30;
      return `<g transform="translate(${x} ${y}) scale(0.34) rotate(${r.draai || 0})" fill="${KLEUR[r.kleur]}">${VORM_PAD[r.vorm]}</g>`;
    }).join('');
    return `<svg class="figuur" viewBox="-50 -50 100 100"><rect x="-45" y="-45" width="90" height="90" rx="6" class="rooster-rand"/><g class="rooster-lijn">${lijnen}</g>${figs}</svg>`;
  }
  if (f.stippen !== undefined) {
    const kol = Math.ceil(Math.sqrt(f.stippen));
    const rijen = Math.ceil(f.stippen / kol);
    const stap = 84 / Math.max(kol, rijen);
    const r = Math.min(12, stap * 0.38);
    const stippen = Array.from({ length: f.stippen }, (_, i) => {
      const x = ((i % kol) - (kol - 1) / 2) * stap;
      const y = (Math.floor(i / kol) - (rijen - 1) / 2) * stap;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
    }).join('');
    return `<svg class="figuur" viewBox="-50 -50 100 100"><g fill="${KLEUR[f.kleur || 'blauw']}">${stippen}</g></svg>`;
  }
  const { vorm = 'rondje', kleur = 'blauw', klein = false, draai = 0, leeg = false, aantal = 1 } = f;
  const plekken = {
    1: [[0, 0, 1]],
    2: [[-25, 0, 0.48], [25, 0, 0.48]],
    3: [[0, -24, 0.42], [-25, 20, 0.42], [25, 20, 0.42]],
    4: [[-24, -24, 0.42], [24, -24, 0.42], [-24, 24, 0.42], [24, 24, 0.42]],
  }[aantal];
  const s = klein ? 0.55 : 1;
  const stijl = leeg ? `fill="none" stroke="${KLEUR[kleur]}" stroke-width="9" stroke-linejoin="round"` : `fill="${KLEUR[kleur]}"`;
  const vormen = plekken.map(([x, y, sc]) =>
    `<g transform="translate(${x} ${y}) scale(${sc * s}) rotate(${((draai % 360) + 360) % 360})" ${stijl}>${VORM_PAD[vorm]}</g>`).join('');
  return `<svg class="figuur" viewBox="-50 -50 100 100">${vormen}</svg>`;
}

const figuurRij = (lijst, vraagteken = false) =>
  `<div class="figuur-rij">${lijst.map((f) => `<div class="vak">${figuurSvg(f)}</div>`).join('')}${vraagteken ? '<div class="vak vraagteken">?</div>' : ''}</div>`;
const mini = (f) => `<span class="mini-figuur">${figuurSvg(f)}</span>`;

// Foute antwoorden: figuren die anders getekend worden dan het goede antwoord
function figuurOpties(juist, kandidaten) {
  const goed = figuurSvg(juist);
  const uit = [];
  for (const k of kandidaten) {
    const svg = figuurSvg(k);
    if (svg !== goed && !uit.includes(svg)) uit.push(svg);
    if (uit.length === 3) break;
  }
  return { juist: goed, opties: husselen([goed, ...uit]) };
}

const willekeurigeFiguur = (extra = {}) => ({ vorm: kies(VORMEN), kleur: kies(KLEUREN_LIJST), ...extra });
function verschillendeFiguren(n) {
  const vormen = husselen(VORMEN);
  const kleuren = husselen(KLEUREN_LIJST);
  return Array.from({ length: n }, (_, i) => ({ vorm: vormen[i], kleur: kleuren[i] }));
}


/* ---------- Patronen ---------- */

const PATROON_REEKSEN = [
  { id: 1, naam: 'Herhalen', voorbeeld: '▲ ● ▲ ● ▲ ?' },
  { id: 2, naam: 'Lastige herhaling', voorbeeld: '▲ ▲ ● ▲ ▲ ● ?' },
  { id: 3, naam: 'Draaien', voorbeeld: 'een pijl die steeds een stukje draait' },
  { id: 4, naam: 'Groeien', voorbeeld: '1, 3, 5 stippen… hoeveel nu?' },
  { id: 5, naam: 'Twee dingen tegelijk', voorbeeld: 'de vorm én de kleur veranderen' },
  { id: 6, naam: 'Drie dingen tegelijk', voorbeeld: 'vorm, kleur én vol of leeg' },
  { id: 7, naam: 'Draaien met groeiende sprongen', voorbeeld: 'steeds een stukje verder draaien' },
  { id: 8, naam: 'Rondlopen in een rooster', voorbeeld: 'waar staat de figuur straks?' },
  { id: 9, naam: 'Twee lopers', voorbeeld: 'twee figuren, elk met hun eigen route' },
];

function maakPatroon(id) {
  if (id === 1 || id === 2) {
    const stukjes = id === 1 ? [[0, 1], [0, 1, 2]] : [[0, 0, 1], [0, 1, 1], [0, 0, 1, 1], [0, 1, 2, 1], [0, 1, 1, 2]];
    const stuk = kies(stukjes);
    const figs = verschillendeFiguren(3);
    const lengte = stuk.length * 2 + rnd(0, stuk.length - 1);
    const rij = Array.from({ length: lengte }, (_, i) => figs[stuk[i % stuk.length]]);
    const juist = figs[stuk[lengte % stuk.length]];
    return {
      rij, juist, kandidaten: [...figs, willekeurigeFiguur()],
      uitleg: `Dit stukje komt steeds terug: ${stuk.map((i) => mini(figs[i])).join('')}. Daarna begint het weer opnieuw.`,
    };
  }
  if (id === 3) {
    const stap = kies([90, 90, -90, 45]);
    const vorm = kies(DRAAIBAAR);
    const kleur = kies(KLEUREN_LIJST);
    const begin = rnd(0, 7) * 45;
    const rij = Array.from({ length: 5 }, (_, i) => ({ vorm, kleur, draai: begin + i * stap }));
    const juist = { vorm, kleur, draai: begin + 5 * stap };
    const hoek = (d) => ({ vorm, kleur, draai: begin + d });
    const wat = Math.abs(stap) === 90 ? 'een kwartslag' : 'een achtste slag';
    return {
      rij, juist, kandidaten: [hoek(4 * stap), hoek(5 * stap + 180), hoek(6 * stap), hoek(5 * stap + 90), hoek(5 * stap - 45)],
      uitleg: `De ${vorm} draait elke keer ${wat} ${stap > 0 ? 'met de klok mee' : 'tegen de klok in'}.`,
    };
  }
  if (id === 4) {
    const stap = kies([1, 1, 2, 3]);
    const begin = rnd(1, 3);
    const n = 4;
    const kleur = kies(KLEUREN_LIJST);
    if (begin + n * stap > 16) return maakPatroon(4);
    const rij = Array.from({ length: n }, (_, i) => ({ stippen: begin + i * stap, kleur }));
    const goed = begin + n * stap;
    return {
      rij, juist: { stippen: goed, kleur },
      kandidaten: [goed - 1, goed + 1, goed + stap, goed - stap, goed + 2].filter((x) => x > 0 && x <= 16).map((x) => ({ stippen: x, kleur })),
      uitleg: `Er ${stap === 1 ? 'komt' : 'komen'} elke keer ${stap} ${stap === 1 ? 'stip' : 'stippen'} bij: ${rij.map((f) => f.stippen).join(', ')}, dus nu ${goed}.`,
    };
  }
  if (id === 6) {
    // Vorm (3), kleur (4) en vol/leeg (2) lopen elk hun eigen rondje
    const vormen = husselen(VORMEN).slice(0, 3);
    const kleuren = husselen(KLEUREN_LIJST).slice(0, 4);
    const f = (i) => ({ vorm: vormen[i % 3], kleur: kleuren[i % 4], leeg: i % 2 === 1 });
    const lengte = rnd(7, 8);
    const juist = f(lengte);
    return {
      rij: Array.from({ length: lengte }, (_, i) => f(i)), juist,
      kandidaten: [
        { ...juist, leeg: !juist.leeg }, { ...juist, kleur: kleuren[(lengte + 1) % 4] }, { ...juist, kleur: kleuren[(lengte + 3) % 4] },
        { ...juist, vorm: vormen[(lengte + 1) % 3] }, { ...juist, vorm: vormen[(lengte + 2) % 3], leeg: !juist.leeg }, f(lengte - 1),
      ],
      uitleg: `Kijk naar elk ding apart. De vorm: ${vormen.map((x) => mini({ vorm: x, kleur: 'blauw' })).join('')} en opnieuw (3 lang).
        De kleur: ${kleuren.join(', ')} en opnieuw (4 lang). En om en om vol, leeg, vol, leeg.`,
    };
  }
  if (id === 7) {
    // De draai wordt steeds groter: +45, +90, +135…
    const vorm = kies(['pijl', 'hart']);
    const kleuren = husselen(KLEUREN_LIJST).slice(0, 2);
    const begin = rnd(0, 3) * 90;
    const hoek = (i) => begin + (45 * i * (i + 1)) / 2;
    const f = (i, extra = 0) => ({ vorm, kleur: kleuren[i % 2], draai: hoek(i) + extra });
    const lengte = 5;
    const juist = f(lengte);
    return {
      rij: Array.from({ length: lengte }, (_, i) => f(i)), juist,
      kandidaten: [f(lengte, -45), f(lengte, 45), { ...juist, draai: hoek(lengte - 1) + 45 * (lengte - 1) },
        { ...juist, kleur: kleuren[(lengte + 1) % 2] }, f(lengte, 90), f(lengte, 180)],
      uitleg: `De ${vorm} draait elke keer een stukje verder dan de vorige keer: 1 achtste slag, dan 2, dan 3, dan 4… Nu dus 5 achtste slagen.
        En de kleur wisselt: ${kleuren.join(', ')}.`,
    };
  }
  if (id === 8) {
    // Eén figuur loopt met de klok mee langs de rand van het rooster
    const stap = kies([1, 2, 3, -1, -2]);
    const fig = willekeurigeFiguur();
    const start = rnd(0, 7);
    const plek = (i) => RAND[(((start + i * stap) % 8) + 8) % 8];
    const frame = (cel) => ({ rooster: [{ ...fig, cel }] });
    const lengte = 5;
    return {
      rij: Array.from({ length: lengte }, (_, i) => frame(plek(i))), juist: frame(plek(lengte)),
      kandidaten: [plek(lengte - 1), plek(lengte + 1), RAND[(RAND.indexOf(plek(lengte)) + 4) % 8], 4,
        RAND[(RAND.indexOf(plek(lengte)) + 1) % 8], RAND[(RAND.indexOf(plek(lengte)) + 7) % 8]].map(frame),
      uitleg: `De figuur loopt langs de rand, elke keer ${Math.abs(stap)} ${Math.abs(stap) === 1 ? 'vakje' : 'vakjes'} ${stap > 0 ? 'met de klok mee' : 'tegen de klok in'}.`,
    };
  }
  if (id === 9) {
    // Twee figuren lopen elk hun eigen route; ze mogen nooit op hetzelfde vakje staan
    for (;;) {
      const [fa, fb] = verschillendeFiguren(2);
      const sa = kies([1, 2]);
      const sb = kies([-1, -2, 3]);
      const a0 = rnd(0, 7);
      const b0 = rnd(0, 7);
      const pa = (i) => RAND[(((a0 + i * sa) % 8) + 8) % 8];
      const pb = (i) => RAND[(((b0 + i * sb) % 8) + 8) % 8];
      const lengte = 5;
      if ([0, 1, 2, 3, 4, 5, 6].some((i) => pa(i) === pb(i))) continue;
      const frame = (a, b) => ({ rooster: [{ ...fa, cel: a }, { ...fb, cel: b }] });
      const kand = [[pa(lengte), pb(lengte - 1)], [pa(lengte - 1), pb(lengte)], [pa(lengte + 1), pb(lengte)],
        [pa(lengte), pb(lengte + 1)], [pb(lengte), pa(lengte)], [pa(lengte - 1), pb(lengte - 1)]]
        .filter(([a, b]) => a !== b).map(([a, b]) => frame(a, b));
      const zin = (s) => `${Math.abs(s)} ${Math.abs(s) === 1 ? 'vakje' : 'vakjes'} ${s > 0 ? 'met de klok mee' : 'tegen de klok in'}`;
      return {
        rij: Array.from({ length: lengte }, (_, i) => frame(pa(i), pb(i))), juist: frame(pa(lengte), pb(lengte)),
        kandidaten: kand,
        uitleg: `Volg elke figuur apart. ${mini(fa)} loopt elke keer ${zin(sa)}. ${mini(fb)} loopt elke keer ${zin(sb)}.`,
      };
    }
  }
  // 5: vorm en kleur lopen allebei hun eigen rondje
  const vormen = husselen(VORMEN).slice(0, 3);
  const kleuren = husselen(KLEUREN_LIJST).slice(0, 2);
  const f = (i) => ({ vorm: vormen[i % 3], kleur: kleuren[i % 2] });
  const lengte = rnd(6, 7);
  const rij = Array.from({ length: lengte }, (_, i) => f(i));
  const juist = f(lengte);
  return {
    rij, juist,
    kandidaten: [
      { vorm: juist.vorm, kleur: kleuren.find((k) => k !== juist.kleur) },
      { vorm: vormen[(lengte + 1) % 3], kleur: juist.kleur },
      f(lengte + 1), f(lengte - 1), { vorm: vormen[(lengte + 2) % 3], kleur: juist.kleur },
    ],
    uitleg: `De vorm gaat steeds ${vormen.map((v) => mini({ vorm: v, kleur: 'blauw' })).join('')} en weer opnieuw.
      De kleur wisselt: ${kleuren.join(', ')}, ${kleuren.join(', ')}…`,
  };
}

function toonPatroonVraag() {
  const p = nieuweVraag(() => maakPatroon(ronde.reeks.id), (p) => p.rij.map(figuurSvg).join(''));
  const { juist, opties } = figuurOpties(p.juist, husselen(p.kandidaten));
  keuzeVraag({
    vraag: 'Wat komt er op de plek van het vraagteken?',
    beeld: figuurRij(p.rij, true),
    stapel: true,
    opties,
    juist,
    uitleg: () => p.uitleg,
    naFout: () => { $('.vraagteken').innerHTML = juist; $('.vraagteken').classList.add('goed'); },
  });
}

// Uitleg: maak je eigen patroon. Kies een stukje, de app laat zien hoe het verder gaat.
function toonPatroonUitleg() {
  const palet = verschillendeFiguren(6);
  let stuk = [palet[0], palet[1]];
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Maak je eigen patroon</h1>
    </header>
    <main class="uitleg">
      <p class="uitleg-zin midden-tekst">Een patroon is een stukje dat steeds opnieuw komt. Tik op figuren om jouw stukje te maken (hooguit 4).</p>
      <div class="figuur-rij palet">${palet.map((f, i) => `<button class="vak" data-f="${i}">${figuurSvg(f)}</button>`).join('')}</div>
      <div class="midden-rij aantal-knoppen"><span class="tijd-groot">Jouw stukje:</span><div id="stuk" class="figuur-rij"></div>
        <button class="knop tweede klein" id="wis">Opnieuw</button></div>
      <p class="tijd-groot midden-tekst">Zo gaat het verder:</p>
      <div id="verder" class="patroon-verder"></div>
      <p class="uitleg-zin midden-tekst" id="zin"></p>
    </main>
  `);
  function teken() {
    $('#stuk').innerHTML = stuk.map((f) => `<div class="vak">${figuurSvg(f)}</div>`).join('') || '<span class="klein">nog leeg</span>';
    $('#verder').innerHTML = stuk.length
      ? [0, 1, 2].map(() => `<div class="figuur-rij stukje">${stuk.map((f) => `<div class="vak">${figuurSvg(f)}</div>`).join('')}</div>`).join('')
      : '';
    $('#zin').innerHTML = stuk.length
      ? `Elk gekleurd vakje is één keer jouw stukje. Wil je weten wat er na het laatste figuurtje komt? Dan begin je gewoon weer vooraan: ${mini(stuk[0])}`
      : '';
  }
  $$('[data-f]').forEach((k) => {
    k.onclick = () => { if (stuk.length < 4) { stuk.push(palet[Number(k.dataset.f)]); geluid.tik(); teken(); } };
  });
  $('#wis').onclick = () => { stuk = []; teken(); };
  $('#terug').onclick = () => toonModule('patroon');
  teken();
}


/* ---------- Getallenreeksen ---------- */

const GETALREEKS_REEKSEN = [
  { id: 1, naam: 'Vaste sprongen', voorbeeld: '3, 6, 9, 12, ? · 30, 25, 20, ?' },
  { id: 2, naam: 'Grote sprongen en keer', voorbeeld: '15, 30, 45, ? · 1, 2, 4, 8, ?' },
  { id: 3, naam: 'Sprongen die veranderen', voorbeeld: '1, 2, 4, 7, 11, ?' },
  { id: 4, naam: 'Twee reeksen door elkaar', voorbeeld: '1, 10, 2, 20, 3, ?' },
];

const sprongTekst = (d) => (d >= 0 ? `+${d}` : `−${-d}`);

function maakGetalreeks(id) {
  if (id === 1) {
    const stap = rnd(2, 10) * (kans(0.35) ? -1 : 1);
    const begin = stap > 0 ? rnd(0, 30) : rnd(-stap * 6, 100);
    const g = Array.from({ length: 6 }, (_, i) => begin + i * stap);
    return { getallen: g.slice(0, 5), antwoord: g[5], regel: `De sprong is steeds ${sprongTekst(stap)}.`, sprongen: true };
  }
  if (id === 2) {
    const soort = kies(['groot', 'groot', 'dubbel', 'drie', 'half', 'tien']);
    if (soort === 'groot') {
      const stap = kies([11, 12, 15, 20, 25, 50]) * (kans(0.3) ? -1 : 1);
      const begin = stap > 0 ? rnd(0, 5) * 5 : -stap * 5 + rnd(0, 20);
      const g = Array.from({ length: 5 }, (_, i) => begin + i * stap);
      return { getallen: g.slice(0, 4), antwoord: g[4], regel: `De sprong is steeds ${sprongTekst(stap)}.`, sprongen: true };
    }
    const factor = { dubbel: 2, drie: 3, tien: 10, half: 0.5 }[soort];
    const begin = soort === 'half' ? kies([64, 96, 80, 48, 160, 128]) : soort === 'tien' ? rnd(1, 9) : rnd(1, 5);
    const aantal = soort === 'tien' ? 3 : soort === 'drie' ? 4 : 5;
    const g = Array.from({ length: aantal + 1 }, (_, i) => begin * factor ** i);
    if (!g.every(Number.isInteger) || g[aantal] > 9999) return maakGetalreeks(2);
    const regel = { dubbel: 'Elk getal is het dubbele van het vorige (× 2).', drie: 'Elk getal is 3 keer zo groot (× 3).',
      tien: 'Elk getal is 10 keer zo groot: er komt steeds een nul achter.', half: 'Elk getal is de helft van het vorige (: 2).' }[soort];
    return { getallen: g.slice(0, aantal), antwoord: g[aantal], regel, sprongen: false };
  }
  if (id === 3) {
    if (kans(0.5)) {
      const begin = rnd(1, 10);
      const eerste = rnd(1, 3);
      const g = [begin];
      for (let i = 0; i < 5; i++) g.push(g[i] + eerste + i);
      return { getallen: g.slice(0, 5), antwoord: g[5], regel: `De sprong wordt elke keer 1 groter: ${[0, 1, 2, 3, 4].map((i) => '+' + (eerste + i)).join(', ')}.`, sprongen: true };
    }
    const a = rnd(3, 9);
    const b = rnd(1, a - 1);
    const begin = rnd(1, 20);
    const g = [begin];
    for (let i = 0; i < 6; i++) g.push(g[i] + (i % 2 ? -b : a));
    return { getallen: g.slice(0, 6), antwoord: g[6], regel: `De sprongen wisselen elkaar af: +${a}, −${b}, +${a}, −${b}…`, sprongen: true };
  }
  // 4: twee reeksen door elkaar, of "tel de twee vorige op"
  if (kans(0.6)) {
    const a = rnd(1, 5); const sa = rnd(1, 3);
    const b = rnd(2, 9) * 10; const sb = kies([10, 5, -10]);
    const g = Array.from({ length: 7 }, (_, i) => (i % 2 ? b + ((i - 1) / 2) * sb : a + (i / 2) * sa));
    return {
      getallen: g.slice(0, 6), antwoord: g[6], sprongen: false,
      regel: `Er lopen twee reeksen door elkaar. Op de 1e, 3e, 5e plek: ${a}, ${a + sa}, ${a + 2 * sa} (steeds +${sa}). Op de andere plekken: ${b}, ${b + sb}, ${b + 2 * sb}.`,
    };
  }
  const g = [rnd(1, 3), rnd(1, 4)];
  for (let i = 2; i < 7; i++) g.push(g[i - 1] + g[i - 2]);
  return { getallen: g.slice(0, 6), antwoord: g[6], sprongen: false, regel: `Elk getal is de twee getallen ervoor bij elkaar opgeteld: ${g[4]} + ${g[5]} = ${g[6]}.` };
}

function sprongenHtml(getallen) {
  return `<div class="sprong-rij">${getallen.map((x, i) => (i ? `<span class="sprong">${sprongTekst(x - getallen[i - 1])}</span>` : '') + `<span class="sprong-getal">${x}</span>`).join('')}</div>`;
}

function toonGetalreeksVraag() {
  const r = nieuweVraag(() => maakGetalreeks(ronde.reeks.id), (r) => r.getallen.join());
  getalVraag({
    boven: '<p class="opdracht">Welk getal komt hierna?</p>',
    som: `${r.getallen.join(', ')},`,
    teken: '',
    antwoord: r.antwoord,
    max: 4,
    uitleg: () => `${r.regel}${r.sprongen ? sprongenHtml([...r.getallen, r.antwoord]) : ''}`,
  });
}

// Uitleg: sprongen ontdekken
function toonGetalreeksUitleg() {
  const voorbeelden = [
    { naam: '+3', g: [2, 5, 8, 11, 14, 17], tip: 'De sprong is steeds even groot. Kijk hoeveel erbij komt.' },
    { naam: '−5', g: [40, 35, 30, 25, 20, 15], tip: 'Het kan ook steeds minder worden.' },
    { naam: '× 2', g: [1, 2, 4, 8, 16, 32], tip: 'Worden de sprongen steeds groter? Kijk of het getal steeds het dubbele is.' },
    { naam: '+1, +2, +3…', g: [1, 2, 4, 7, 11, 16], tip: 'Hier wordt de sprong zelf elke keer 1 groter.' },
    { naam: '+4, −1', g: [5, 9, 8, 12, 11, 15], tip: 'Hier wisselen twee sprongen elkaar af.' },
  ];
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Sprongen ontdekken</h1>
    </header>
    <main class="uitleg">
      <p class="uitleg-zin midden-tekst">Het geheim van een getallenreeks: kijk naar de <b>sprong</b> van het ene getal naar het volgende.</p>
      <div class="aantal-knoppen midden-rij">${voorbeelden.map((v, i) => `<button class="min-knop" data-v="${i}">${v.naam}</button>`).join('')}</div>
      <div id="reeks" class="midden-tekst"></div>
      <div class="knoppen"><button class="knop" id="toon">Laat de sprongen zien</button></div>
      <p class="uitleg-zin midden-tekst" id="tip"></p>
    </main>
  `);
  let keuze = voorbeelden[0];
  function teken(metSprongen) {
    $('#reeks').innerHTML = metSprongen ? sprongenHtml(keuze.g)
      : `<div class="sprong-rij">${keuze.g.map((x) => `<span class="sprong-getal">${x}</span>`).join('')}</div>`;
    $('#tip').textContent = metSprongen ? keuze.tip : 'Zie jij al wat er steeds gebeurt?';
    $$('[data-v]').forEach((b) => b.classList.toggle('aan', voorbeelden[Number(b.dataset.v)] === keuze));
  }
  $$('[data-v]').forEach((b) => { b.onclick = () => { keuze = voorbeelden[Number(b.dataset.v)]; geluid.tik(); teken(false); }; });
  $('#toon').onclick = () => { geluid.tik(); teken(true); };
  $('#terug').onclick = () => toonModule('getalreeks');
  teken(false);
}


/* ---------- Puzzelvakken (3 × 3) ---------- */

const MATRIX_REEKSEN = [
  { id: 1, naam: 'Rijen van hetzelfde', voorbeeld: 'elke rij drie dezelfde figuren' },
  { id: 2, naam: 'Vorm en kleur', voorbeeld: 'rij = vorm, kolom = kleur' },
  { id: 3, naam: 'Vorm en aantal', voorbeeld: 'kolom = vorm, rij = 1, 2 of 3' },
  { id: 4, naam: 'Elke vorm één keer', voorbeeld: 'zoals een sudoku' },
  { id: 5, naam: 'Twee regels tegelijk', voorbeeld: 'elke vorm én elke kleur één keer' },
];

function maakMatrix(id) {
  const vormen = husselen(VORMEN).slice(0, 3);
  const kleuren = husselen(KLEUREN_LIJST).slice(0, 3);
  const kleur0 = kleuren[0];
  const s = kies([1, 2]);
  const cellen = {
    1: (r) => ({ vorm: vormen[r], kleur: kleuren[r] }),
    2: (r, c) => ({ vorm: vormen[r], kleur: kleuren[c] }),
    3: (r, c) => ({ vorm: vormen[c], kleur: kleur0, aantal: r + 1 }),
    4: (r, c) => ({ vorm: vormen[(c + s * r) % 3], kleur: kleuren[r] }),
    5: (r, c) => ({ vorm: vormen[(c + r) % 3], kleur: kleuren[(c + 2 * r) % 3] }),
  }[id];
  const grid = [0, 1, 2].map((r) => [0, 1, 2].map((c) => cellen(r, c)));
  const juist = grid[2][2];
  const anders = (wijzig) => ({ ...juist, ...wijzig });
  const kandidaten = husselen([
    ...vormen.map((v) => anders({ vorm: v })), ...kleuren.map((k) => anders({ kleur: k })),
    ...(id === 3 ? [1, 2].map((a) => anders({ aantal: a })) : []), grid[2][1], grid[1][2],
    anders({ vorm: VORMEN.find((v) => !vormen.includes(v)) }),
  ]);
  const regel = {
    1: 'In elke rij staan drie dezelfde figuren.',
    2: 'In elke rij is de vorm hetzelfde. In elke kolom is de kleur hetzelfde.',
    3: 'In elke kolom is de vorm hetzelfde. In de onderste rij staan er steeds 3.',
    4: 'In elke rij en elke kolom komt elke vorm precies één keer voor. Elke rij heeft een eigen kleur.',
    5: 'In elke rij en elke kolom komt elke vorm één keer voor, en elke kleur ook één keer.',
  }[id];
  return { grid, juist, kandidaten, regel };
}

function matrixHtml(grid, metVraag = true) {
  return `<div class="matrix">${grid.flat().map((f, i) =>
    (metVraag && i === 8 ? '<div class="vak vraagteken">?</div>' : `<div class="vak" data-cel="${i}">${figuurSvg(f)}</div>`)).join('')}</div>`;
}

function toonMatrixVraag() {
  const m = nieuweVraag(() => maakMatrix(ronde.reeks.id), (m) => m.grid.flat().map(figuurSvg).join(''));
  const { juist, opties } = figuurOpties(m.juist, m.kandidaten);
  keuzeVraag({
    vraag: 'Welk figuurtje hoort in het lege vakje?',
    beeld: matrixHtml(m.grid),
    opties,
    juist,
    uitleg: () => m.regel,
    naFout: () => { $('.vraagteken').innerHTML = juist; $('.vraagteken').classList.add('goed'); },
  });
}

// Uitleg: kijk naar de rijen, en dan naar de kolommen
function toonMatrixUitleg() {
  let m = maakMatrix(2);
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Zo los je puzzelvakken op</h1>
    </header>
    <main class="uitleg">
      <div class="klok-opdracht">
        <div id="m"></div>
        <div class="uitleg-paneel">
          <p class="uitleg-zin">Een <b>rij</b> gaat van links naar rechts. Een <b>kolom</b> gaat van boven naar beneden.</p>
          <p class="uitleg-zin">Kijk steeds: wat blijft hetzelfde, en wat verandert er?</p>
          <div class="knoppen" style="justify-content:flex-start">
            <button class="knop klein" id="rijen">Kijk naar de rijen</button>
            <button class="knop klein" id="kolommen">Kijk naar de kolommen</button>
            <button class="knop klein tweede" id="nieuw">Ander voorbeeld</button>
          </div>
          <p class="uitleg-zin" id="zin"></p>
        </div>
      </div>
    </main>
  `);
  const teken = () => { $('#m').innerHTML = matrixHtml(m.grid, false); $('#zin').textContent = ''; };
  function licht(cellenPerStap, tekst) {
    timers.forEach(clearTimeout);
    cellenPerStap.forEach((cellen, i) => straks(() => {
      $$('.matrix .vak').forEach((v) => v.classList.toggle('licht', cellen.includes(Number(v.dataset.cel))));
    }, i * 1100));
    straks(() => { $$('.matrix .vak').forEach((v) => v.classList.remove('licht')); $('#zin').textContent = tekst; }, cellenPerStap.length * 1100);
  }
  $('#rijen').onclick = () => licht([[0, 1, 2], [3, 4, 5], [6, 7, 8]], 'Rijen: ' + m.regel);
  $('#kolommen').onclick = () => licht([[0, 3, 6], [1, 4, 7], [2, 5, 8]], 'Kolommen: ' + m.regel);
  $('#nieuw').onclick = () => { m = maakMatrix(kies([2, 3, 4, 5])); teken(); };
  $('#terug').onclick = () => toonModule('matrix');
  teken();
}


/* ---------- Wat hoort er niet bij? ---------- */

const VREEMD_REEKSEN = [
  { id: 1, naam: 'Figuren', voorbeeld: 'drie rode, één blauwe' },
  { id: 2, naam: 'Lastige figuren', voorbeeld: 'alles is anders… op één ding na' },
  { id: 3, naam: 'Getallen', voorbeeld: '2, 4, 7, 8' },
  { id: 4, naam: 'Plaatjes', voorbeeld: '🍎 🍌 🥕 🍐' },
];

const CATEGORIEEN = [
  { naam: 'fruit', d: [['🍎', 'appel'], ['🍌', 'banaan'], ['🍐', 'peer'], ['🍇', 'druiven'], ['🍓', 'aardbei'], ['🍒', 'kersen'], ['🍉', 'meloen'], ['🍊', 'sinaasappel']] },
  { naam: 'groente', d: [['🥕', 'wortel'], ['🥦', 'broccoli'], ['🌽', 'maïs'], ['🥒', 'komkommer'], ['🧅', 'ui'], ['🥔', 'aardappel']] },
  { naam: 'dieren op het land', d: [['🐶', 'hond'], ['🐱', 'kat'], ['🐄', 'koe'], ['🐷', 'varken'], ['🐑', 'schaap'], ['🐴', 'paard'], ['🦁', 'leeuw'], ['🐘', 'olifant']] },
  { naam: 'dieren in de zee', d: [['🐟', 'vis'], ['🐬', 'dolfijn'], ['🐙', 'inktvis'], ['🦀', 'krab'], ['🐳', 'walvis'], ['🦈', 'haai']] },
  { naam: 'vogels', d: [['🦆', 'eend'], ['🦉', 'uil'], ['🐧', 'pinguïn'], ['🦜', 'papegaai'], ['🐓', 'haan'], ['🦅', 'adelaar']] },
  { naam: 'voertuigen', d: [['🚗', 'auto'], ['🚌', 'bus'], ['🚲', 'fiets'], ['🚂', 'trein'], ['✈️', 'vliegtuig'], ['🚜', 'tractor'], ['🚀', 'raket'], ['⛵', 'zeilboot']] },
  { naam: 'kleding', d: [['👕', 'shirt'], ['👖', 'broek'], ['🧦', 'sokken'], ['🧢', 'pet'], ['👗', 'jurk'], ['🧤', 'handschoenen'], ['🧣', 'sjaal'], ['👟', 'schoenen']] },
  { naam: 'muziekinstrumenten', d: [['🎸', 'gitaar'], ['🎹', 'piano'], ['🥁', 'trommel'], ['🎺', 'trompet'], ['🎻', 'viool']] },
  { naam: 'soorten weer', d: [['☀️', 'zon'], ['🌧️', 'regen'], ['❄️', 'sneeuw'], ['⛈️', 'onweer'], ['🌈', 'regenboog']] },
];
// Categorieën die op elkaar lijken, voor lastigere vragen
const LIJKT_OP = { 'fruit': 'groente', 'groente': 'fruit', 'dieren op het land': 'vogels', 'vogels': 'dieren in de zee', 'dieren in de zee': 'dieren op het land' };

// Getalregels: welke getallen passen erbij, en hoe leg je het uit
const GETAL_REGELS = [
  { test: (x) => x % 2 === 0, ja: 'even', nee: 'oneven', bereik: [2, 99] },
  { test: (x) => x % 2 === 1, ja: 'oneven', nee: 'even', bereik: [1, 99] },
  { test: (x) => x % 5 === 0, ja: 'in de tafel van 5', nee: 'niet in de tafel van 5', bereik: [5, 100] },
  { test: (x) => x % 10 === 0, ja: 'een rond tiental', nee: 'geen rond tiental', bereik: [10, 200] },
  { test: (x) => x < 10, ja: 'kleiner dan 10', nee: 'groter dan 10', bereik: [1, 30] },
  { test: (x) => x % 3 === 0, ja: 'in de tafel van 3', nee: 'niet in de tafel van 3', bereik: [3, 30] },
];

function maakVreemd(id) {
  if (id === 1 || id === 2) {
    const kenmerk = kies(id === 1 ? ['kleur', 'vorm'] : ['kleur', 'vorm', 'aantal', 'leeg']);
    let figs;
    if (id === 1) {
      const basis = willekeurigeFiguur();
      const ander = { ...basis };
      if (kenmerk === 'kleur') ander.kleur = kies(KLEUREN_LIJST.filter((k) => k !== basis.kleur));
      else ander.vorm = kies(VORMEN.filter((v) => v !== basis.vorm));
      figs = [basis, basis, basis, ander];
    } else {
      // De andere kenmerken zijn bij alle vier verschillend, zodat alleen de regel telt
      const vormen = husselen(VORMEN).slice(0, 4);
      const kleuren = husselen(KLEUREN_LIJST).slice(0, 4);
      const aantallen = husselen([1, 1, 2, 2]);
      const vul = husselen([false, false, true, true]);
      figs = [0, 1, 2, 3].map((i) => ({ vorm: vormen[i], kleur: kleuren[i], aantal: aantallen[i], leeg: vul[i] }));
      const zelfde = { kleur: kies(KLEUREN_LIJST), vorm: kies(VORMEN), aantal: rnd(1, 3), leeg: kans(0.5) }[kenmerk];
      const anders = kenmerk === 'leeg' ? !zelfde
        : kenmerk === 'aantal' ? kies([1, 2, 3].filter((a) => a !== zelfde))
        : kies((kenmerk === 'kleur' ? KLEUREN_LIJST : VORMEN).filter((x) => x !== zelfde));
      figs = figs.map((f, i) => ({ ...f, [kenmerk]: i < 3 ? zelfde : anders }));
      if (kenmerk === 'aantal') figs = figs.map((f, i) => ({ ...f, leeg: i % 2 === 0 }));     // geen tweede 3-1 verdeling
    }
    const vreemd = figs[3];
    const reden = {
      kleur: `De andere drie zijn ${figs[0].kleur}. Deze is ${vreemd.kleur}.`,
      vorm: `De andere drie zijn ${figs[0].vorm === 'hart' ? 'hartjes' : VORM_MEERVOUD[figs[0].vorm]}. Deze is anders.`,
      aantal: `Bij de andere drie staan er ${figs[0].aantal}. Bij deze staan er ${vreemd.aantal}.`,
      leeg: figs[0].leeg ? 'De andere drie zijn leeg (alleen een rand). Deze is ingekleurd.' : 'De andere drie zijn ingekleurd. Deze is leeg.',
    }[kenmerk];
    return { items: figs.map(figuurSvg), vreemd: figuurSvg(vreemd), reden };
  }
  if (id === 3) {
    for (let poging = 0; poging < 50; poging++) {
      const regel = kies(GETAL_REGELS);
      const passend = [];
      while (passend.length < 3) {
        const x = rnd(...regel.bereik);
        if (regel.test(x) && !passend.includes(x)) passend.push(x);
      }
      let anders;
      do { anders = rnd(...regel.bereik); } while (regel.test(anders));
      const items = [...passend, anders];
      // Controleer dat geen andere regel een ander getal als "vreemd" aanwijst
      const dubbel = GETAL_REGELS.some((r) => {
        const ja = items.filter(r.test);
        const vreemd = ja.length === 1 ? ja[0] : ja.length === 3 ? items.find((x) => !r.test(x)) : null;
        return vreemd !== null && vreemd !== anders;
      });
      if (dubbel) continue;
      return {
        items: items.map(String), vreemd: String(anders),
        reden: `${passend.join(', ')} zijn ${regel.ja}. ${anders} is ${regel.nee}.`,
      };
    }
  }
  const cat = kies(CATEGORIEEN);
  const andereCat = kans(0.5) && LIJKT_OP[cat.naam]
    ? CATEGORIEEN.find((c) => c.naam === LIJKT_OP[cat.naam])
    : kies(CATEGORIEEN.filter((c) => c !== cat));
  const drie = husselen(cat.d).slice(0, 3);
  const een = kies(andereCat.d);
  const plaatje = ([e, n]) => `<span class="plaatje"><span class="emoji">${e}</span>${n}</span>`;
  return {
    items: [...drie, een].map(plaatje), vreemd: plaatje(een),
    reden: `${drie.map((x) => x[1]).join(', ')}: dat zijn allemaal ${cat.naam}. Een ${een[1]} hoort bij ${andereCat.naam}.`,
  };
}

function toonVreemdVraag() {
  const v = nieuweVraag(() => maakVreemd(ronde.reeks.id), (v) => v.items.join());
  keuzeVraag({
    vraag: 'Wat hoort er niet bij?',
    opties: husselen(v.items),
    juist: v.vreemd,
    uitleg: () => v.reden,
  });
}


/* ---------- Dit is tot dat als… (analogieën) ---------- */

const ANALOGIE_REEKSEN = [
  { id: 1, naam: 'Figuren', voorbeeld: 'groot → klein, dus…' },
  { id: 2, naam: 'Woorden', voorbeeld: 'koe → kalf, schaap → ?' },
  { id: 3, naam: 'Getallenmachine', voorbeeld: '2 wordt 5, 4 wordt 7…' },
];

const VERBANDEN = [
  { soort: 'jong', zin: (a, b) => `Het jong van een ${a} is een ${b}.`, paren: [['🐄 koe', 'kalf'], ['🐑 schaap', 'lam'], ['🐴 paard', 'veulen'], ['🐔 kip', 'kuiken'], ['🐶 hond', 'puppy'], ['🐱 kat', 'kitten'], ['🐸 kikker', 'kikkervisje'], ['🦋 vlinder', 'rups']] },
  { soort: 'huis', zin: (a, b) => `Een ${a} woont in een ${b}.`, paren: [['🐦 vogel', 'nest'], ['🐝 bij', 'bijenkorf'], ['🐶 hond', 'hok'], ['🐴 paard', 'stal'], ['🐰 konijn', 'hol'], ['🕷️ spin', 'web'], ['👑 koning', 'kasteel']] },
  { soort: 'tegendeel', zin: (a, b) => `${a[0].toUpperCase() + a.slice(1)} is het tegenovergestelde van ${b}.`, paren: [['groot', 'klein'], ['warm', 'koud'], ['dag', 'nacht'], ['licht', 'donker'], ['snel', 'langzaam'], ['hoog', 'laag'], ['vol', 'leeg'], ['nat', 'droog'], ['open', 'dicht'], ['boven', 'onder']] },
  { soort: 'zintuig', zin: (a, b) => `Met je ${a} kun je ${b}.`, paren: [['👁️ oog', 'zien'], ['👂 oor', 'horen'], ['👃 neus', 'ruiken'], ['👅 tong', 'proeven'], ['🦶 voet', 'lopen']] },
  { soort: 'beroep', zin: (a, b) => `Een ${a} werkt met een ${b}.`, paren: [['💇 kapper', 'schaar'], ['🎨 schilder', 'kwast'], ['👨‍🍳 kok', 'pan'], ['🔨 timmerman', 'hamer'], ['🧑‍🌾 boer', 'tractor'], ['🧑‍🚒 brandweer', 'brandslang']] },
];
const zonderEmoji = (w) => w.replace(/^\S+\s/, (m) => (/[a-z]/i.test(m) ? m : ''));

const MACHINE_REGELS = [
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ f: (x) => x + n, t: `+ ${n}`, uit: (x) => `${x} + ${n} = ${x + n}` })),
  ...[2, 3, 4, 5, 10].map((n) => ({ f: (x) => x - n, t: `− ${n}`, uit: (x) => `${x} − ${n} = ${x - n}`, min: n + 1 })),
  { f: (x) => x * 2, t: '× 2', uit: (x) => `${x} × 2 = ${x * 2}` },
  { f: (x) => x * 3, t: '× 3', uit: (x) => `${x} × 3 = ${x * 3}` },
  { f: (x) => x * 10, t: '× 10', uit: (x) => `${x} × 10 = ${x * 10}` },
  { f: (x) => x * 2 + 1, t: '× 2 en dan + 1', uit: (x) => `${x} × 2 = ${x * 2}, + 1 = ${x * 2 + 1}` },
];

function figuurVerandering() {
  const soort = kies(['kleur', 'klein', 'draai', 'leeg', 'aantal']);
  const A = willekeurigeFiguur(soort === 'draai' ? { vorm: kies(DRAAIBAAR) } : {});
  let C = { ...A, vorm: kies(VORMEN.filter((v) => v !== A.vorm)) };
  if (soort === 'draai') C = { ...A, vorm: kies(DRAAIBAAR.filter((v) => v !== A.vorm)) };
  if (soort === 'aantal') { A.aantal = 1; C.aantal = 1; }
  if (soort !== 'kleur') C.kleur = kies(KLEUREN_LIJST.filter((k) => k !== A.kleur));
  const nieuweKleur = kies(KLEUREN_LIJST.filter((k) => k !== A.kleur && k !== C.kleur));
  const doe = {
    kleur: (f) => ({ ...f, kleur: nieuweKleur }),
    klein: (f) => ({ ...f, klein: true }),
    draai: (f) => ({ ...f, draai: (f.draai || 0) + 90 }),
    leeg: (f) => ({ ...f, leeg: true }),
    aantal: (f) => ({ ...f, aantal: 2 }),
  };
  const uitleg = {
    kleur: `De figuur krijgt een andere kleur: ${A.kleur} wordt ${nieuweKleur}.`,
    klein: 'De figuur wordt klein gemaakt.',
    draai: 'De figuur draait een kwartslag met de klok mee.',
    leeg: 'De figuur wordt leeg: alleen de rand blijft over.',
    aantal: 'Er komt er nog één bij: van 1 naar 2.',
  }[soort];
  const D = doe[soort](C);
  const kandidaten = [C, doe[soort](A), ...Object.entries(doe).filter(([k]) => k !== soort).map(([, f]) => f(C))];
  return { A, B: doe[soort](A), C, D, kandidaten: husselen(kandidaten), uitleg };
}

function toonAnalogieVraag() {
  const id = ronde.reeks.id;
  if (id === 1) {
    const v = nieuweVraag(figuurVerandering, (v) => figuurSvg(v.A) + figuurSvg(v.C));
    const { juist, opties } = figuurOpties(v.D, v.kandidaten);
    keuzeVraag({
      vraag: 'Wat gebeurt er links? Doe rechts precies hetzelfde.',
      beeld: `<div class="analogie">
          <div class="figuur-rij"><div class="vak">${figuurSvg(v.A)}</div><span class="pijl-teken">→</span><div class="vak">${figuurSvg(v.B)}</div></div>
          <div class="figuur-rij"><div class="vak">${figuurSvg(v.C)}</div><span class="pijl-teken">→</span><div class="vak vraagteken">?</div></div>
        </div>`,
      opties, juist,
      uitleg: () => v.uitleg,
      naFout: () => { $('.vraagteken').innerHTML = juist; $('.vraagteken').classList.add('goed'); },
    });
    return;
  }
  if (id === 2) {
    const v = nieuweVraag(() => {
      const verband = kies(VERBANDEN);
      const [p1, p2] = husselen(verband.paren);
      return { verband, p1, p2 };
    }, (v) => v.p1[0] + v.p2[0]);
    const { verband, p1, p2 } = v;
    const juist = p2[1];
    const zelfde = verband.paren.map((p) => p[1]).filter((w) => w !== juist && w !== p1[1]);
    const ander = kies(VERBANDEN.filter((x) => x !== verband)).paren.map((p) => p[1]);
    const fout = [...husselen(zelfde).slice(0, 2), kies(ander)].filter((w) => w !== juist);
    keuzeVraag({
      vraag: `<b>${p1[0]}</b> → <b>${p1[1]}</b><br>zoals<br><b>${p2[0]}</b> → … ?`,
      opties: husselen([juist, ...afleidersUit(juist, fout)]),
      juist,
      uitleg: () => `${verband.zin(zonderEmoji(p1[0]), p1[1])} ${verband.zin(zonderEmoji(p2[0]), p2[1])}`,
    });
    return;
  }
  // 3: getallenmachine — drie voorbeelden, zodat maar één regel past
  const v = nieuweVraag(() => {
    for (;;) {
      const regel = kies(MACHINE_REGELS);
      const invoer = husselen(Array.from({ length: 10 }, (_, i) => i + (regel.min || 1))).slice(0, 4);
      const voorbeelden = invoer.slice(0, 3);
      const past = MACHINE_REGELS.filter((r) => voorbeelden.every((x) => r.f(x) === regel.f(x)));
      if (past.length === 1) return { regel, voorbeelden, x: invoer[3] };
    }
  }, (v) => v.regel.t + v.x);
  const { regel, voorbeelden, x } = v;
  getalVraag({
    boven: `<p class="opdracht">🏭 De getallenmachine doet steeds hetzelfde.</p>
      <div class="machine">${voorbeelden.map((n) => `<span>${n} → ${regel.f(n)}</span>`).join('')}</div>`,
    som: `${x}`,
    teken: '→',
    antwoord: regel.f(x),
    uitleg: () => `De machine doet steeds <b>${regel.t}</b>. ${voorbeelden.map(regel.uit).join(', ')}. Dus ${regel.uit(x)}.`,
  });
}


/* ---------- Redeneren ---------- */

const REDENEER_REEKSEN = [
  { id: 1, naam: 'Groter en kleiner', voorbeeld: 'Tom is groter dan Lisa…' },
  { id: 2, naam: 'Vier op een rij', voorbeeld: 'wie is het snelst van vier?' },
  { id: 3, naam: 'Wie heeft wat?', voorbeeld: 'Noor heeft geen hond…' },
  { id: 4, naam: 'Klopt het?', voorbeeld: 'Alle katten hebben een staart…' },
];

const NAMEN = ['Tom', 'Lisa', 'Sam', 'Noor', 'Bram', 'Eva', 'Daan', 'Sara', 'Finn', 'Zoë', 'Mila', 'Luuk'];
const VERGELIJK = [
  { meer: 'groter', minder: 'kleiner', meest: 'het grootst', minst: 'het kleinst' },
  { meer: 'ouder', minder: 'jonger', meest: 'het oudst', minst: 'het jongst' },
  { meer: 'sneller', minder: 'langzamer', meest: 'het snelst', minst: 'het langzaamst' },
  { meer: 'langer', minder: 'korter', meest: 'het langst', minst: 'het kortst' },
];

function maakVolgorde(aantal) {
  const mensen = husselen(NAMEN).slice(0, aantal);            // van meest naar minst
  const v = kies(VERGELIJK);
  const zinnen = husselen(mensen.slice(0, -1).map((m, i) => (kans(0.5)
    ? `${m} is ${v.meer} dan ${mensen[i + 1]}.`
    : `${mensen[i + 1]} is ${v.minder} dan ${m}.`)));
  const vraag = kies(aantal === 3 ? ['meest', 'minst', 'midden'] : ['meest', 'minst']);
  const juist = vraag === 'meest' ? mensen[0] : vraag === 'minst' ? mensen[aantal - 1] : mensen[1];
  const vraagZin = vraag === 'midden' ? `Wie staat er in het midden?` : `Wie is ${v[vraag]}?`;
  return {
    tekst: `${zinnen.join(' ')}<br><b>${vraagZin}</b>`,
    opties: husselen(mensen), juist,
    uitleg: `Zet ze op volgorde, van ${v.meest.replace('het ', '')} naar ${v.minst.replace('het ', '')}: ${mensen.join(' → ')}. Dus ${juist}.`,
  };
}

const HUISDIEREN = [['🐶', 'de hond'], ['🐱', 'de kat'], ['🐰', 'het konijn'], ['🐹', 'de hamster'], ['🐟', 'de vis']];
function maakWieHeeftWat() {
  const mensen = husselen(NAMEN).slice(0, 3);
  const dieren = husselen(HUISDIEREN).slice(0, 3);
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const echt = kies(perms);                                  // echt[i] = dier van mens i
  const alleHints = [];
  mensen.forEach((m, i) => {
    alleHints.push({ zin: `${m} heeft ${dieren[echt[i]][1]}.`, test: (p) => p[i] === echt[i] });
    dieren.forEach((d, j) => {
      if (j !== echt[i]) alleHints.push({ zin: `${m} heeft niet ${d[1]}.`, test: (p) => p[i] !== j });
    });
  });
  // Zoek twee hints die samen precies één oplossing overlaten (liefst één "niet"-hint)
  for (let poging = 0; poging < 200; poging++) {
    const hints = husselen(alleHints).slice(0, 2);
    const over = perms.filter((p) => hints.every((h) => h.test(p)));
    if (over.length === 1 && hints.some((h) => h.zin.includes('niet'))) {
      const j = rnd(0, 2);
      const juist = mensen[echt.indexOf(j)];
      const uitleg = mensen.map((m, i) => `${m} ${dieren[echt[i]][0]}`).join(', ');
      return {
        tekst: `Drie kinderen hebben elk één huisdier: ${dieren.map((d) => d[0]).join(' ')}.<br>${hints.map((h) => h.zin).join(' ')}<br><b>Wie heeft ${dieren[j][1]}?</b>`,
        opties: husselen(mensen), juist,
        uitleg: `Probeer het uit: het kan maar op één manier. ${uitleg}.`,
      };
    }
  }
  return maakWieHeeftWat();
}

const KLOPT = [
  { tekst: 'Alle katten hebben een staart. Minoes is een kat. Heeft Minoes een staart?', juist: 'Ja', uitleg: 'Alle katten hebben een staart, en Minoes is een kat. Dus ja.' },
  { tekst: 'Alle honden zijn dieren. Bello is een dier. Is Bello een hond?', juist: 'Dat weet je niet', uitleg: 'Bello is een dier, maar er zijn ook andere dieren. Bello kan ook een kat of een paard zijn.' },
  { tekst: 'Alle vogels hebben veren. Een vis heeft geen veren. Is een vis een vogel?', juist: 'Nee', uitleg: 'Alle vogels hebben veren. Een vis heeft geen veren, dus het kan geen vogel zijn.' },
  { tekst: 'Alle kinderen in de klas hebben een rugzak. Mila zit in de klas. Heeft Mila een rugzak?', juist: 'Ja', uitleg: 'Iedereen in de klas heeft een rugzak, en Mila zit in de klas.' },
  { tekst: 'Alle appels zijn fruit. Dit is fruit. Is het een appel?', juist: 'Dat weet je niet', uitleg: 'Het is fruit, maar het kan ook een banaan of een peer zijn.' },
  { tekst: 'Als het regent, wordt de straat nat. Het regent. Wordt de straat nat?', juist: 'Ja', uitleg: 'Als het regent, wordt de straat nat. Het regent, dus ja.' },
  { tekst: 'Als het regent, wordt de straat nat. De straat is nat. Heeft het geregend?', juist: 'Dat weet je niet', uitleg: 'De straat kan ook nat zijn omdat iemand de tuin sproeit of de auto wast.' },
  { tekst: 'Alle sterren op het bord zijn geel. Dit is een ster van het bord. Is hij rood?', juist: 'Nee', uitleg: 'Alle sterren op het bord zijn geel, dus deze is niet rood.' },
  { tekst: 'Sommige honden zijn bruin. Bello is een hond. Is Bello bruin?', juist: 'Dat weet je niet', uitleg: '"Sommige" betekent: niet allemaal. Bello kan bruin zijn, maar ook zwart of wit.' },
  { tekst: 'Niemand in het zwembad heeft schoenen aan. Daan is in het zwembad. Heeft Daan schoenen aan?', juist: 'Nee', uitleg: 'Niemand in het zwembad heeft schoenen aan, dus Daan ook niet.' },
  { tekst: 'Alle fietsen in de stalling zijn blauw. Deze fiets is rood. Staat hij in de stalling?', juist: 'Nee', uitleg: 'Alle fietsen in de stalling zijn blauw. Deze is rood, dus hij staat er niet.' },
  { tekst: 'Alle kinderen die zwemmen, worden nat. Sara is nat. Heeft Sara gezwommen?', juist: 'Dat weet je niet', uitleg: 'Sara kan ook nat zijn van de regen of de douche.' },
];

function toonRedeneerVraag() {
  const id = ronde.reeks.id;
  if (id === 4) {
    const k = nieuweVraag(() => kies(KLOPT), (k) => k.tekst);
    return keuzeVraag({ vraag: k.tekst, opties: ['Ja', 'Nee', 'Dat weet je niet'], juist: k.juist, uitleg: () => k.uitleg });
  }
  const v = nieuweVraag(() => (id === 1 ? maakVolgorde(3) : id === 2 ? maakVolgorde(4) : maakWieHeeftWat()), (v) => v.tekst);
  keuzeVraag({ vraag: `<span class="redeneer">${v.tekst}</span>`, opties: v.opties, juist: v.juist, uitleg: () => v.uitleg });
}

// Uitleg: stap voor stap op volgorde zetten, en het verschil tussen "alle" en "sommige"
function toonRedeneerUitleg() {
  const stappen = [
    { zin: 'Tom is groter dan Lisa.', rij: ['Tom', 'Lisa'] },
    { zin: 'Lisa is groter dan Sam.', rij: ['Tom', 'Lisa', 'Sam'] },
    { zin: 'Dus: Tom is het grootst, Sam het kleinst!', rij: ['Tom', 'Lisa', 'Sam'], klaar: true },
  ];
  let stap = 0;
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Slim redeneren</h1>
    </header>
    <main class="uitleg">
      <section class="paneel">
        <h2>1. Op volgorde zetten</h2>
        <p class="uitleg-zin">Teken het in je hoofd: zet iedereen op een rij, van groot naar klein.</p>
        <p class="tijd-groot" id="stap-zin"></p>
        <div class="volgorde-rij" id="rij"></div>
        <div><button class="knop klein" id="volgende-stap">Volgende stap ➜</button></div>
      </section>
      <section class="paneel">
        <h2>2. Alle, sommige en niemand</h2>
        <p class="uitleg-zin"><b>Alle</b> katten hebben een staart: dan geldt het voor élke kat.<br>
          <b>Sommige</b> honden zijn bruin: dan geldt het niet voor iedereen. Je weet het dus niet zeker.<br>
          <b>Niemand</b> heeft schoenen aan: dan geldt het voor helemaal niemand.</p>
        <p class="uitleg-zin">💡 Pas op voor deze valkuil: "Alle honden zijn dieren. Bello is een dier." Is Bello dan een hond? <b>Dat weet je niet!</b> Bello kan ook een kat zijn.</p>
      </section>
    </main>
  `);
  const lengte = { Tom: 150, Lisa: 120, Sam: 95 };
  function teken() {
    const s = stappen[stap];
    $('#stap-zin').textContent = s.zin;
    $('#rij').innerHTML = s.rij.map((n) => `<div class="persoon ${s.klaar ? 'klaar' : ''}"><div class="poppetje" style="height:${lengte[n] * 0.6}px"></div>${n}</div>`).join('');
    $('#volgende-stap').textContent = stap === stappen.length - 1 ? '↺ Opnieuw' : 'Volgende stap ➜';
  }
  $('#volgende-stap').onclick = () => { stap = (stap + 1) % stappen.length; geluid.tik(); teken(); };
  $('#terug').onclick = () => toonModule('redeneren');
  teken();
}


/* ---------- Aanmelden ---------- */

MODULES.patroon = {
  naam: '🔷 Patronen', reeksen: PATROON_REEKSEN, vraag: toonPatroonVraag,
  uitleg: toonPatroonUitleg, uitlegNaam: 'maak je eigen patroon', terug: toonBreinbrekersMenu,
};
MODULES.getalreeks = {
  naam: '🔢 Getallenreeksen', reeksen: GETALREEKS_REEKSEN, vraag: toonGetalreeksVraag,
  uitleg: toonGetalreeksUitleg, uitlegNaam: 'sprongen ontdekken', terug: toonBreinbrekersMenu,
};
MODULES.matrix = {
  naam: '🟦 Puzzelvakken', reeksen: MATRIX_REEKSEN, vraag: toonMatrixVraag,
  uitleg: toonMatrixUitleg, uitlegNaam: 'rijen en kolommen', terug: toonBreinbrekersMenu,
};
MODULES.vreemd = { naam: '🙃 Wat hoort er niet bij?', reeksen: VREEMD_REEKSEN, vraag: toonVreemdVraag, terug: toonBreinbrekersMenu };
MODULES.analogie = { naam: '🔗 Dit is tot dat als…', reeksen: ANALOGIE_REEKSEN, vraag: toonAnalogieVraag, terug: toonBreinbrekersMenu };
MODULES.redeneren = {
  naam: '🤔 Redeneren', reeksen: REDENEER_REEKSEN, vraag: toonRedeneerVraag,
  uitleg: toonRedeneerUitleg, uitlegNaam: 'slim redeneren', terug: toonBreinbrekersMenu,
};
