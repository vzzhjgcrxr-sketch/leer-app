'use strict';

/* =========================================================
   Leer-app — rekenen en klokkijken
   Alles staat in dit ene bestand, per onderdeel ingedeeld:
     1. Hulpjes
     2. Opslag (alleen op dit apparaat)
     3. Geluidjes
     4. Startscherm en menu
     5. Oefenronde (gedeeld door rekenen en klok)
     6. Rekenen
     7. Klokkijken
     8. Ouderschermen
     9. Opstarten
   ========================================================= */


/* ---------- 1. Hulpjes ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
const husselen = (lijst) => {
  const l = [...lijst];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
// Maakt tekst veilig om in HTML te tonen (bijv. namen die ouders intypen)
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const app = $('#app');

// Timers die bij een nieuw scherm vanzelf stoppen
let timers = [];
const straks = (fn, ms) => timers.push(setTimeout(fn, ms));
const herhaal = (fn, ms) => timers.push(setInterval(fn, ms));

// Tekent een nieuw scherm
function scherm(html) {
  timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
  timers = [];
  window.onkeydown = null;
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

const COMPLIMENTEN = ['Goed zo!', 'Super!', 'Knap hoor!', 'Top!', 'Helemaal goed!', 'Yes!', 'Wauw!'];
const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐢', '🐧', '🐶', '🐱', '🐵', '🐳'];
const KLEUREN = ['#ff8a3d', '#4f8dff', '#2fb36d', '#a66bff', '#ff5d8f', '#f2b01e'];


/* ---------- 2. Opslag ----------
   Alles wordt bewaard in de "lokale opslag" van de browser op dit apparaat.
   Er gaat niets naar internet. */

const OPSLAG_SLEUTEL = 'leer-app-v1';

function nieuwProfiel(naam, avatar, kleur) {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    naam,
    avatar,
    kleur,
    sterren: 0,
    rekenen: { soorten: ['+', '-'], tot: 20, tafels: [1, 2, 3, 4, 5, 10] },
    klok: { niveau: 2 },
  };
}

// Vult ontbrekende onderdelen aan (handig bij back-ups en latere versies)
function normaliseer(d) {
  if (!d || !Array.isArray(d.profielen)) return null;
  return {
    versie: 1,
    geluid: d.geluid !== false,
    profielen: d.profielen.map((p) => {
      const basis = nieuwProfiel('Kind', AVATARS[0], KLEUREN[0]);
      return {
        ...basis,
        ...p,
        rekenen: { ...basis.rekenen, ...(p.rekenen || {}) },
        klok: { ...basis.klok, ...(p.klok || {}) },
      };
    }),
  };
}

function laad() {
  try {
    const d = normaliseer(JSON.parse(localStorage.getItem(OPSLAG_SLEUTEL)));
    if (d) return d;
  } catch (e) { /* kapotte opslag: begin opnieuw */ }
  return { versie: 1, geluid: true, profielen: [] };
}

function bewaar() {
  localStorage.setItem(OPSLAG_SLEUTEL, JSON.stringify(data));
}

let data = laad();
let huidig = null;   // het kind dat nu speelt
let ronde = null;    // de oefenronde die nu bezig is

// Vraag de iPad om de opslag niet zomaar op te ruimen
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}


/* ---------- 3. Geluidjes ----------
   Gemaakt met de geluidschip van de browser, dus geen geluidsbestanden nodig. */

let audio = null;

function speel(tonen, duur = 0.12, vorm = 'triangle', volume = 0.2) {
  if (!data.geluid) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const start = audio.currentTime;
    tonen.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      const t = start + i * duur;
      osc.type = vorm;
      osc.frequency.value = freq;
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(volume, t + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      osc.connect(vol).connect(audio.destination);
      osc.start(t);
      osc.stop(t + duur + 0.05);
    });
  } catch (e) { /* geen geluid mogelijk: geen probleem */ }
}

const geluid = {
  goed:  () => speel([660, 880], 0.12),
  fout:  () => speel([247, 208], 0.2, 'sine', 0.12),
  klaar: () => speel([523, 659, 784, 1047], 0.14),
  tik:   () => speel([1200], 0.03, 'sine', 0.04),
};


/* ---------- 4. Startscherm en menu ---------- */

function toonStart() {
  if (data.profielen.length === 0) return toonWelkom();

  scherm(`
    <header class="kop">
      <h1>Leer-app</h1>
      <button class="rond-knop" id="ouder" aria-label="Instellingen voor ouders">⚙️</button>
    </header>
    <p class="vraag-tekst">Wie ben jij?</p>
    <div class="profielen">
      ${data.profielen.map((p) => `
        <button class="profiel" data-id="${p.id}" style="--kleur:${p.kleur}">
          <span class="avatar">${p.avatar}</span>
          <span class="naam">${esc(p.naam)}</span>
          <span class="sterren">⭐ ${p.sterren}</span>
        </button>`).join('')}
    </div>
  `);

  $('#ouder').onclick = toonOuderSlot;
  $$('.profiel').forEach((knop) => {
    knop.onclick = () => {
      huidig = data.profielen.find((p) => p.id === knop.dataset.id);
      toonMenu();
    };
  });
}

function toonWelkom() {
  scherm(`
    <main class="midden welkom">
      <div class="groot-emoji">👋</div>
      <h1>Welkom bij de Leer-app!</h1>
      <p>Hier oefen je met rekenen en klokkijken.</p>
      <p class="klein">Voor ouders: stel eerst de kinderen in.</p>
      <button class="knop" id="instellen">Instellen</button>
    </main>
  `);
  $('#instellen').onclick = toonOuderSlot;
}

