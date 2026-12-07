'use strict';

/* =========================================================
   Breinbrekers (deel 2): denkspelletjes
     - Sudoku (4 × 4)
     - Robotje programmeren
     - Codekraker
   Deze duren per puzzel wat langer, dus een ronde is korter (zie "totaal").
   ========================================================= */


/* ---------- Sudoku 4 × 4 ---------- */

const SUDOKU_REEKSEN = [
  { id: 1, naam: 'Figuren, 4 lege vakjes', voorbeeld: 'rondje, vierkant, driehoek, ster', leeg: 4, figuren: true },
  { id: 2, naam: 'Figuren, 8 lege vakjes', voorbeeld: 'iets meer puzzelen', leeg: 8, figuren: true },
  { id: 3, naam: 'Cijfers, 8 lege vakjes', voorbeeld: '1, 2, 3 en 4', leeg: 8 },
  { id: 4, naam: 'Cijfers, 10 lege vakjes', voorbeeld: 'voor echte puzzelaars', leeg: 10 },
];
const SUDOKU_FIG = [
  { vorm: 'rondje', kleur: 'rood' }, { vorm: 'vierkant', kleur: 'blauw' },
  { vorm: 'driehoek', kleur: 'groen' }, { vorm: 'ster', kleur: 'geel' },
];
const blokVan = (i) => Math.floor(Math.floor(i / 4) / 2) * 2 + Math.floor((i % 4) / 2);
const buren = (i) => [...Array(16).keys()].filter((j) => j !== i
  && (Math.floor(j / 4) === Math.floor(i / 4) || j % 4 === i % 4 || blokVan(j) === blokVan(i)));

function maakSudokuOplossing() {
  let g = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
  const p = husselen([0, 1, 2, 3]);
  g = g.map((r) => r.map((x) => p[x]));
  if (kans(0.5)) g = [g[1], g[0], g[2], g[3]];
  if (kans(0.5)) g = [g[0], g[1], g[3], g[2]];
  if (kans(0.5)) g = [g[2], g[3], g[0], g[1]];
  const wissel = (a, b) => g.forEach((r) => { [r[a], r[b]] = [r[b], r[a]]; });
  if (kans(0.5)) wissel(0, 1);
  if (kans(0.5)) wissel(2, 3);
  if (kans(0.5)) { wissel(0, 2); wissel(1, 3); }
  if (kans(0.5)) g = g[0].map((_, c) => g.map((r) => r[c]));
  return g.flat();
}

// Hoeveel oplossingen heeft deze puzzel? (we willen er precies één)
function telOplossingen(vakken, max = 2) {
  const i = vakken.indexOf(null);
  if (i === -1) return 1;
  let n = 0;
  for (let x = 0; x < 4 && n < max; x++) {
    if (buren(i).some((j) => vakken[j] === x)) continue;
    vakken[i] = x;
    n += telOplossingen(vakken, max - n);
    vakken[i] = null;
  }
  return n;
}

function maakSudoku(leeg) {
  for (;;) {
    const opl = maakSudokuOplossing();
    const weg = husselen([...Array(16).keys()]).slice(0, leeg);
    const puzzel = opl.map((x, i) => (weg.includes(i) ? null : x));
    if (telOplossingen([...puzzel]) === 1) return { opl, puzzel };
  }
}

const sudokuTeken = (x, figuren) => (x === null ? '' : figuren ? figuurSvg(SUDOKU_FIG[x]) : `<span class="sudoku-cijfer">${x + 1}</span>`);

function sudokuHtml(vakken, vast, figuren) {
  return `<div class="sudoku ${figuren ? 'met-figuren' : ''}">${vakken.map((x, i) =>
    `<button class="sudoku-vak ${vast[i] ? 'vast' : 'open'} blok${blokVan(i)} ${i % 4 === 1 ? 'k1' : ''} ${Math.floor(i / 4) === 1 ? 'r1' : ''}" data-i="${i}">${sudokuTeken(x, figuren)}</button>`).join('')}</div>`;
}

