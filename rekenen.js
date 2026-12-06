'use strict';

/* =========================================================
   Rekenmodules: Sommen, Deelsommen, Getallenlijn en Geld.
   Elke module meldt zich onderaan aan in MODULES (zie app.js).
   ========================================================= */

const kans = (p) => Math.random() < p;


/* ---------- Sommen ---------- */

const SOM_REEKSEN = [
  { id: 1, naam: 'Plus tot 100', voorbeeld: '37 + 25' },
  { id: 2, naam: 'Min tot 100', voorbeeld: '62 − 27' },
  { id: 3, naam: 'Tot 1000 met ronde getallen', voorbeeld: '340 + 250 · 800 − 350' },
  { id: 4, naam: 'Plus en min tot 1000', voorbeeld: '456 + 278 · 702 − 345' },
  { id: 5, naam: 'Grote keersommen', voorbeeld: '6 × 15 · 4 × 25' },
  { id: 6, naam: 'Alles door elkaar', voorbeeld: '+  −  ×' },
];

function maakSomVoor(id) {
  if (id === 6) return maakSomVoor(rnd(1, 5));
  let a, b, op;
  if (id === 1) {
    op = '+';
    const overTiental = kans(0.7);              // zoals 37 + 25: de eenheden komen boven de 10
    do { a = rnd(11, 88); b = rnd(11, 99 - a); } while ((a % 10) + (b % 10) >= 10 !== overTiental);
  } else if (id === 2) {
    op = '−';
    const lenen = kans(0.7);                    // zoals 62 − 27: 2 − 7 kan niet zomaar
    do { a = rnd(30, 99); b = rnd(11, a - 11); } while ((a % 10 < b % 10) !== lenen);
  } else if (id === 3) {
    if (kans(0.5)) { op = '+'; a = rnd(11, 89) * 10; b = rnd(1, (1000 - a) / 10) * 10; }
    else { op = '−'; a = rnd(20, 100) * 10; b = rnd(1, a / 10 - 1) * 10; }
  } else if (id === 4) {
    if (kans(0.5)) { op = '+'; a = rnd(101, 789); b = rnd(11, 999 - a); }
    else { op = '−'; a = rnd(200, 999); b = rnd(11, a - 50); }
  } else {
    op = '×';
    const soort = rnd(1, 4);
    b = rnd(2, 9);
    a = soort === 1 ? rnd(11, 19) : soort === 2 ? kies([15, 20, 25, 50]) : soort === 3 ? rnd(2, 9) * 10 : rnd(21, 49);
    if (soort === 4) b = rnd(2, 5);
  }
  const antwoord = op === '+' ? a + b : op === '−' ? a - b : a * b;
  return { a, b, op, antwoord };
}

// Rijgen in stapjes: 456 + 278 → 456 + 200, + 70, + 8
function rijgUitleg({ a, b, op, antwoord }) {
  if (op === '×') {
    const t = Math.floor(a / 10) * 10;
    const e = a % 10;
    if (!e) return `${a / 10} × ${b} = ${(a / 10) * b}. Dus ${a} × ${b} = <b>${antwoord}</b> (een nul erachter).`;
    return `Splits ${a} in ${t} en ${e}. ${t} × ${b} = ${t * b} en ${e} × ${b} = ${e * b}. Samen ${t * b} + ${e * b} = <b>${antwoord}</b>.`;
  }
  const delen = [100, 10, 1].map((w) => Math.floor((b % (w * 10)) / w) * w).filter(Boolean);
  let nu = a;
  const stappen = delen.map((d) => {
    const n = op === '+' ? nu + d : nu - d;
    const tekst = `${nu} ${op} ${d} = ${n}`;
    nu = n;
    return tekst;
  });
  return `In stapjes: ${stappen.join(', dan ')}. Dus <b>${antwoord}</b>.`;
}

function toonSomVraag() {
  const som = nieuweVraag(() => maakSomVoor(ronde.reeks.id), (s) => `${s.a}${s.op}${s.b}`);
  getalVraag({ som: `${som.a} ${som.op} ${som.b}`, antwoord: som.antwoord, uitleg: () => rijgUitleg(som) });
}


/* ---------- Deelsommen ---------- */