function toonMenu() {
  const p = huidig;
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>${p.avatar} Hoi ${esc(p.naam)}!</h1>
      <span class="ster-teller">⭐ ${p.sterren}</span>
    </header>
    <div class="onderwerpen">
      <button class="onderwerp" id="rekenen" style="--kleur:#4f8dff">
        <span class="groot">🧮</span>Rekenen
      </button>
      <button class="onderwerp" id="klok" style="--kleur:#ff8a3d">
        <span class="groot">🕒</span>Klokkijken
      </button>
    </div>
  `);
  $('#terug').onclick = toonStart;
  $('#rekenen').onclick = () => startRonde('rekenen');
  $('#klok').onclick = toonKlokMenu;
}

function toonKlokMenu() {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>🕒 Klokkijken</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    <div class="onderwerpen">
      <button class="onderwerp" id="uitleg" style="--kleur:#2fb36d">
        <span class="groot">📖</span>Uitleg
      </button>
      <button class="onderwerp" id="oefenen" style="--kleur:#ff8a3d">
        <span class="groot">✏️</span>Oefenen
      </button>
    </div>
  `);
  $('#terug').onclick = toonMenu;
  $('#uitleg').onclick = toonKlokUitleg;
  $('#oefenen').onclick = () => startRonde('klok');
}

// Waar je naartoe gaat bij "stoppen" of "terug" na een ronde
const terugNaRonde = () => (ronde && ronde.soort === 'klok' ? toonKlokMenu() : toonMenu());


/* ---------- 5. Oefenronde ----------
   Een ronde heeft 10 vragen. Elke goede vraag levert een ster op. */

function startRonde(soort) {
  ronde = { soort, nr: 0, goed: 0, totaal: 10, uitslagen: [], vorige: null };
  volgendeVraag();
}

function volgendeVraag() {
  if (ronde.nr >= ronde.totaal) return toonResultaat();
  ronde.nr++;
  if (ronde.soort === 'rekenen') toonSom();
  else toonKlokVraag();
}

function rondeKop() {
  const stippen = Array.from({ length: ronde.totaal }, (_, i) => {
    const klasse = ronde.uitslagen[i] || (i === ronde.nr - 1 ? 'nu' : '');
    return `<span class="stip ${klasse}"></span>`;
  }).join('');
  return `
    <header class="kop">
      <button class="rond-knop" id="stop" aria-label="Stoppen">✕</button>
      <div class="voortgang">${stippen}</div>
      <span class="ster-teller">${huidig.avatar} ⭐ ${huidig.sterren + ronde.goed}</span>
    </header>`;
}

function koppelStop() {
  $('#stop').onclick = terugNaRonde;
}

function registreer(goed) {
  ronde.uitslagen[ronde.nr - 1] = goed ? 'goed' : 'fout';
  if (goed) ronde.goed++;
  const stip = $$('.stip')[ronde.nr - 1];
  if (stip) stip.className = 'stip ' + (goed ? 'goed' : 'fout');
  const teller = $('.ster-teller');
  if (teller) teller.textContent = `${huidig.avatar} ⭐ ${huidig.sterren + ronde.goed}`;
}

// Toont een "Verder"-knop (na een fout antwoord, zodat het kind rustig kan kijken)
function toonVerder(vervang) {
  const knop = document.createElement('button');
  knop.className = 'knop verder';
  knop.textContent = 'Verder ➜';
  knop.onclick = volgendeVraag;
  if (vervang) vervang.replaceWith(knop);
  else $('.midden').append(knop);
  window.onkeydown = (e) => { if (e.key === 'Enter') volgendeVraag(); };
}

function toonResultaat() {
  huidig.sterren += ronde.goed;
  bewaar();
  geluid.klaar();

  const g = ronde.goed;
  const tekst = g === ronde.totaal ? 'Alles goed! Wauw!'
    : g >= 8 ? 'Heel goed gedaan!'
    : g >= 5 ? 'Goed bezig!'
    : 'Blijf oefenen, je wordt steeds beter!';
  const emoji = g === ronde.totaal ? '🏆' : g >= 5 ? '🎉' : '💪';

  scherm(`
    <main class="midden resultaat">
      <div class="groot-emoji">${emoji}</div>
      <h1>${tekst}</h1>
      <p>Je had <b>${g}</b> van de ${ronde.totaal} goed.</p>
      <p class="sterren-erbij">+${g} ⭐</p>
      <div class="knoppen">
        <button class="knop" id="opnieuw">Nog een keer</button>
        <button class="knop tweede" id="terug">Terug</button>
      </div>
    </main>
  `);
  $('#opnieuw').onclick = () => startRonde(ronde.soort);
  $('#terug').onclick = terugNaRonde;
}


/* ---------- 6. Rekenen ---------- */

function maakSom(inst) {
  const soorten = inst.soorten.length ? inst.soorten : ['+'];
  const tafels = inst.tafels.length ? inst.tafels : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const tot = inst.tot;
  const soort = kies(soorten);
  let a, b, antwoord, teken;

  if (soort === '+') {
    antwoord = rnd(2, tot);
    a = rnd(1, antwoord - 1);
    b = antwoord - a;
    teken = '+';
  } else if (soort === '-') {
    a = rnd(2, tot);
    b = rnd(1, a - 1);
    antwoord = a - b;
    teken = '−';
  } else if (soort === 'x') {
    b = kies(tafels);
    a = rnd(1, 10);
    antwoord = a * b;
    teken = '×';
  } else { // delen
    b = kies(tafels);
    antwoord = rnd(1, 10);
    a = antwoord * b;
    teken = ':';
  }
  return { tekst: `${a} ${teken} ${b}`, antwoord };
}