function toonSudokuVraag() {
  const r = ronde.reeks;
  const { opl, puzzel } = maakSudoku(r.leeg);
  const vast = puzzel.map((x) => x !== null);
  const vakken = [...puzzel];
  let gekozen = vakken.indexOf(null);
  let pogingen = 0;
  let klaar = false;
  const wat = r.figuren ? 'figuurtje' : 'cijfer';

  scherm(`
    ${rondeKop()}
    <main class="midden boven">
      <p class="opdracht">Elk ${wat} komt in elke rij, elke kolom en elk blok precies één keer.</p>
      <div class="spel-opdracht">
        <div id="bord"></div>
        <div class="spel-zij">
          <div class="sudoku-keuzes">
            ${[0, 1, 2, 3].map((x) => `<button class="keuze sudoku-keuze" data-x="${x}">${sudokuTeken(x, r.figuren)}</button>`).join('')}
            <button class="keuze sudoku-keuze" data-x="wis">⌫</button>
          </div>
          <button class="knop" id="check">Klaar ✓</button>
          <div class="melding" id="melding"></div>
          <div id="verder-plek"></div>
        </div>
      </div>
    </main>
  `);
  koppelStop();
  function teken(fout = []) {
    $('#bord').innerHTML = sudokuHtml(vakken, vast, r.figuren);
    $$('.sudoku-vak').forEach((v) => {
      const i = Number(v.dataset.i);
      v.classList.toggle('gekozen', i === gekozen && !klaar);
      v.classList.toggle('fout', fout.includes(i));
      v.onclick = () => { if (!vast[i] && !klaar) { gekozen = i; geluid.tik(); teken(fout); } };
    });
  }
  $$('[data-x]').forEach((k) => {
    k.onclick = () => {
      if (klaar || gekozen < 0) return;
      vakken[gekozen] = k.dataset.x === 'wis' ? null : Number(k.dataset.x);
      geluid.tik();
      // Door naar het volgende lege vakje
      if (k.dataset.x !== 'wis') {
        const volgende = vakken.findIndex((x, i) => x === null && !vast[i] && i > gekozen);
        const eerste = vakken.findIndex((x, i) => x === null && !vast[i]);
        if (volgende >= 0) gekozen = volgende; else if (eerste >= 0) gekozen = eerste;
      }
      teken();
    };
  });
  $('#check').onclick = () => {
    if (klaar) return;
    if (vakken.includes(null)) {
      $('#melding').innerHTML = '<span class="hint-tekst">Er zijn nog lege vakjes.</span>';
      return;
    }
    const fout = vakken.map((x, i) => (x !== opl[i] ? i : -1)).filter((i) => i >= 0);
    pogingen++;
    if (fout.length && pogingen === 1) {
      geluid.fout();
      teken(fout);
      $('#melding').innerHTML = `<span class="hint-tekst">Bijna! De rode vakjes kloppen nog niet.</span>
        <p class="uitleg-zin">💡 Kijk bij een rood vakje welke ${wat}s al in de rij, de kolom en het blok staan.</p>`;
      $('#check').textContent = 'Nog een keer ✓';
      return;
    }
    klaar = true;
    const goed = !fout.length;
    registreer(goed);
    if (goed) {
      geluid.goed();
      teken();
      $('#bord .sudoku').classList.add('opgelost');
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} Opgelost!</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1500);
      return;
    }
    geluid.fout();
    opl.forEach((x, i) => { vakken[i] = x; });
    teken(fout);
    $('#melding').innerHTML = '<span class="fout-tekst">Kijk, zo was de oplossing. De rode vakjes waren anders.</span>';
    toonVerder($('#check'));
  };
  teken();
}