const DEEL_REEKSEN = [
  { id: 1, naam: 'Tafels omgekeerd', voorbeeld: '35 : 5 · 40 : 10' },
  { id: 2, naam: 'Alle tafels', voorbeeld: '56 : 7 · 72 : 9' },
  { id: 3, naam: 'Met rest', voorbeeld: '17 : 5 = 3 rest 2' },
  { id: 4, naam: 'Grote deelsommen', voorbeeld: '84 : 4 · 96 : 3' },
];

const restTekst = (q, r) => (r ? `${q} rest ${r}` : `${q}`);

function toonDeelVraag() {
  const id = ronde.reeks.id;

  if (id === 3) {
    const v = nieuweVraag(() => {
      const b = rnd(2, 9);
      const q = rnd(1, 9);
      return { b, q, r: rnd(1, b - 1) };
    }, (v) => `${v.q * v.b + v.r}:${v.b}`);
    const { b, q, r } = v;
    const a = q * b + r;
    const juist = restTekst(q, r);
    const kandidaten = [[q, r + 1], [q, r - 1], [q + 1, r], [q - 1, r], [q + 1, 0], [q, 0], [q - 1, r + b]]
      .filter(([qq, rr]) => qq >= 0 && rr >= 0 && rr < b)
      .map(([qq, rr]) => restTekst(qq, rr));
    keuzeVraag({
      vraag: `<b>${a} : ${b}</b> = ?<br><span class="klein">Hoe vaak past ${b} in ${a}, en hoeveel blijft er over?</span>`,
      opties: husselen([juist, ...afleidersUit(juist, kandidaten)]),
      juist,
      uitleg: () => `${q} × ${b} = ${q * b} past erin. ${q + 1} × ${b} = ${(q + 1) * b} is te veel.
        Van ${a} blijft ${a} − ${q * b} = ${r} over. Dus <b>${juist}</b>.`,
    });
    return;
  }

  const v = nieuweVraag(() => {
    if (id === 1) return { b: kies([2, 3, 4, 5, 10]), q: rnd(1, 10) };
    if (id === 2) return { b: kans(0.6) ? kies([6, 7, 8, 9]) : rnd(2, 10), q: rnd(2, 10) };
    const b = rnd(2, 9);
    return { b, q: rnd(11, Math.min(30, Math.floor(200 / b))) };
  }, (v) => `${v.q * v.b}:${v.b}`);
  const { b, q } = v;
  const a = q * b;
  const uitleg = () => {
    if (id < 4) return `Denk aan de tafel van ${b}: ${q} × ${b} = ${a}. Dus ${a} : ${b} = <b>${q}</b>.`;
    const t = Math.floor(q / 10) * 10;
    const deel1 = t * b;
    const deel2 = a - deel1;
    return `Splits ${a} in ${deel1} en ${deel2}. ${deel1} : ${b} = ${t} en ${deel2} : ${b} = ${q - t}. Samen <b>${q}</b>.`;
  };
  getalVraag({ som: `${a} : ${b}`, antwoord: q, uitleg, max: 3 });
}