function toetsenbordHtml() {
  const cijfers = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map((c) => `<button class="toets" data-cijfer="${c}">${c}</button>`).join('');
  return `
    <div class="toetsen">
      ${cijfers}
      <button class="toets wis" data-actie="wis" aria-label="Wissen">⌫</button>
      <button class="toets" data-cijfer="0">0</button>
      <button class="toets ok" data-actie="ok" aria-label="Klaar">✓</button>
    </div>`;
}

// Koppelt de schermtoetsen én het gewone toetsenbord (handig op de Mac)
function koppelToetsenbord({ cijfer, wis, ok }) {
  $$('.toets').forEach((knop) => {
    knop.onclick = () => {
      if (knop.dataset.cijfer) cijfer(knop.dataset.cijfer);
      else if (knop.dataset.actie === 'wis') wis();
      else ok();
    };
  });
  window.onkeydown = (e) => {
    if (/^[0-9]$/.test(e.key)) cijfer(e.key);
    else if (e.key === 'Backspace') wis();
    else if (e.key === 'Enter') ok();
  };
}

// Een invoervak met de cijfertoetsen; geeft het ingetypte getal door aan "klaar"
function cijferInvoer(vak, maxLengte, klaar) {
  let invoer = '';
  let vast = false;
  const toon = () => { vak.innerHTML = invoer || '&nbsp;'; };
  koppelToetsenbord({
    cijfer(c) {
      if (vast || invoer.length >= maxLengte) return;
      invoer = invoer === '0' ? c : invoer + c;
      geluid.tik();
      toon();
    },
    wis() {
      if (vast) return;
      invoer = invoer.slice(0, -1);
      toon();
    },
    ok() {
      if (vast || invoer === '') return;
      const resultaat = klaar(Number(invoer));
      if (resultaat === 'opnieuw') { invoer = ''; toon(); } else vast = true;
    },
  });
}