// Uitleg: tik op een leeg vakje en zie wat er nog kan
function toonSudokuUitleg() {
  const { puzzel } = maakSudoku(6);
  const vast = puzzel.map((x) => x !== null);
  const vakken = [...puzzel];
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Zo los je een sudoku op</h1>
    </header>
    <main class="uitleg">
      <div class="spel-opdracht">
        <div id="bord"></div>
        <div class="spel-zij">
          <p class="uitleg-zin">De regel: elk figuurtje komt in elke <b>rij</b>, elke <b>kolom</b> en elk <b>blok</b> (de 4 vakjes van één kleur) precies één keer.</p>
          <p class="uitleg-zin"><b>Tik op een leeg vakje.</b> Dan zie je welke figuurtjes er al omheen staan, en wat er dus nog kan.</p>
          <div id="zin" class="uitleg-zin"></div>
          <div class="knoppen" style="justify-content:flex-start"><button class="knop klein tweede" id="nieuw">Nieuwe sudoku</button></div>
        </div>
      </div>
    </main>
  `);
  function teken(sel = -1) {
    $('#bord').innerHTML = sudokuHtml(vakken, vast.map((v, i) => v || vakken[i] !== null), true);
    if (sel >= 0) buren(sel).forEach((j) => $(`.sudoku-vak[data-i="${j}"]`).classList.add('licht'));
    $$('.sudoku-vak').forEach((v) => {
      const i = Number(v.dataset.i);
      v.classList.toggle('gekozen', i === sel);
      v.onclick = () => { if (vakken[i] === null) toonVak(i); };
    });
  }
  function toonVak(i) {
    geluid.tik();
    teken(i);
    const al = [...new Set(buren(i).map((j) => vakken[j]).filter((x) => x !== null))];
    const kan = [0, 1, 2, 3].filter((x) => !al.includes(x));
    const f = (x) => mini(SUDOKU_FIG[x]);
    $('#zin').innerHTML = `Om dit vakje heen staan al: ${al.map(f).join('') || 'niets'}.<br>`
      + (kan.length === 1
        ? `Dus hier kan alleen ${f(kan[0])}! <button class="knop klein" id="vul">Vul in</button>`
        : `Hier kan nog: ${kan.map(f).join(' of ')}. Kijk eerst naar een ander vakje waar maar één ding past.`);
    const vul = $('#vul');
    if (vul) vul.onclick = () => { vakken[i] = kan[0]; geluid.goed(); teken(); $('#zin').innerHTML = vakken.includes(null) ? 'Goed zo! Tik op het volgende lege vakje.' : '🎉 Helemaal opgelost!'; };
  }
  $('#nieuw').onclick = toonSudokuUitleg;
  $('#terug').onclick = () => toonModule('sudoku');
  teken();
}


/* ---------- Robotje programmeren ---------- */

const ROBOT_REEKSEN = [
  { id: 1, naam: 'Pijltjes', voorbeeld: '→ → ↓ ↓ naar de schat', n: 4, muren: 0, min: 3 },
  { id: 2, naam: 'Om muren heen', voorbeeld: 'pas op voor de muren', n: 5, muren: 0.25, min: 5 },
  { id: 3, naam: 'Herhalen', voorbeeld: '3× → in één blokje', n: 6, muren: 0.1, min: 6, herhaal: true },
  { id: 4, naam: 'Draaien en vooruit', voorbeeld: 'vooruit, linksom, rechtsom', n: 5, muren: 0.2, min: 4, draai: true },
];
const RICHTING = { boven: [0, -1], rechts: [1, 0], onder: [0, 1], links: [-1, 0] };
const RICHTINGEN = ['boven', 'rechts', 'onder', 'links'];
const PIJL = { boven: '↑', rechts: '→', onder: '↓', links: '←', vooruit: '⬆️ vooruit', linksom: '↺ linksom', rechtsom: '↻ rechtsom' };

// Een veld met muren, waar zeker een weg is van de robot naar de schat
function maakVeld(r) {
  for (;;) {
    const n = r.n;
    const muren = new Set();
    for (let i = 0; i < n * n; i++) if (kans(r.muren)) muren.add(i);
    const vrij = [...Array(n * n).keys()].filter((i) => !muren.has(i));
    const start = kies(vrij);
    // Kortste weg zoeken (breedte eerst)
    const vorige = { [start]: null };
    const rij = [start];
    while (rij.length) {
      const i = rij.shift();
      for (const rich of RICHTINGEN) {
        const [dx, dy] = RICHTING[rich];
        const x = (i % n) + dx;
        const y = Math.floor(i / n) + dy;
        const j = y * n + x;
        if (x < 0 || y < 0 || x >= n || y >= n || muren.has(j) || j in vorige) continue;
        vorige[j] = [i, rich];
        rij.push(j);
      }
    }
    const doelen = Object.keys(vorige).map(Number).filter((j) => {
      let d = 0; for (let k = j; vorige[k]; k = vorige[k][0]) d++;
      return d >= r.min;
    });
    if (!doelen.length) continue;
    const doel = kies(doelen);
    const pad = [];
    for (let k = doel; vorige[k]; k = vorige[k][0]) pad.unshift(vorige[k][1]);
    const kijk = r.draai ? kies(RICHTINGEN) : null;
    // De echt kortste oplossing in opdrachten (bij herhalen: in blokjes, bij draaien: inclusief het draaien)
    let oplossing = pad.map((p) => ({ cmd: p, n: 1 }));
    if (r.herhaal) oplossing = minsteBlokken(n, muren, start, doel);
    if (r.draai) oplossing = minsteOpdrachten(n, muren, start, doel, kijk);
    if (r.herhaal && (oplossing.length < 3 || oplossing.length > 4)) continue;   // 3 of 4 blokjes
    if (!r.herhaal && oplossing.length > 11) continue;          // niet te lange programma's
    // Precies zoveel stappen (of blokjes) als de kortste oplossing: geen omwegen
    return { n, muren, start, doel, kijk, oplossing, max: oplossing.length };
  }
}

// Breedte-eerst zoeken: de oplossing met de minste opdrachten
function zoekKortste(beginToestand, isDoel, buren) {
  const sleutel = (t) => JSON.stringify(t);
  const vorige = new Map([[sleutel(beginToestand), null]]);
  const rij = [beginToestand];
  while (rij.length) {
    const t = rij.shift();
    if (isDoel(t)) {
      const uit = [];
      for (let k = sleutel(t); vorige.get(k); k = vorige.get(k).van) uit.unshift(vorige.get(k).opdracht);
      return uit;
    }
    for (const [opdracht, volgende] of buren(t)) {
      const k = sleutel(volgende);
      if (vorige.has(k)) continue;
      vorige.set(k, { van: sleutel(t), opdracht });
      rij.push(volgende);
    }
  }
  return null;
}

const vrijVak = (n, muren, pos, rich, stappen = 1) => {
  let x = pos % n;
  let y = Math.floor(pos / n);
  for (let i = 0; i < stappen; i++) {
    x += RICHTING[rich][0];
    y += RICHTING[rich][1];
    if (x < 0 || y < 0 || x >= n || y >= n || muren.has(y * n + x)) return -1;
  }
  return y * n + x;
};

// Herhalen: elk blokje is "k keer dezelfde kant op". Zo min mogelijk blokjes.
function minsteBlokken(n, muren, start, doel) {
  return zoekKortste({ pos: start }, (t) => t.pos === doel, (t) => RICHTINGEN.flatMap((rich) =>
    [1, 2, 3, 4, 5].map((k) => [{ cmd: rich, n: k }, { pos: vrijVak(n, muren, t.pos, rich, k) }])
      .filter(([, v]) => v.pos >= 0)));
}

// Draaien: vooruit, linksom en rechtsom tellen elk als één opdracht
function minsteOpdrachten(n, muren, start, doel, kijk) {
  return zoekKortste({ pos: start, kijk }, (t) => t.pos === doel, (t) => {
    const k = RICHTINGEN.indexOf(t.kijk);
    const uit = [
      [{ cmd: 'linksom', n: 1 }, { pos: t.pos, kijk: RICHTINGEN[(k + 3) % 4] }],
      [{ cmd: 'rechtsom', n: 1 }, { pos: t.pos, kijk: RICHTINGEN[(k + 1) % 4] }],
    ];
    const vooruit = vrijVak(n, muren, t.pos, t.kijk);
    if (vooruit >= 0) uit.unshift([{ cmd: 'vooruit', n: 1 }, { pos: vooruit, kijk: t.kijk }]);
    return uit;
  });
}

function robotSpel({ veld, opties, uitleg = false }) {
  const { n, muren, doel } = veld;
  let programma = [];
  let bezig = false;
  let pogingen = 0;
  let klaar = false;
  const knoppen = opties.draai ? ['vooruit', 'linksom', 'rechtsom'] : ['boven', 'links', 'rechts', 'onder'];

  const kop = uitleg
    ? `<header class="kop"><button class="rond-knop" id="terug" aria-label="Terug">←</button><h1>📖 Zo programmeer je de robot</h1></header>`
    : rondeKop();
  scherm(`
    ${kop}
    <main class="midden boven">
      <p class="opdracht">${uitleg ? 'Probeer maar! Maak een programma en druk op Start.' : 'Breng de robot 🤖 naar de schat 💎'}</p>
      <div class="spel-opdracht">
        <div class="robot-bord" id="bord" style="--n:${n}"></div>
        <div class="spel-zij">
          <p class="klein">${uitleg ? `Programma (hooguit ${veld.max} stappen):`
            : opties.herhaal
              ? `Het kan in <b>${veld.max}</b> blokjes. Een blokje mag een pijl een paar keer herhalen.`
              : `Het kan in <b>${veld.max}</b> stappen. Zoek de kortste weg!`}</p>
          <div class="programma" id="prog"></div>
          ${opties.herhaal ? '<p class="klein">💡 Druk vaker op dezelfde pijl: dan wordt het één blokje, zoals <b>3× →</b>. Zo bespaar je blokjes!</p>' : ''}
          <div class="robot-knoppen ${opties.draai ? 'drie' : ''}">
            ${knoppen.map((k) => `<button class="keuze robot-knop" data-cmd="${k}">${PIJL[k]}</button>`).join('')}
          </div>
          <div class="knoppen" style="justify-content:flex-start">
            <button class="knop" id="start">▶ Start</button>
            <button class="knop tweede klein" id="weg">⌫</button>
            <button class="knop tweede klein" id="leeg">Wissen</button>
          </div>
          <div class="melding" id="melding"></div>
          <div id="verder-plek"></div>
          ${uitleg ? `<p class="uitleg-zin">Een <b>programma</b> is een lijstje opdrachten. De robot doet ze precies na, één voor één, van links naar rechts.
            Een computer denkt niet zelf na: hij doet alleen wat jij zegt!</p>` : ''}
        </div>
      </div>
    </main>
  `);
  if (uitleg) $('#terug').onclick = () => toonModule('robot');
  else koppelStop();

  function tekenBord(pos, kijk, spoor = []) {
    $('#bord').innerHTML = Array.from({ length: n * n }, (_, i) => {
      const inhoud = i === pos
        ? `<span class="robot">🤖${kijk ? `<span class="kijk">${PIJL[kijk]}</span>` : ''}</span>`
        : muren.has(i) ? '🧱' : i === doel ? '💎' : '';
      return `<div class="robot-vak ${muren.has(i) ? 'muur' : ''} ${spoor.includes(i) ? 'spoor' : ''}">${inhoud}</div>`;
    }).join('');
  }
  const lengte = () => (opties.herhaal ? programma.length : programma.reduce((a, b) => a + b.n, 0));
  function tekenProgramma(lijst = programma) {
    $('#prog').innerHTML = lijst.length
      ? lijst.map((b, i) => `<button class="blokje" data-b="${i}">${b.n > 1 ? `<b>${b.n}×</b> ` : ''}${PIJL[b.cmd]}</button>`).join('')
      : '<span class="klein">nog leeg</span>';
  }
  $$('[data-cmd]').forEach((k) => {
    k.onclick = () => {
      if (bezig || klaar) return;
      const laatste = programma[programma.length - 1];
      // Bij herhalen: dezelfde pijl nog eens = het vorige blokje één keer vaker (tot 5×)
      if (opties.herhaal && laatste && laatste.cmd === k.dataset.cmd && laatste.n < 5) {
        laatste.n++;
      } else {
        if (lengte() >= veld.max) { $('#melding').innerHTML = `<span class="hint-tekst">Je programma is vol.${uitleg ? '' : ' Er is een kortere weg!'}</span>`; return; }
        programma.push({ cmd: k.dataset.cmd, n: 1 });
      }
      $('#melding').innerHTML = '';
      geluid.tik();
      tekenProgramma();
    };
  });
  $('#weg').onclick = () => {
    if (bezig || klaar) return;
    const laatste = programma[programma.length - 1];
    if (laatste && laatste.n > 1) laatste.n--; else programma.pop();      // één stap terug
    tekenProgramma();
  };
  $('#leeg').onclick = () => { if (!bezig && !klaar) { programma = []; tekenProgramma(); tekenBord(veld.start, veld.kijk); } };

  // Laat de robot het programma uitvoeren. Klaar = staat op de schat.
  function voerUit(lijst, na) {
    bezig = true;
    const stappen = lijst.flatMap((b) => Array.from({ length: b.n }, () => b.cmd));
    let pos = veld.start;
    let kijk = veld.kijk;
    const spoor = [pos];
    let s = 0;
    tekenBord(pos, kijk, spoor);
    const stap = () => {
      if (pos === doel) { bezig = false; return na('gehaald'); }
      if (s >= stappen.length) { bezig = false; return na('niet-daar'); }
      const cmd = stappen[s++];
      if (cmd === 'linksom' || cmd === 'rechtsom') {
        kijk = RICHTINGEN[(RICHTINGEN.indexOf(kijk) + (cmd === 'rechtsom' ? 1 : 3)) % 4];
      } else {
        const [dx, dy] = RICHTING[cmd === 'vooruit' ? kijk : cmd];
        const x = (pos % n) + dx;
        const y = Math.floor(pos / n) + dy;
        if (x < 0 || y < 0 || x >= n || y >= n) { bezig = false; return na('rand'); }
        if (muren.has(y * n + x)) { bezig = false; return na('muur'); }
        pos = y * n + x;
        spoor.push(pos);
      }
      geluid.tik();
      tekenBord(pos, kijk, spoor);
      straks(stap, 420);
    };
    straks(stap, 300);
  }

  $('#start').onclick = () => {
    if (bezig || klaar || !programma.length) return;
    voerUit(programma, (uitkomst) => {
      if (uitkomst === 'gehaald') {
        geluid.goed();
        $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} De robot is bij de schat!</span>`;
        if (uitleg) return;
        klaar = true;
        registreer(true);
        straks(volgendeVraag, 1400);
        return;
      }
      const reden = { muur: 'Bots! De robot liep tegen een muur.', rand: 'Oei, de robot liep van het veld af.', 'niet-daar': 'Het programma is op, maar de robot is nog niet bij de schat.' }[uitkomst];
      geluid.fout();
      pogingen++;
      if (uitleg || pogingen === 1) {
        $('#melding').innerHTML = `<span class="hint-tekst">${reden}</span><p class="uitleg-zin">💡 Pas je programma aan en druk weer op Start.</p>`;
        return;
      }
      klaar = true;
      registreer(false);
      $('#melding').innerHTML = `<span class="fout-tekst">${reden}</span><p class="uitleg-zin">Kijk, zo kan het:</p>`;
      tekenProgramma(veld.oplossing);
      straks(() => voerUit(veld.oplossing, () => toonVerder($('#verder-plek'))), 600);
    });
  };
  tekenBord(veld.start, veld.kijk);
  tekenProgramma();
}