// Uitleg: snoepjes eerlijk verdelen over een aantal kinderen
function toonVerdeelUitleg() {
  let n = 17;
  let k = 5;
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Eerlijk verdelen</h1>
    </header>
    <main class="uitleg verdeel">
      <div class="verdeel-instellen">
        <label class="schuif-label">🍬 Snoepjes: <b id="n-tekst"></b>
          <input type="range" id="n" min="1" max="40" value="${n}" class="schuif">
        </label>
        <div class="schuif-label">Kinderen:
          <div class="aantal-knoppen">
            ${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((x) => `<button class="min-knop" data-k="${x}">${x}</button>`).join('')}
          </div>
        </div>
      </div>
      <p class="tijd-groot" id="som"></p>
      <div class="verdeel-borden" id="borden"></div>
      <div class="verdeel-over" id="over"></div>
      <p class="uitleg-zin midden-tekst" id="zin"></p>
    </main>
  `);
  function teken() {
    const q = Math.floor(n / k);
    const r = n % k;
    $('#n-tekst').textContent = n;
    $$('[data-k]').forEach((b) => b.classList.toggle('aan', Number(b.dataset.k) === k));
    $('#som').textContent = `${n} : ${k} = ${restTekst(q, r)}`;
    $('#borden').innerHTML = Array.from({ length: k }, (_, i) => `
      <div class="bord"><span class="bord-kind">${AVATARS[i]}</span>
        <span class="bord-snoep">${'🍬'.repeat(q) || '—'}</span><b>${q}</b></div>`).join('');
    $('#over').innerHTML = r ? `Over: ${'🍬'.repeat(r)} <b>${r}</b>` : 'Niets over!';
    $('#zin').innerHTML = `${n} snoepjes eerlijk verdelen over ${k} kinderen: ieder krijgt <b>${q}</b>${r ? `, en er blijven <b>${r}</b> over` : ''}.
      <br>Controle: ${k} × ${q} = ${k * q}${r ? `, plus ${r} over = ${n}` : ''}.`;
  }
  $('#n').oninput = (e) => { n = Number(e.target.value); teken(); };
  $$('[data-k]').forEach((b) => { b.onclick = () => { k = Number(b.dataset.k); geluid.tik(); teken(); }; });
  $('#terug').onclick = () => toonModule('delen');
  teken();
}


/* ---------- Getallenlijn ----------
   Alle waarden rekenen we in hele "eenheden" (bij kommagetallen in tienden),
   zodat er geen afrondfouten ontstaan. */

const LIJN_REEKSEN = [
  { id: 1, naam: 'Tot 100: waar ligt het?', voorbeeld: 'Tik op 47' },
  { id: 2, naam: 'Tot 100: welk getal is het?', voorbeeld: 'Waar wijst de pijl naar?' },
  { id: 3, naam: 'Tot 1000', voorbeeld: 'Tik op 450 · welk getal?' },
  { id: 4, naam: 'Kommagetallen', voorbeeld: 'Waar ligt 2,5?' },
  { id: 5, naam: 'Inzoomen', voorbeeld: 'tussen 2 en 3 · tussen 300 en 400' },
];

// Een getallenlijn: van min tot max (in eenheden), streepjes per klein/middel/groot, dec = cijfers na de komma
const LIJNEN = {
  tot100:  { min: 0, max: 100, klein: 1, middel: 5, groot: 10, dec: 0 },
  tot1000: { min: 0, max: 1000, klein: 10, middel: 50, groot: 100, dec: 0 },
  komma:   { min: 0, max: 100, klein: 1, middel: 5, groot: 10, dec: 1 },        // 0 t/m 10 in tienden
};
const zoomLijn = (van, dec) => (dec
  ? { min: van, max: van + 10, klein: 1, middel: 5, groot: 10, dec: 1, alleLabels: true }
  : { min: van, max: van + 100, klein: 1, middel: 5, groot: 10, dec: 0 });

const getalTekst = (eenheden, dec) => (dec ? (eenheden / 10).toFixed(1).replace('.', ',').replace(',0', '') : String(eenheden));
const LX = (l, v) => 40 + ((v - l.min) / (l.max - l.min)) * 920;

function lijnSvg(l) {
  let streepjes = '';
  for (let v = l.min; v <= l.max; v += l.klein) {
    const groot = v % l.groot === 0;
    const middel = v % l.middel === 0;
    const h = groot ? 26 : middel ? 18 : 10;
    const x = LX(l, v).toFixed(1);
    streepjes += `<line x1="${x}" x2="${x}" y1="${80 - h}" y2="${80 + h}" class="${groot ? 'groot' : middel ? 'middel' : ''}"/>`;
    const label = groot || (l.alleLabels && middel);
    if (label) streepjes += `<text x="${x}" y="${128}" class="lijn-getal">${getalTekst(v, l.dec)}</text>`;
  }
  return `
    <svg class="getallenlijn" viewBox="0 0 1000 150">
      <line x1="30" x2="970" y1="80" y2="80" class="as"/>
      ${streepjes}
      <g class="markers"></g>
    </svg>`;
}

// Zet een pijltje (met getal erboven) op de lijn
function lijnMarker(svg, l, v, klasse, tekst = '') {
  const x = LX(l, v).toFixed(1);
  $('.markers', svg).insertAdjacentHTML('beforeend', `
    <g class="marker ${klasse}" transform="translate(${x} 0)">
      ${tekst ? `<text y="22" class="marker-tekst">${tekst}</text>` : ''}
      <path d="M0 76 L-13 38 L13 38 Z"/>
    </g>`);
}

// Waar op de lijn tikte het kind? (in eenheden, afgerond op een klein streepje)
function lijnWaarde(svg, l, e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  const v = l.min + ((p.x - 40) / 920) * (l.max - l.min);
  return Math.max(l.min, Math.min(l.max, Math.round(v / l.klein) * l.klein));
}

function tussenUitleg(l, v) {
  const lo = Math.floor(v / l.groot) * l.groot;
  const hi = lo + l.groot;
  if (v === lo) return `${getalTekst(v, l.dec)} staat precies bij een lang streepje met een getal.`;
  const midden = lo + l.groot / 2;
  const waar = v === midden ? 'precies in het midden' : v < midden ? 'dichter bij ' + getalTekst(lo, l.dec) : 'dichter bij ' + getalTekst(hi, l.dec);
  return `${getalTekst(v, l.dec)} ligt tussen ${getalTekst(lo, l.dec)} en ${getalTekst(hi, l.dec)}, ${waar}.
    Elk klein streepje is ${getalTekst(l.klein, l.dec)}.`;
}

function toonLijnVraag() {
  const id = ronde.reeks.id;
  const tikken = id === 1 || (id !== 2 && ronde.nr % 2 === 1);
  const v = nieuweVraag(() => {
    let l, doel, marge;
    if (id <= 2) {
      l = LIJNEN.tot100;
      doel = kans(0.8) ? rnd(1, 99) : rnd(1, 9) * 10;
      marge = 2;
    } else if (id === 3) {
      l = LIJNEN.tot1000;
      doel = rnd(1, 99) * 10;
      marge = 20;
    } else if (id === 4) {
      l = LIJNEN.komma;
      doel = kans(0.5) ? rnd(1, 19) * 5 : rnd(1, 99);
      marge = 2;
    } else {
      const komma = kans(0.5);
      l = komma ? zoomLijn(rnd(0, 9) * 10, 1) : zoomLijn(rnd(1, 9) * 100, 0);
      doel = l.min + rnd(1, 9) + (komma ? 0 : rnd(1, 9) * 10 - rnd(1, 9));
      doel = Math.max(l.min + 1, Math.min(l.max - 1, doel));
      marge = komma ? 0 : 1;
    }
    if (doel % l.groot === 0 && kans(0.7)) doel += l.klein * rnd(1, 4);
    return { l, doel, marge };
  }, (v) => `${v.l.min}-${v.doel}`);
  const { l, doel, marge } = v;
  const tekst = getalTekst(doel, l.dec);

  if (!tikken) {
    // Welk getal is het? Het pijltje staat er al.
    const kandidaten = [1, 2, 5, 10, l.groot, l.middel, 2 * l.klein, 3 * l.klein]
      .flatMap((d) => [doel + d * (l.klein === 10 && d < 10 ? 10 : 1), doel - d * (l.klein === 10 && d < 10 ? 10 : 1)])
      .filter((x) => x > l.min && x < l.max)
      .map((x) => getalTekst(x, l.dec));
    keuzeVraag({
      vraag: 'Welk getal hoort bij de pijl?',
      beeld: lijnSvg(l),
      stapel: true,
      opties: husselen([tekst, ...afleidersUit(tekst, kandidaten)]),
      juist: tekst,
      uitleg: () => tussenUitleg(l, doel),
      naTekenen: () => lijnMarker($('.getallenlijn'), l, doel, 'vraag'),
    });
    return;
  }

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">Tik op de lijn: waar ligt <b>${tekst}</b>?</p>
      <div class="lijn-vak">${lijnSvg(l)}</div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  const svg = $('.getallenlijn');
  svg.classList.add('tikbaar');
  let klaar = false;
  svg.addEventListener('pointerdown', (e) => {
    if (klaar) return;
    klaar = true;
    svg.classList.remove('tikbaar');
    const gekozen = lijnWaarde(svg, l, e);
    const goed = Math.abs(gekozen - doel) <= marge;
    registreer(goed);
    if (goed) {
      geluid.goed();
      lijnMarker(svg, l, doel, 'goed', tekst);
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 1200);
      return;
    }
    geluid.fout();
    lijnMarker(svg, l, gekozen, 'fout', getalTekst(gekozen, l.dec));
    lijnMarker(svg, l, doel, 'goed', tekst);
    $('#melding').innerHTML = `<span class="fout-tekst">Jij tikte op ${getalTekst(gekozen, l.dec)}. ${tekst} ligt bij de groene pijl.</span>
      <p class="uitleg-zin">${tussenUitleg(l, doel)}</p>`;
    toonVerder();
  });
}

// Uitleg: schuif over de getallenlijn en zie hoe het getal is opgebouwd
function toonLijnUitleg() {
  const soorten = [
    { naam: 'Tot 100', l: LIJNEN.tot100, v: 47 },
    { naam: 'Tot 1000', l: LIJNEN.tot1000, v: 470 },
    { naam: 'Kommagetallen', l: LIJNEN.komma, v: 25 },
    { naam: 'Inzoomen: 2 tot 3', l: zoomLijn(20, 1), v: 27 },
  ];
  let keuze = soorten[0];
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 De getallenlijn</h1>
    </header>
    <main class="uitleg">
      <div class="aantal-knoppen midden-rij">
        ${soorten.map((s, i) => `<button class="min-knop" data-s="${i}">${s.naam}</button>`).join('')}
      </div>
      <p class="tijd-groot midden-tekst" id="getal"></p>
      <div class="lijn-vak" id="lijn"></div>
      <input type="range" id="schuif" class="schuif breed">
      <p class="uitleg-zin midden-tekst" id="zin"></p>
      <p class="klein midden-tekst">Tip: je kunt ook op de lijn tikken.</p>
    </main>
  `);
  function opbouw(v, l) {
    if (l.dec) {
      const heel = Math.floor(v / 10);
      const tiend = v % 10;
      const extra = tiend === 5 ? ` Dat is ${heel ? heel + ' en ' : ''}een half.` : '';
      return `${getalTekst(v, 1)} = <b>${heel}</b> ${heel === 1 ? 'hele' : 'hele'} en <b>${tiend}</b> ${tiend === 1 ? 'tiende' : 'tienden'}.${extra}
        Tussen twee hele getallen zitten 10 kleine stapjes van 0,1.`;
    }
    const h = Math.floor(v / 100);
    const t = Math.floor((v % 100) / 10);
    const e = v % 10;
    const delen = [];
    if (h) delen.push(`<b>${h}</b> ${h === 1 ? 'honderdtal' : 'honderdtallen'}`);
    if (t) delen.push(`<b>${t}</b> ${t === 1 ? 'tiental' : 'tientallen'}`);
    if (e) delen.push(`<b>${e}</b> ${e === 1 ? 'eenheid' : 'eenheden'}`);
    return `${v} = ${delen.join(' en ') || '0'}.`;
  }
  function teken(v) {
    const l = keuze.l;
    keuze.v = v;
    $('#getal').textContent = getalTekst(v, l.dec);
    const svg = $('#lijn .getallenlijn');
    $('.markers', svg).innerHTML = '';
    lijnMarker(svg, l, v, 'vraag');
    $('#schuif').value = v;
    $('#zin').innerHTML = `${opbouw(v, l)}<br>${tussenUitleg(l, v)}`;
  }
  function kiesSoort(s) {
    keuze = s;
    const l = s.l;
    $('#lijn').innerHTML = lijnSvg(l);
    const svg = $('#lijn .getallenlijn');
    svg.classList.add('tikbaar');
    let sleept = false;
    svg.addEventListener('pointerdown', (e) => { sleept = true; svg.setPointerCapture(e.pointerId); teken(lijnWaarde(svg, l, e)); });
    svg.addEventListener('pointermove', (e) => { if (sleept) teken(lijnWaarde(svg, l, e)); });
    svg.addEventListener('pointerup', () => { sleept = false; });
    Object.assign($('#schuif'), { min: l.min, max: l.max, step: l.klein });
    $$('[data-s]').forEach((b) => b.classList.toggle('aan', soorten[Number(b.dataset.s)] === s));
    teken(s.v);
  }
  $('#schuif').oninput = (e) => teken(Number(e.target.value));
  $$('[data-s]').forEach((b) => { b.onclick = () => { geluid.tik(); kiesSoort(soorten[Number(b.dataset.s)]); }; });
  $('#terug').onclick = () => toonModule('lijn');
  kiesSoort(keuze);
}