function toonSom() {
  let som;
  do { som = maakSom(huidig.rekenen); } while (som.tekst === ronde.vorige);
  ronde.vorige = som.tekst;

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <div class="som"><span>${som.tekst} =</span><span class="antwoord" id="antw">&nbsp;</span></div>
      <div class="melding" id="melding"></div>
      ${toetsenbordHtml()}
    </main>
  `);
  koppelStop();

  const vak = $('#antw');
  const melding = $('#melding');
  cijferInvoer(vak, 3, (getal) => {
    if (getal === som.antwoord) {
      registreer(true);
      geluid.goed();
      vak.classList.add('goed');
      melding.innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 900);
    } else {
      registreer(false);
      geluid.fout();
      vak.classList.add('fout', 'schud');
      melding.innerHTML = `<span class="fout-tekst">Bijna! Het antwoord is <b>${som.antwoord}</b>.</span>`;
      toonVerder($('.toetsen'));
    }
  });
}


/* ---------- 7. Klokkijken ---------- */

const KLOK_NIVEAUS = [
  { naam: 'Hele uren',     stap: 60 },
  { naam: 'Halve uren',    stap: 30 },
  { naam: 'Kwartieren',    stap: 15 },
  { naam: 'Per 5 minuten', stap: 5 },
  { naam: 'Per minuut',    stap: 1 },
];

const UUR_WOORD = ['twaalf', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf'];
const GETAL_WOORD = ['', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien'];

// u = uur (0 t/m 11, waarbij 0 "twaalf" is), m = minuten (0 t/m 59)
function tijdInWoorden(u, m) {
  const dit = UUR_WOORD[u % 12];
  const volgend = UUR_WOORD[(u + 1) % 12];
  if (m === 0)  return `${dit} uur`;
  if (m === 15) return `kwart over ${dit}`;
  if (m === 30) return `half ${volgend}`;
  if (m === 45) return `kwart voor ${volgend}`;
  if (m < 15)   return `${GETAL_WOORD[m]} over ${dit}`;
  if (m < 30)   return `${GETAL_WOORD[30 - m]} voor half ${volgend}`;
  if (m < 45)   return `${GETAL_WOORD[m - 30]} over half ${volgend}`;
  return `${GETAL_WOORD[60 - m]} voor ${volgend}`;
}

function digitaal(u, m) {
  return `${u % 12 === 0 ? 12 : u % 12}:${String(m).padStart(2, '0')}`;
}

function willekeurigeTijd(stap) {
  return { u: rnd(0, 11), m: rnd(0, 60 / stap - 1) * stap };
}

// Drie foute antwoorden die wel lijken op het goede (veelgemaakte vergissingen)
function afleiders(t, stap) {
  const s = Math.max(stap, 5);
  const verschuivingen = [[1, 0], [-1, 0], [0, s], [0, -s], [0, 30], [1, 30], [2, 0], [-2, 0], [0, 15], [0, -15], [3, 0], [6, 0]];
  const gezien = new Set([tijdInWoorden(t.u, t.m)]);
  const uit = [];
  for (const [du, dm] of husselen(verschuivingen)) {
    const totaal = (((t.u + du) * 60 + t.m + dm) % 720 + 720) % 720;
    const u = Math.floor(totaal / 60);
    const m = totaal % 60;
    if (m % stap !== 0) continue;          // blijf binnen het niveau
    const woorden = tijdInWoorden(u, m);
    if (gezien.has(woorden)) continue;
    gezien.add(woorden);
    uit.push(woorden);
    if (uit.length === 3) break;
  }
  return uit;
}

// Een taartpunt van hoek a1 tot a2 (in graden, 0 = de 12, met de klok mee)
function taartPunt(a1, a2, r = 99) {
  if (a2 - a1 <= 0) return '';
  const punt = (a) => {
    const rad = (a * Math.PI) / 180;
    return `${(Math.sin(rad) * r).toFixed(2)} ${(-Math.cos(rad) * r).toFixed(2)}`;
  };
  return `M0 0 L${punt(a1)} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${punt(a2)} Z`;
}

// Met uitleg = true krijgt de klok vier gekleurde vlakken (over / voor half / over half / voor)
function klokSvg(uitleg = false) {
  const vlakken = uitleg ? `
      <path class="kw-over" d="${taartPunt(0, 90)}"/>
      <path class="kw-voorhalf" d="${taartPunt(90, 180)}"/>
      <path class="kw-overhalf" d="${taartPunt(180, 270)}"/>
      <path class="kw-voor" d="${taartPunt(270, 360)}"/>
      <path class="telboog"/>` : '';
  let streepjes = '';
  for (let i = 0; i < 60; i++) {
    const lang = i % 5 === 0;
    const hoek = (i * 6 * Math.PI) / 180;
    const r1 = lang ? 84 : 90;
    const r2 = 95;
    streepjes += `<line class="${lang ? 'streep-uur' : 'streep-min'}"
      x1="${(Math.sin(hoek) * r1).toFixed(2)}" y1="${(-Math.cos(hoek) * r1).toFixed(2)}"
      x2="${(Math.sin(hoek) * r2).toFixed(2)}" y2="${(-Math.cos(hoek) * r2).toFixed(2)}"/>`;
  }
  let cijfers = '';
  for (let i = 1; i <= 12; i++) {
    const hoek = (i * 30 * Math.PI) / 180;
    cijfers += `<text class="cijfer" x="${(Math.sin(hoek) * 70).toFixed(2)}" y="${(-Math.cos(hoek) * 70).toFixed(2)}">${i}</text>`;
  }
  return `
    <svg class="klok" viewBox="-110 -110 220 220" role="img" aria-label="Klok">
      <circle class="rand" r="105"/>
      <circle class="plaat" r="99"/>
      ${vlakken}
      ${streepjes}${cijfers}
      <line class="wijzer uurwijzer" x1="0" y1="8" x2="0" y2="-48"/>
      <line class="wijzer minuutwijzer" x1="0" y1="10" x2="0" y2="-80"/>
      <circle class="as" r="7"/>
    </svg>`;
}

// Kiest de kortste weg naar de nieuwe stand, zodat een wijzer bij het animeren
// niet de verkeerde kant op een heel rondje draait
function kortsteWeg(oud, nieuw) {
  if (oud === undefined) return nieuw;
  return oud + ((((nieuw - oud) % 360) + 540) % 360) - 180;
}

function zetWijzers(svg, u, m) {
  svg._minuut = kortsteWeg(svg._minuut, m * 6);
  svg._uur = kortsteWeg(svg._uur, (u % 12) * 30 + m * 0.5);
  $('.minuutwijzer', svg).style.transform = `rotate(${svg._minuut}deg)`;
  $('.uurwijzer', svg).style.transform = `rotate(${svg._uur}deg)`;
}

// Kleurt het stuk van de klok dat je "telt": van de 12 of de 6 tot de lange wijzer
function zetTelboog(svg, m) {
  const boog = $('.telboog', svg);
  if (!boog) return;
  const a = m * 6;
  let van, tot, soort;
  if (m === 0)      { van = 0; tot = 0; soort = ''; }
  else if (m <= 15) { van = 0; tot = a; soort = 'over'; }
  else if (m < 30)  { van = a; tot = 180; soort = 'voorhalf'; }
  else if (m === 30){ van = 0; tot = 180; soort = 'half'; }
  else if (m < 45)  { van = 180; tot = a; soort = 'overhalf'; }
  else              { van = a; tot = 360; soort = 'voor'; }
  boog.setAttribute('d', taartPunt(van, tot));
  boog.setAttribute('class', `telboog ${soort}`);
}

// Een korte uitleg in kindertaal waarom de tijd zo heet
function uitlegZin(u, m) {
  const uurCijfer = u % 12 || 12;
  const volgendCijfer = (u + 1) % 12 || 12;
  const naam = `<b>${tijdInWoorden(u, m)}</b>`;
  const min = (n) => `${n} ${n === 1 ? 'minuut' : 'minuten'}`;
  if (m === 0)  return `De lange wijzer staat precies op de 12. De korte wijzer wijst naar de ${uurCijfer}. Het is ${naam}.`;
  if (m < 15)   return `De lange wijzer is ${min(m)} voorbij de 12. Dus ${naam}.`;
  if (m === 15) return `De lange wijzer staat op de 3. Dat is een kwart van de klok, voorbij de 12. Dus ${naam}.`;
  if (m < 30)   return `De lange wijzer moet nog ${min(30 - m)} tot de 6. Bij de 6 is het half. Dus ${naam}.`;
  if (m === 30) return `De lange wijzer staat op de 6: het uur is half voorbij. We gaan al naar ${volgendCijfer} uur, daarom heet het ${naam}. De korte wijzer staat tussen de ${uurCijfer} en de ${volgendCijfer}.`;
  if (m < 45)   return `De lange wijzer is ${min(m - 30)} voorbij de 6, en de 6 is half. Dus ${naam}.`;
  if (m === 45) return `De lange wijzer staat op de 9. Nog een kwart van de klok tot de 12. Dus ${naam}.`;
  return `De lange wijzer moet nog ${min(60 - m)} tot de 12. Dus ${naam}.`;
}

// Het uitlegscherm: tik op een tijd en de klok laat zien hoe die eruitziet
const UITLEG_GROEPEN = [
  { naam: 'Hele uur',  klasse: 'heel',     minuten: [0] },
  { naam: 'Over',      klasse: 'over',     minuten: [5, 10, 15] },
  { naam: 'Voor half', klasse: 'voorhalf', minuten: [20, 25] },
  { naam: 'Half',      klasse: 'half',     minuten: [30] },
  { naam: 'Over half', klasse: 'overhalf', minuten: [35, 40] },
  { naam: 'Voor',      klasse: 'voor',     minuten: [45, 50, 55] },
];
const KORTE_NAAM = {
  0: '… uur', 5: 'vijf over', 10: 'tien over', 15: 'kwart over',
  20: 'tien voor half', 25: 'vijf voor half', 30: 'half',
  35: 'vijf over half', 40: 'tien over half',
  45: 'kwart voor', 50: 'tien voor', 55: 'vijf voor',
};

function toonKlokUitleg() {
  const st = { u: 3, m: 0 };
  let speelt = false;
  let speelTimer = null;

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Zo werkt de klok</h1>
    </header>
    <main class="uitleg">
      <div class="klok-opdracht">
        ${klokSvg(true)}
        <div class="uitleg-paneel">
          <p class="tijd-groot" id="tijd-woorden"></p>
          <p class="tijd-digitaal" id="tijd-digitaal"></p>
          <p class="uitleg-zin" id="uitleg-zin"></p>
          <div class="uur-kiezer">
            <button class="rond-knop" id="uur-min" aria-label="Uur terug">◀</button>
            <span>Uur: <b id="uur-label"></b></span>
            <button class="rond-knop" id="uur-plus" aria-label="Uur verder">▶</button>
          </div>
          <div><button class="knop" id="afspelen">▶ Laat alles zien</button></div>
        </div>
      </div>
      <div class="minuut-groepen">
        ${UITLEG_GROEPEN.map((g) => `
          <div class="groep ${g.klasse}">
            <span class="groep-naam">${g.naam}</span>
            <div class="groep-knoppen">
              ${g.minuten.map((m) => `<button class="min-knop" data-m="${m}">${KORTE_NAAM[m]}</button>`).join('')}
            </div>
          </div>`).join('')}
      </div>
    </main>
  `);

  const svg = $('.klok');
  svg.classList.add('animeer');

  function teken() {
    zetWijzers(svg, st.u, st.m);
    zetTelboog(svg, st.m);
    $('#tijd-woorden').textContent = tijdInWoorden(st.u, st.m);
    $('#tijd-digitaal').textContent = digitaal(st.u, st.m);
    $('#uitleg-zin').innerHTML = uitlegZin(st.u, st.m);
    $('#uur-label').textContent = st.u % 12 || 12;
    $$('.min-knop').forEach((k) => k.classList.toggle('aan', Number(k.dataset.m) === st.m));
  }

  function stopAfspelen() {
    speelt = false;
    clearInterval(speelTimer);
    $('#afspelen').textContent = '▶ Laat alles zien';
  }

  $$('.min-knop').forEach((k) => {
    k.onclick = () => { stopAfspelen(); st.m = Number(k.dataset.m); geluid.tik(); teken(); };
  });
  $('#uur-min').onclick = () => { stopAfspelen(); st.u = (st.u + 11) % 12; geluid.tik(); teken(); };
  $('#uur-plus').onclick = () => { stopAfspelen(); st.u = (st.u + 1) % 12; geluid.tik(); teken(); };

  // Loopt automatisch in stapjes van 5 minuten een heel uur rond
  $('#afspelen').onclick = () => {
    if (speelt) return stopAfspelen();
    speelt = true;
    $('#afspelen').textContent = '⏸ Stop';
    st.m = 0;
    teken();
    herhaal(() => {
      if (!speelt) return;
      if (st.m === 55) { st.m = 0; st.u = (st.u + 1) % 12; } else st.m += 5;
      teken();
      if (st.m === 0) stopAfspelen();
    }, 3000);
    speelTimer = timers[timers.length - 1];
  };

  $('#terug').onclick = toonKlokMenu;
  teken();
}