function toonRobotVraag() {
  const r = ronde.reeks;
  robotSpel({ veld: maakVeld(r), opties: r });
}

function toonRobotUitleg() {
  const veld = maakVeld({ n: 5, muren: 0.15, min: 4 });
  veld.max = 14;
  robotSpel({ veld, opties: {}, uitleg: true });
}


/* ---------- Codekraker ---------- */

const CODE_REEKSEN = [
  { id: 1, naam: '3 vakjes, 4 kleuren', voorbeeld: 'met hulp per vakje', lengte: 3, kleuren: 4, perVak: true, max: 8 },
  { id: 2, naam: '4 vakjes, 5 kleuren', voorbeeld: 'met hulp per vakje', lengte: 4, kleuren: 5, perVak: true, max: 8 },
  { id: 3, naam: '4 vakjes, 6 kleuren', voorbeeld: 'alleen ✅ en 🔄 tellen', lengte: 4, kleuren: 6, perVak: false, max: 10, dubbel: true },
];

// Hoe goed is een gok? Per vakje: 'goed' (goede plek), 'bijna' (zit erin, andere plek) of 'mis'
function beoordeel(gok, code) {
  const uit = gok.map((k, i) => (k === code[i] ? 'goed' : null));
  const over = {};
  code.forEach((k, i) => { if (uit[i] !== 'goed') over[k] = (over[k] || 0) + 1; });
  gok.forEach((k, i) => {
    if (uit[i]) return;
    if (over[k]) { uit[i] = 'bijna'; over[k]--; } else uit[i] = 'mis';
  });
  return uit;
}