/* ---------- Geld ----------
   Alle bedragen in centen, zodat er geen afrondfouten ontstaan. */

const GELD_REEKSEN = [
  { id: 1, naam: 'Tel het geld', voorbeeld: '€ 5 + € 2 + 50 cent = ?' },
  { id: 2, naam: 'Betaal precies', voorbeeld: 'Leg € 7,35 neer' },
  { id: 3, naam: 'Wisselgeld', voorbeeld: '€ 2,30 betalen met € 5' },
  { id: 4, naam: 'Boodschappen', voorbeeld: '€ 2,45 + € 1,30 = ?' },
];

const MUNTEN = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const SPULLEN = [
  ['🍦', 'een ijsje'], ['📕', 'een boek'], ['🧃', 'een pakje drinken'], ['🎈', 'een ballon'],
  ['🧸', 'een knuffel'], ['🍫', 'een reep chocola'], ['✏️', 'een potlood'], ['⚽', 'een bal'],
  ['🍎', 'een appel'], ['🥐', 'een croissant'], ['🖍️', 'krijtjes'], ['🧩', 'een puzzel'],
];

function euro(c) {
  return `€ ${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
}
const muntNaam = (v) => (v < 100 ? `${v} cent` : `€ ${v / 100}`);

function geldHtml(v, extra = '') {
  return v >= 500
    ? `<span class="biljet b${v}" ${extra}>€${v / 100}</span>`
    : `<span class="munt m${v}" ${extra}>${v < 100 ? v + 'c' : '€' + v / 100}</span>`;
}

// Een bedrag maken met zo min mogelijk munten en briefjes (de "slimme" manier)
function slimBetalen(c) {
  const uit = [];
  for (const m of [...MUNTEN].reverse()) {
    while (c >= m) { uit.push(m); c -= m; }
  }
  return uit;
}

const centenRond = () => kies([0, 5, 10, 20, 25, 30, 40, 45, 50, 55, 60, 70, 75, 80, 85, 90, 95]);

function toonGeldVraag() {
  const id = ronde.reeks.id;
  if (id === 2) return betaalVraag();

  if (id === 1) {
    const stukken = nieuweVraag(() => {
      const aantal = rnd(3, 7);
      return Array.from({ length: aantal }, () => kies(MUNTEN.slice(0, 9))).sort((a, b) => b - a);
    }, (s) => s.join());
    const totaal = stukken.reduce((a, b) => a + b, 0);
    const kandidaten = [...stukken.map((s) => totaal - s), ...stukken.map((s) => totaal + s), totaal + 10, totaal - 10, totaal + 100]
      .filter((x) => x > 0).map(euro);
    keuzeVraag({
      vraag: 'Hoeveel geld is dit?',
      beeld: `<div class="geld-rij">${stukken.map((s) => geldHtml(s)).join('')}</div>`,
      stapel: true,
      opties: husselen([euro(totaal), ...afleidersUit(euro(totaal), kandidaten)]),
      juist: euro(totaal),
      uitleg: () => `Begin bij de grootste: ${stukken.map(muntNaam).join(' + ')} = <b>${euro(totaal)}</b>.`,
    });
    return;
  }

  if (id === 3) {
    const v = nieuweVraag(() => {
      const prijs = rnd(0, 18) * 100 + kies([5, 10, 20, 25, 30, 40, 45, 50, 60, 65, 75, 80, 90, 95]);
      return { prijs, betaald: [500, 1000, 2000].find((b) => b > prijs), spul: kies(SPULLEN) };
    }, (v) => v.prijs);
    const { prijs, betaald, spul } = v;
    const terug = betaald - prijs;
    const kandidaten = [terug + 10, terug - 10, terug + 100, terug - 100, terug + 50, terug - 50, terug + 5, terug - 5]
      .filter((x) => x > 0).map(euro);
    const heel = Math.ceil(prijs / 100) * 100;
    keuzeVraag({
      vraag: `${spul[0]} Je koopt ${spul[1]} van <b>${euro(prijs)}</b>. Je betaalt met ${geldHtml(betaald)}<br>Hoeveel krijg je terug?`,
      opties: husselen([euro(terug), ...afleidersUit(euro(terug), kandidaten)]),
      juist: euro(terug),
      uitleg: () => {
        const stap1 = heel - prijs;
        const stap2 = betaald - heel;
        const regels = [];
        if (stap1) regels.push(`Van ${euro(prijs)} naar ${euro(heel)} is ${muntNaam(stap1)}.`);
        if (stap2) regels.push(`Van ${euro(heel)} naar ${euro(betaald)} is ${muntNaam(stap2)}.`);
        return `Tel aan, net als in de winkel: ${regels.join(' ')} Samen <b>${euro(terug)}</b>.`;
      },
    });
    return;
  }

  // 4: Boodschappen
  const v = nieuweVraag(() => {
    const spullen = husselen(SPULLEN).slice(0, rnd(2, 3))
      .map((s) => ({ s, prijs: rnd(0, 6) * 100 + centenRond() || 50 }));
    return { spullen, overhouden: ronde.nr % 2 === 0 };
  }, (v) => v.spullen.map((x) => x.prijs).join());
  const { spullen, overhouden } = v;
  const totaal = spullen.reduce((a, x) => a + x.prijs, 0);
  const budget = [500, 1000, 2000, 5000].find((b) => b > totaal);
  const antwoord = overhouden ? budget - totaal : totaal;
  const kandidaten = [antwoord + 10, antwoord - 10, antwoord + 100, antwoord - 100, antwoord + 50, antwoord - 50]
    .filter((x) => x > 0).map(euro);
  const lijst = spullen.map((x) => `<span class="prijskaart">${x.s[0]} ${euro(x.prijs)}</span>`).join('');
  const euros = spullen.map((x) => Math.floor(x.prijs / 100));
  const centen = spullen.map((x) => x.prijs % 100);
  const somCent = centen.reduce((a, b) => a + b, 0);
  keuzeVraag({
    vraag: overhouden
      ? `Je hebt <b>${euro(budget)}</b> en koopt dit. Hoeveel hou je over?`
      : 'Je koopt dit. Hoeveel kost het samen?',
    beeld: `<div class="prijzen">${lijst}</div>`,
    stapel: true,
    opties: husselen([euro(antwoord), ...afleidersUit(euro(antwoord), kandidaten)]),
    juist: euro(antwoord),
    uitleg: () => {
      let zin = `Eerst de euro's: ${euros.join(' + ')} = ${euros.reduce((a, b) => a + b, 0)}. Dan de centen: ${centen.join(' + ')} = ${somCent} cent`;
      zin += somCent >= 100 ? ` = ${euro(somCent)}.` : '.';
      zin += ` Samen ${euro(totaal)}.`;
      if (overhouden) zin += ` Je houdt over: ${euro(budget)} − ${euro(totaal)} = <b>${euro(antwoord)}</b>.`;
      return zin;
    },
  });
}