// Laat het kind de wijzers met de vinger verslepen.
// Dichtbij het midden pak je de korte (uur)wijzer, verder weg de lange (minuut)wijzer.
// Als de minuutwijzer langs de 12 gaat, schuift de uurwijzer netjes mee.
function maakSleepbaar(svg, staat, stap) {
  const snap = stap === 1 ? 1 : 5;
  let welke = null;

  function positie(e) {
    const r = svg.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    let hoek = (Math.atan2(x, -y) * 180) / Math.PI;
    if (hoek < 0) hoek += 360;
    return { hoek, afstand: (Math.hypot(x, y) / (r.width / 2)) * 110 };
  }

  function beweeg(hoek) {
    if (welke === 'minuut') {
      const m = (Math.round(hoek / 6 / snap) * snap) % 60;
      if (staat.m >= 45 && m < 15) staat.u = (staat.u + 1) % 12;
      else if (staat.m < 15 && m >= 45) staat.u = (staat.u + 11) % 12;
      staat.m = m;
    } else {
      const u = Math.round((hoek - staat.m * 0.5) / 30);
      staat.u = ((u % 12) + 12) % 12;
    }
    zetWijzers(svg, staat.u, staat.m);
  }

  svg.addEventListener('pointerdown', (e) => {
    if (staat.vast) return;
    const { hoek, afstand } = positie(e);
    welke = afstand < 58 ? 'uur' : 'minuut';
    svg.setPointerCapture(e.pointerId);
    beweeg(hoek);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!welke || staat.vast) return;
    beweeg(positie(e).hoek);
  });
  const los = () => { welke = null; };
  svg.addEventListener('pointerup', los);
  svg.addEventListener('pointercancel', los);
}