const pinHtml = (k, uitslag = '') => {
  const pin = `<span class="pin ${k ? '' : 'leeg'}" style="${k ? `background:${KLEUR[k]}` : ''}"></span>`;
  return uitslag ? `<span class="pin-vak ${uitslag}">${pin}</span>` : pin;
};

function toonCodeVraag() {
  const r = ronde.reeks;
  const kleuren = KLEUREN_LIJST.slice(0, r.kleuren);
  const code = r.dubbel
    ? Array.from({ length: r.lengte }, () => kies(kleuren))
    : husselen(kleuren).slice(0, r.lengte);
  const gokken = [];
  let gok = Array(r.lengte).fill(null);
  let plek = 0;
  let klaar = false;

  scherm(`
    ${rondeKop()}
    <main class="midden boven">
      <p class="opdracht">Kraak de geheime code! 🔐 <span class="klein">(${r.max} pogingen)</span></p>
      <div class="spel-opdracht">
        <div class="code-bord" id="bord"></div>
        <div class="spel-zij">
          <div class="code-kleuren">${kleuren.map((k) => `<button class="kleur-knop" data-k="${k}" style="background:${KLEUR[k]}" aria-label="${k}"></button>`).join('')}</div>
          <div class="knoppen" style="justify-content:flex-start">
            <button class="knop" id="probeer">Probeer ✓</button>
            <button class="knop tweede klein" id="weg">⌫</button>
          </div>
          <p class="klein">${r.perVak
            ? '🟩 goede kleur, goede plek · 🟨 kleur zit erin, maar ergens anders · ⬜ kleur zit er niet in'
            : '✅ = goede kleur op de goede plek · 🔄 = goede kleur, verkeerde plek'}</p>
          <div class="melding" id="melding"></div>
          <div id="verder-plek"></div>
        </div>
      </div>
    </main>
  `);
  koppelStop();
  function teken(toonCode = false) {
    const rijen = gokken.map(({ g, uitslag }) => {
      const pinnen = g.map((k, i) => pinHtml(k, r.perVak ? uitslag[i] : '')).join('');
      const telling = r.perVak ? ''
        : `<span class="code-telling">✅ ${uitslag.filter((u) => u === 'goed').length} &nbsp; 🔄 ${uitslag.filter((u) => u === 'bijna').length}</span>`;
      return `<div class="code-rij">${pinnen}${telling}</div>`;
    });
    if (!klaar) {
      rijen.push(`<div class="code-rij nu">${gok.map((k, i) => `<button class="pin-knop ${i === plek ? 'gekozen' : ''}" data-p="${i}">${pinHtml(k)}</button>`).join('')}</div>`);
    }
    if (toonCode) rijen.push(`<div class="code-rij geheim">🔐 ${code.map((k) => pinHtml(k)).join('')}</div>`);
    $('#bord').innerHTML = rijen.join('');
    $$('[data-p]').forEach((el) => { el.onclick = () => { plek = Number(el.dataset.p); teken(); }; });
  }
  $$('[data-k]').forEach((el) => {
    el.onclick = () => {
      if (klaar) return;
      gok[plek] = el.dataset.k;
      const leeg = gok.findIndex((k, i) => k === null && i > plek);
      plek = leeg >= 0 ? leeg : Math.min(plek + 1, r.lengte - 1);
      geluid.tik();
      teken();
    };
  });
  $('#weg').onclick = () => {
    if (klaar) return;
    if (gok[plek] === null && plek > 0) plek--;
    gok[plek] = null;
    teken();
  };
  $('#probeer').onclick = () => {
    if (klaar) return;
    if (gok.includes(null)) { $('#melding').innerHTML = '<span class="hint-tekst">Vul eerst alle vakjes.</span>'; return; }
    const uitslag = beoordeel(gok, code);
    gokken.push({ g: gok, uitslag });
    gok = Array(r.lengte).fill(null);
    plek = 0;
    const gekraakt = uitslag.every((u) => u === 'goed');
    if (gekraakt || gokken.length >= r.max) {
      klaar = true;
      registreer(gekraakt);
      teken(!gekraakt);
      if (gekraakt) {
        geluid.goed();
        $('#melding').innerHTML = `<span class="goed-tekst">🔓 Gekraakt in ${gokken.length} ${gokken.length === 1 ? 'poging' : 'pogingen'}!</span>`;
        $('#probeer').remove();
        straks(volgendeVraag, 1600);
      } else {
        geluid.fout();
        $('#melding').innerHTML = '<span class="fout-tekst">De pogingen zijn op. Dit was de geheime code.</span>';
        toonVerder($('#verder-plek'));
      }
      return;
    }
    geluid.tik();
    $('#melding').innerHTML = `<span class="klein">Nog ${r.max - gokken.length} ${r.max - gokken.length === 1 ? 'poging' : 'pogingen'}.</span>`;
    teken();
  };
  teken();
}