// Betaal precies: tik munten en briefjes in het bakje
function betaalVraag() {
  const doel = nieuweVraag(() => rnd(1, 25) * 100 + centenRond(), (d) => d);
  let bakje = [];
  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">Betaal precies <b>${euro(doel)}</b></p>
      <div class="bakje" id="bakje"><span class="klein">Tik op het geld hieronder om het hier neer te leggen.</span></div>
      <div class="portemonnee">${MUNTEN.slice(0, 9).map((m) => geldHtml(m, `data-m="${m}" role="button"`)).join('')}</div>
      <div class="knoppen">
        <button class="knop" id="check">Betalen ✓</button>
        <button class="knop tweede klein" id="leeg">Leeg maken</button>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  let vast = false;
  let pogingen = 0;
  function tekenBakje() {
    $('#bakje').innerHTML = bakje.length
      ? bakje.map((m, i) => geldHtml(m, `data-i="${i}" role="button"`)).join('')
      : '<span class="klein">Tik op het geld hieronder om het hier neer te leggen.</span>';
    $$('#bakje [data-i]').forEach((el) => {
      el.onclick = () => { if (vast) return; bakje.splice(Number(el.dataset.i), 1); geluid.tik(); tekenBakje(); };
    });
  }
  $$('.portemonnee [data-m]').forEach((el) => {
    el.onclick = () => {
      if (vast || bakje.length >= 20) return;
      bakje.push(Number(el.dataset.m));
      bakje.sort((a, b) => b - a);
      geluid.tik();
      tekenBakje();
    };
  });
  $('#leeg').onclick = () => { if (!vast) { bakje = []; tekenBakje(); } };
  const controleer = () => {
    if (vast || !bakje.length) return;
    const som = bakje.reduce((a, b) => a + b, 0);
    const goed = som === doel;
    pogingen++;
    if (!goed && pogingen === 1) {
      geluid.fout();
      $('#melding').innerHTML = `<span class="hint-tekst">Nog niet helemaal! Probeer het nog een keer.</span>
        <p class="uitleg-zin">💡 Je hebt nu ${euro(som)} neergelegd. Dat is ${euro(Math.abs(som - doel))} te ${som > doel ? 'veel' : 'weinig'}.</p>`;
      $('#check').textContent = 'Nog een keer ✓';
      return;
    }
    vast = true;
    registreer(goed);
    $('#leeg').remove();
    if (goed) {
      geluid.goed();
      $('#bakje').classList.add('goed');
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1200);
      return;
    }
    geluid.fout();
    $('#melding').innerHTML = `<span class="fout-tekst">Je legde ${euro(som)} neer. Zo kan het wel:</span>
      <div class="geld-rij klein-geld">${slimBetalen(doel).map((m) => geldHtml(m)).join('')}</div>`;
    toonVerder($('#check'));
  };
  $('#check').onclick = controleer;
  window.onkeydown = (e) => { if (e.key === 'Enter') controleer(); };
}