function toonKlokVraag() {
  const niveau = KLOK_NIVEAUS[huidig.klok.niveau - 1] || KLOK_NIVEAUS[1];
  const soort = ronde.nr % 2 === 1 ? 'lees' : 'zet';   // om en om
  let t;
  do {
    t = willekeurigeTijd(niveau.stap);
  } while (
    digitaal(t.u, t.m) === ronde.vorige ||
    (soort === 'zet' && t.u === 0 && t.m === 0)          // de klok begint al op 12 uur
  );
  ronde.vorige = digitaal(t.u, t.m);
  if (soort === 'lees') klokLezen(t, niveau);
  else klokZetten(t, niveau);
}

// Vraag 1: "Hoe laat is het?" — kies het goede antwoord
function klokLezen(t, niveau) {
  const juist = tijdInWoorden(t.u, t.m);
  const opties = husselen([juist, ...afleiders(t, niveau.stap)]);

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">Hoe laat is het?</p>
      <div class="klok-opdracht">
        ${klokSvg()}
        <div class="keuzes">
          ${opties.map((o) => `<button class="keuze">${o}</button>`).join('')}
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  zetWijzers($('.klok'), t.u, t.m);

  let klaar = false;
  $$('.keuze').forEach((knop) => {
    knop.onclick = () => {
      if (klaar) return;
      klaar = true;
      const goed = knop.textContent === juist;
      registreer(goed);
      if (goed) {
        knop.classList.add('goed');
        geluid.goed();
        $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} (${digitaal(t.u, t.m)})</span>`;
        straks(volgendeVraag, 1100);
      } else {
        knop.classList.add('fout', 'schud');
        $$('.keuze').find((k) => k.textContent === juist).classList.add('goed');
        geluid.fout();
        $('#melding').innerHTML = `<span class="fout-tekst">Het is <b>${juist}</b> (${digitaal(t.u, t.m)}).</span>
          <p class="uitleg-zin">${uitlegZin(t.u, t.m)}</p>`;
        toonVerder();
      }
    };
  });
}

// Een hint na de eerste foute poging bij het klok zetten.
// Eerst over de lange wijzer; staat die goed, dan over de korte wijzer.
function zetHint(t, staat) {
  const m = t.m;
  if (staat.m !== m) {
    const tellen = m % 5 === 0 ? ' Tip: van het ene cijfer naar het volgende is 5 minuten.' : '';
    if (m === 0)  return 'Kijk naar de lange wijzer. Bij een heel uur staat die precies bovenaan, op de 12.';
    if (m === 15) return 'Kijk naar de lange wijzer. Kwart over: een kwart van de klok voorbij de 12, aan de rechterkant.';
    if (m === 30) return 'Kijk naar de lange wijzer. Bij half staat die precies onderaan, op de 6.';
    if (m === 45) return 'Kijk naar de lange wijzer. Kwart voor: nog een kwart van de klok tot de 12, aan de linkerkant.';
    if (m < 15)   return `Kijk naar de lange wijzer. "Over" betekent: een stukje voorbij de 12.${tellen}`;
    if (m < 30)   return `Kijk naar de lange wijzer. "Voor half" betekent: nog een stukje tot de 6.${tellen}`;
    if (m < 45)   return `Kijk naar de lange wijzer. "Over half" betekent: een stukje voorbij de 6.${tellen}`;
    return `Kijk naar de lange wijzer. "Voor" betekent: nog een stukje tot de 12.${tellen}`;
  }
  const uurCijfer = t.u % 12 || 12;
  const volgend = (t.u + 1) % 12 || 12;
  if (m === 0)  return `De lange wijzer staat goed! Kijk nu naar de korte wijzer: bij een heel uur wijst die precies naar het uur.`;
  if (m <= 15)  return `De lange wijzer staat goed! Kijk nu naar de korte wijzer: die is net een stukje voorbij de ${uurCijfer}.`;
  return `De lange wijzer staat goed! Let op de korte wijzer: je gaat al naar ${volgend} uur, dus die staat nog vóór de ${volgend}.`;
}

// Vraag 2: "Zet de klok op ..." — sleep de wijzers
function klokZetten(t, niveau) {
  const juist = tijdInWoorden(t.u, t.m);
  const staat = { u: 0, m: 0, vast: false };

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">Zet de klok op: <b>${juist}</b></p>
      <div class="klok-opdracht">
        ${klokSvg()}
        <div class="uitleg-wijzers">
          <p><span class="bol uur"></span>Korte wijzer = uren</p>
          <p><span class="bol min"></span>Lange wijzer = minuten</p>
          <p class="klein">Sleep de wijzers met je vinger.</p>
          <button class="knop" id="check">Klaar ✓</button>
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();

  const svg = $('.klok');
  svg.classList.add('sleepbaar');
  zetWijzers(svg, staat.u, staat.m);
  maakSleepbaar(svg, staat, niveau.stap);

  let pogingen = 0;

  const controleer = () => {
    if (staat.vast) return;
    const goed = staat.u === t.u && staat.m === t.m;
    pogingen++;

    // Eerste keer fout: een hint en nog een kans. De wijzers blijven staan waar het kind ze liet.
    if (!goed && pogingen === 1) {
      geluid.fout();
      $('#melding').innerHTML = `<span class="hint-tekst">Nog niet helemaal! Probeer het nog een keer.</span>
        <p class="uitleg-zin">💡 ${zetHint(t, staat)}</p>`;
      svg.classList.add('schud');
      straks(() => svg.classList.remove('schud'), 500);
      $('#check').textContent = 'Nog een keer ✓';
      return;
    }

    staat.vast = true;
    svg.classList.remove('sleepbaar');
    registreer(goed);
    if (goed) {
      geluid.goed();
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} (${digitaal(t.u, t.m)})</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1100);
    } else {
      geluid.fout();
      $('#melding').innerHTML = `<span class="fout-tekst">Kijk, zo staat de klok op <b>${juist}</b> (${digitaal(t.u, t.m)}).</span>
        <p class="uitleg-zin">${uitlegZin(t.u, t.m)}</p>`;
      svg.classList.add('animeer');
      zetWijzers(svg, t.u, t.m);
      toonVerder($('#check'));
    }
  };
  $('#check').onclick = controleer;
  window.onkeydown = (e) => { if (e.key === 'Enter') controleer(); };
}


/* ---------- 8. Ouderschermen ---------- */

// Een som die jonge kinderen nog niet uit hun hoofd weten, als "slot"
function toonOuderSlot() {
  const a = rnd(12, 19);
  const b = rnd(3, 9);
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>Voor ouders</h1>
    </header>
    <main class="midden">
      <p class="opdracht">Hoeveel is <b>${a} × ${b}</b>?</p>
      <div class="som"><span class="antwoord" id="antw">&nbsp;</span></div>
      <div class="melding" id="melding"></div>
      ${toetsenbordHtml()}
    </main>
  `);
  $('#terug').onclick = toonStart;
  cijferInvoer($('#antw'), 3, (getal) => {
    if (getal === a * b) { toonOuderScherm(); return; }
    $('#melding').innerHTML = '<span class="fout-tekst">Dat klopt niet.</span>';
    return 'opnieuw';
  });
}

function toonOuderScherm() {
  const lijst = data.profielen.map((p) => `
    <div class="rij">
      <span class="avatar-klein" style="background:${p.kleur}">${p.avatar}</span>
      <span class="rij-naam">${esc(p.naam)}</span>
      <span>⭐ ${p.sterren}</span>
      <button class="knop tweede klein" data-bewerk="${p.id}">Aanpassen</button>
    </div>`).join('');

  scherm(`
    <header class="kop">
      <h1>Instellingen</h1>
      <button class="knop" id="klaar">Klaar</button>
    </header>

    <section class="paneel">
      <h2>Kinderen</h2>
      ${lijst || '<p class="klein">Nog geen kinderen toegevoegd.</p>'}
      ${data.profielen.length < 6 ? '<div><button class="knop" id="nieuw">+ Kind toevoegen</button></div>' : ''}
    </section>

    <section class="paneel">
      <h2>Geluid</h2>
      <label class="schakel">
        <input type="checkbox" id="geluid" ${data.geluid ? 'checked' : ''}>
        Geluidjes bij goed en fout
      </label>
    </section>

    <section class="paneel">
      <h2>Back-up</h2>
      <p class="klein">De voortgang staat alleen op dit apparaat. Maak af en toe een back-up
        en bewaar de tekst, bijvoorbeeld in Notities. Zo kun je alles terugzetten,
        ook op een nieuwe iPad.</p>
      <div class="knoppen" style="justify-content:flex-start">
        <button class="knop tweede" id="maak-backup">Back-up maken</button>
        <button class="knop tweede" id="herstel-backup">Back-up terugzetten</button>
      </div>
      <div id="backup-vak" class="paneel" style="padding:0;box-shadow:none"></div>
    </section>
  `);

  $('#klaar').onclick = toonStart;
  const nieuw = $('#nieuw');
  if (nieuw) nieuw.onclick = () => toonProfielBewerken(null);
  $$('[data-bewerk]').forEach((k) => { k.onclick = () => toonProfielBewerken(k.dataset.bewerk); });
  $('#geluid').onchange = (e) => { data.geluid = e.target.checked; bewaar(); geluid.goed(); };

  $('#maak-backup').onclick = () => {
    const tekst = JSON.stringify(data);
    $('#backup-vak').innerHTML = `
      <textarea id="backup-tekst" readonly>${esc(tekst)}</textarea>
      <div><button class="knop klein" id="kopieer">Kopiëren</button> <span class="klein" id="gekopieerd"></span></div>`;
    $('#kopieer').onclick = async () => {
      const veld = $('#backup-tekst');
      try {
        await navigator.clipboard.writeText(veld.value);
      } catch (e) {
        veld.select();
        document.execCommand('copy');
      }
      $('#gekopieerd').textContent = 'Gekopieerd! Plak het nu in bijvoorbeeld Notities.';
    };
  };

  $('#herstel-backup').onclick = () => {
    $('#backup-vak').innerHTML = `
      <textarea id="herstel-tekst" placeholder="Plak hier de back-uptekst"></textarea>
      <div><button class="knop klein" id="zet-terug">Terugzetten</button> <span class="klein fout-tekst" id="herstel-fout"></span></div>`;
    $('#zet-terug').onclick = () => {
      let nieuweData = null;
      try { nieuweData = normaliseer(JSON.parse($('#herstel-tekst').value)); } catch (e) { /* ongeldig */ }
      if (!nieuweData) {
        $('#herstel-fout').textContent = 'Dit is geen geldige back-up.';
        return;
      }
      if (!confirm('Dit vervangt alles wat nu op dit apparaat staat. Doorgaan?')) return;
      data = nieuweData;
      bewaar();
      toonOuderScherm();
    };
  };
}

function chipsHtml(groep, soort, opties, gekozen) {
  return `
    <div class="chips" data-groep="${groep}" data-soort="${soort}">
      ${opties.map((o) => `
        <button class="chip ${o.klasse || ''} ${gekozen.includes(o.waarde) ? 'aan' : ''}"
          data-waarde="${o.waarde}" ${o.stijl ? `style="${o.stijl}"` : ''}>${o.tekst}</button>`).join('')}
    </div>`;
}

function gekozenWaarden(groep) {
  return $$(`[data-groep="${groep}"] .chip.aan`).map((c) => c.dataset.waarde);
}

function toonProfielBewerken(id) {
  const bestaand = data.profielen.find((p) => p.id === id);
  const n = data.profielen.length;
  const p = bestaand
    ? JSON.parse(JSON.stringify(bestaand))
    : nieuwProfiel('', AVATARS[n % AVATARS.length], KLEUREN[n % KLEUREN.length]);

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>${bestaand ? 'Kind aanpassen' : 'Kind toevoegen'}</h1>
      <button class="knop" id="opslaan">Opslaan</button>
    </header>

    <section class="paneel">
      <label class="veld-label" for="naam">Naam</label>
      <input class="tekstveld" id="naam" maxlength="20" autocomplete="off" value="${esc(p.naam)}" placeholder="Voornaam of bijnaam">
      <span class="veld-label">Dier</span>
      ${chipsHtml('avatar', 'een', AVATARS.map((a) => ({ waarde: a, tekst: a, klasse: 'emoji' })), [p.avatar])}
      <span class="veld-label">Kleur</span>
      ${chipsHtml('kleur', 'een', KLEUREN.map((k) => ({ waarde: k, tekst: '', klasse: 'kleur', stijl: `--kleur:${k}` })), [p.kleur])}
    </section>

    <section class="paneel">
      <h2>🧮 Rekenen</h2>
      <span class="veld-label">Soorten sommen</span>
      ${chipsHtml('soorten', 'meer', [
        { waarde: '+', tekst: '+ plus' },
        { waarde: '-', tekst: '− min' },
        { waarde: 'x', tekst: '× keer' },
        { waarde: ':', tekst: ': delen' },
      ], p.rekenen.soorten)}
      <span class="veld-label">Plus en min tot</span>
      ${chipsHtml('tot', 'een', [10, 20, 50, 100].map((t) => ({ waarde: String(t), tekst: t })), [String(p.rekenen.tot)])}
      <span class="veld-label">Tafels (voor keer en delen)</span>
      ${chipsHtml('tafels', 'meer', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => ({ waarde: String(t), tekst: t })), p.rekenen.tafels.map(String))}
    </section>

    <section class="paneel">
      <h2>🕒 Klokkijken</h2>
      <span class="veld-label">Niveau</span>
      ${chipsHtml('niveau', 'een', KLOK_NIVEAUS.map((nv, i) => ({ waarde: String(i + 1), tekst: nv.naam })), [String(p.klok.niveau)])}
      <p class="klein">Elk niveau bevat ook de makkelijkere tijden. "Kwartieren" oefent bijvoorbeeld
        hele uren, halve uren én kwart over/voor.</p>
    </section>

    ${bestaand ? `
    <section class="paneel">
      <h2>Overig</h2>
      <div class="knoppen" style="justify-content:flex-start">
        <button class="knop tweede" id="sterren-nul">Sterren op 0 zetten</button>
        <button class="knop gevaar" id="verwijder">Kind verwijderen</button>
      </div>
    </section>` : ''}

    <p class="melding fout-tekst" id="melding"></p>
  `);

  // Chips aan- en uitzetten
  $$('.chips').forEach((groep) => {
    groep.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      if (groep.dataset.soort === 'een') {
        $$('.chip', groep).forEach((c) => c.classList.remove('aan'));
        chip.classList.add('aan');
      } else {
        chip.classList.toggle('aan');
      }
    });
  });

  $('#terug').onclick = toonOuderScherm;

  $('#opslaan').onclick = () => {
    const naam = $('#naam').value.trim();
    const soorten = gekozenWaarden('soorten');
    const tafels = gekozenWaarden('tafels').map(Number);
    const fout = !naam ? 'Vul een naam in.'
      : !soorten.length ? 'Kies minstens één soort som.'
      : (soorten.includes('x') || soorten.includes(':')) && !tafels.length ? 'Kies minstens één tafel.'
      : '';
    if (fout) { $('#melding').textContent = fout; window.scrollTo(0, document.body.scrollHeight); return; }

    p.naam = naam;
    p.avatar = gekozenWaarden('avatar')[0] || p.avatar;
    p.kleur = gekozenWaarden('kleur')[0] || p.kleur;
    p.rekenen = { soorten, tot: Number(gekozenWaarden('tot')[0]) || 20, tafels: tafels.sort((a, b) => a - b) };
    p.klok = { niveau: Number(gekozenWaarden('niveau')[0]) || 2 };

    if (bestaand) Object.assign(bestaand, p);
    else data.profielen.push(p);
    bewaar();
    toonOuderScherm();
  };

  if (bestaand) {
    $('#sterren-nul').onclick = () => {
      if (!confirm(`Alle sterren van ${bestaand.naam} op 0 zetten?`)) return;
      bestaand.sterren = 0;
      bewaar();
      toonOuderScherm();
    };
    $('#verwijder').onclick = () => {
      if (!confirm(`${bestaand.naam} en alle sterren verwijderen? Dit kan niet ongedaan worden.`)) return;
      data.profielen = data.profielen.filter((x) => x.id !== bestaand.id);
      bewaar();
      toonOuderScherm();
    };
  }
}


/* ---------- 9. Opstarten ---------- */

toonStart();

// De "service worker" zorgt dat de app ook zonder internet werkt
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