function toonCodeUitleg() {
  const voorbeeldCode = ['rood', 'blauw', 'groen'];
  const voorbeeldGok = ['blauw', 'geel', 'groen'];
  const uitslag = beoordeel(voorbeeldGok, voorbeeldCode);
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Zo kraak je een code</h1>
    </header>
    <main class="uitleg">
      <section class="paneel">
        <p class="uitleg-zin">De computer verzint een geheime code van gekleurde balletjes. Jij raadt, en na elke poging krijg je hints.</p>
        <p class="uitleg-zin">Stel dat de geheime code dit is: <span class="code-rij inline">${voorbeeldCode.map((k) => pinHtml(k)).join('')}</span></p>
        <p class="uitleg-zin">En jij probeert: <span class="code-rij inline">${voorbeeldGok.map((k, i) => pinHtml(k, uitslag[i])).join('')}</span></p>
        <ul class="uitleg-lijst">
          <li>🟩 <b>Groen</b> is goed én op de goede plek. Laat die lekker staan!</li>
          <li>🟨 <b>Blauw</b> zit wel in de code, maar op een andere plek. Schuif hem op.</li>
          <li>⬜ <b>Geel</b> zit er helemaal niet in. Die kun je vergeten.</li>
        </ul>
      </section>
      <section class="paneel">
        <h2>Slimme tips</h2>
        <ul class="uitleg-lijst">
          <li>Begin met allemaal verschillende kleuren. Dan leer je het meest.</li>
          <li>Houd de goede kleuren op hun plek en probeer de rest.</li>
          <li>Bij de moeilijkste reeks zie je niet welk balletje goed is, alleen hoeveel: ✅ = goede plek, 🔄 = goede kleur op een andere plek. Dan moet je echt puzzelen!</li>
        </ul>
      </section>
    </main>
  `);
  $('#terug').onclick = () => toonModule('code');
}


/* ---------- Aanmelden ---------- */

MODULES.sudoku = {
  naam: '🔲 Sudoku', reeksen: SUDOKU_REEKSEN, vraag: toonSudokuVraag, totaal: 5,
  uitleg: toonSudokuUitleg, uitlegNaam: 'zo los je een sudoku op', terug: toonBreinbrekersMenu,
};
MODULES.robot = {
  naam: '🤖 Robotje programmeren', reeksen: ROBOT_REEKSEN, vraag: toonRobotVraag, totaal: 5,
  uitleg: toonRobotUitleg, uitlegNaam: 'probeer de robot', terug: toonBreinbrekersMenu,
};
MODULES.code = {
  naam: '🔐 Codekraker', reeksen: CODE_REEKSEN, vraag: toonCodeVraag, totaal: 4,
  uitleg: toonCodeUitleg, uitlegNaam: 'zo kraak je een code', terug: toonBreinbrekersMenu,
};