// Uitleg: de portemonnee. Tik op geld en zie hoeveel het samen is.
function toonGeldUitleg() {
  let tafel = [];
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 De portemonnee</h1>
    </header>
    <main class="uitleg">
      <p class="tijd-groot midden-tekst" id="totaal"></p>
      <div class="bakje" id="tafel"></div>
      <div class="portemonnee">${MUNTEN.map((m) => geldHtml(m, `data-m="${m}" role="button"`)).join('')}</div>
      <div class="knoppen"><button class="knop tweede klein" id="leeg">Leeg maken</button></div>
      <p class="uitleg-zin midden-tekst" id="zin"></p>
      <p class="klein midden-tekst">💡 100 cent is 1 euro. Bij € 3,45 staan de euro's vóór de komma en de centen erachter: 3 euro en 45 cent.</p>
    </main>
  `);
  function teken() {
    const som = tafel.reduce((a, b) => a + b, 0);
    $('#totaal').textContent = euro(som);
    $('#tafel').innerHTML = tafel.length
      ? tafel.map((m, i) => geldHtml(m, `data-i="${i}" role="button"`)).join('')
      : '<span class="klein">Tik op het geld hieronder.</span>';
    $$('#tafel [data-i]').forEach((el) => { el.onclick = () => { tafel.splice(Number(el.dataset.i), 1); teken(); }; });
    const e = Math.floor(som / 100);
    const c = som % 100;
    $('#zin').innerHTML = som
      ? `Dat is <b>${e}</b> euro en <b>${c}</b> cent.${tafel.length > slimBetalen(som).length ? ` Met minder geld kan het ook: ${slimBetalen(som).map(muntNaam).join(' + ')}.` : ''}`
      : '';
  }
  $$('.portemonnee [data-m]').forEach((el) => {
    el.onclick = () => {
      if (tafel.length >= 24) return;
      tafel.push(Number(el.dataset.m));
      tafel.sort((a, b) => b - a);
      geluid.tik();
      teken();
    };
  });
  $('#leeg').onclick = () => { tafel = []; teken(); };
  $('#terug').onclick = () => toonModule('geld');
  teken();
}


/* ---------- Aanmelden ---------- */

MODULES.sommen = { naam: '➕ Sommen', reeksen: SOM_REEKSEN, vraag: toonSomVraag, terug: toonRekenMenu };
MODULES.delen = {
  naam: '➗ Deelsommen', reeksen: DEEL_REEKSEN, vraag: toonDeelVraag,
  uitleg: toonVerdeelUitleg, uitlegNaam: 'eerlijk verdelen', terug: toonRekenMenu,
};
MODULES.lijn = {
  naam: '📏 Getallenlijn', reeksen: LIJN_REEKSEN, vraag: toonLijnVraag,
  uitleg: toonLijnUitleg, uitlegNaam: 'de getallenlijn', terug: toonRekenMenu,
};
MODULES.geld = {
  naam: '💶 Geld', reeksen: GELD_REEKSEN, vraag: toonGeldVraag,
  uitleg: toonGeldUitleg, uitlegNaam: 'de portemonnee', terug: toonRekenMenu,
};
