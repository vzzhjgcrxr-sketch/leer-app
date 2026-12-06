'use strict';

/* =========================================================
   Leer-app — rekenen, klokkijken en aardrijkskunde
   Dit bestand bevat de basis en klokkijken:
     1. Hulpjes
     2. Opslag (alleen op dit apparaat)
     3. Geluidjes
     4. Startscherm, vakken en modules
     5. Oefenronde (gedeeld door alle modules)
     6. Toetsen en tafels
     7. Klokkijken
     8. Ouderschermen
     9. Opstarten
   De andere modules staan in eigen bestanden:
     rekenen.js (sommen, deelsommen, getallenlijn, geld),
     procenten.js (breuken & procenten), topo.js + topo-data.js (topografie),
     logica.js en spellen.js (breinbrekers).

   Opbouw voor het kind:  vak  →  module  →  modulescherm (uitleg + oefenreeksen)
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
    tafelDiploma: {},
    scores: {},          // beste score per oefenreeks, bijv. { 'digitaal-3': 8, 'geld-2': 10 }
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
      // Oudere versies bewaarden de klokscores apart en hadden rekeninstellingen
      const { klokScores, rekenen, klok, ...rest } = p;
      return {
        ...basis,
        ...rest,
        scores: { ...(klokScores || {}), ...(p.scores || {}) },
        tafelDiploma: { ...(p.tafelDiploma || {}) },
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
      <p>Hier oefen je met rekenen, klokkijken, topografie en breinbrekers.</p>
      <p class="klein">Voor ouders: stel eerst de kinderen in.</p>
      <button class="knop" id="instellen">Instellen</button>
    </main>
  `);
  $('#instellen').onclick = toonOuderSlot;
}

// Een scherm met grote tegels (voor vakken en modules)
function tegelScherm(titel, terug, tegels) {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>${titel}</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    <div class="onderwerpen ${tegels.length > 3 ? 'veel' : ''}">
      ${tegels.map((t, i) => `
        <button class="onderwerp" data-i="${i}" style="--kleur:${t.kleur}">
          <span class="groot">${t.icoon}</span>${t.naam}
        </button>`).join('')}
    </div>
  `);
  $('#terug').onclick = terug;
  $$('.onderwerp').forEach((k) => { k.onclick = tegels[Number(k.dataset.i)].open; });
}

function toonMenu() {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>${huidig.avatar} Hoi ${esc(huidig.naam)}!</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    <div class="onderwerpen">
      <button class="onderwerp" id="rekenen" style="--kleur:#4f8dff"><span class="groot">🧮</span>Rekenen</button>
      <button class="onderwerp" id="klok" style="--kleur:#ff8a3d"><span class="groot">🕒</span>Klokkijken</button>
      <button class="onderwerp" id="aardrijkskunde" style="--kleur:#2fb36d"><span class="groot">🌍</span>Aardrijkskunde</button>
      <button class="onderwerp" id="breinbrekers" style="--kleur:#a66bff"><span class="groot">🧠</span>Breinbrekers</button>
    </div>
  `);
  $('#terug').onclick = toonStart;
  $('#rekenen').onclick = toonRekenMenu;
  $('#klok').onclick = toonKlokMenu;
  $('#aardrijkskunde').onclick = toonAardrijkskundeMenu;
  $('#breinbrekers').onclick = toonBreinbrekersMenu;
}

function toonRekenMenu() {
  tegelScherm('🧮 Rekenen', toonMenu, [
    { icoon: '➕', naam: 'Sommen', kleur: '#4f8dff', open: () => toonModule('sommen') },
    { icoon: '✖️', naam: 'Tafels', kleur: '#a66bff', open: toonTafels },
    { icoon: '➗', naam: 'Deelsommen', kleur: '#ff5d8f', open: () => toonModule('delen') },
    { icoon: '📏', naam: 'Getallenlijn', kleur: '#2fb36d', open: () => toonModule('lijn') },
    { icoon: '💶', naam: 'Geld', kleur: '#f2b01e', open: () => toonModule('geld') },
    { icoon: '🍕', naam: 'Breuken & procenten', kleur: '#ff8a3d', open: () => toonModule('procent') },
  ]);
}

function toonKlokMenu() {
  tegelScherm('🕒 Klokkijken', toonMenu, [
    { icoon: '🕒', naam: 'Klok lezen', kleur: '#ff8a3d', open: toonKlokLezen },
    { icoon: '⏱️', naam: 'Tijdrekenen', kleur: '#a66bff', open: () => toonModule('tijd') },
  ]);
}

function toonAardrijkskundeMenu() {
  tegelScherm('🌍 Aardrijkskunde', toonMenu, [
    { icoon: '🗺️', naam: 'Topografie', kleur: '#2fb36d', open: () => toonModule('topo') },
  ]);
}

function toonBreinbrekersMenu() {
  tegelScherm('🧠 Breinbrekers', toonMenu, [
    { icoon: '🔷', naam: 'Patronen', kleur: '#4f8dff', open: () => toonModule('patroon') },
    { icoon: '🔢', naam: 'Getallenreeksen', kleur: '#2fb36d', open: () => toonModule('getalreeks') },
    { icoon: '🟦', naam: 'Puzzelvakken', kleur: '#a66bff', open: () => toonModule('matrix') },
    { icoon: '🙃', naam: 'Wat hoort er niet bij?', kleur: '#ff5d8f', open: () => toonModule('vreemd') },
    { icoon: '🔗', naam: 'Dit is tot dat als…', kleur: '#ff8a3d', open: () => toonModule('analogie') },
    { icoon: '🤔', naam: 'Redeneren', kleur: '#f2b01e', open: () => toonModule('redeneren') },
    { icoon: '🔲', naam: 'Sudoku', kleur: '#4f8dff', open: () => toonModule('sudoku') },
    { icoon: '🤖', naam: 'Robotje programmeren', kleur: '#2fb36d', open: () => toonModule('robot') },
    { icoon: '🔐', naam: 'Codekraker', kleur: '#a66bff', open: () => toonModule('code') },
  ]);
}

// Klok lezen: eerst de uitleg, dan kiezen tussen wijzerklok, digitaal of allebei door elkaar
function toonKlokLezen() {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>🕒 Klok lezen</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    ${uitlegKaartHtml('Zo werkt de klok')}
    <div class="onderwerpen drie">
      <button class="onderwerp" data-soort="analoog" style="--kleur:#ff8a3d">
        <span class="groot">🕒</span>Wijzerklok
      </button>
      <button class="onderwerp" data-soort="digitaal" style="--kleur:#4f8dff">
        <span class="groot digi-icoon">12:30</span>Digitaal
      </button>
      <button class="onderwerp" data-soort="mix" style="--kleur:#a66bff">
        <span class="groot">🔀</span>Mix
      </button>
    </div>
  `);
  $('#terug').onclick = toonKlokMenu;
  $('#uitleg-kaart').onclick = toonKlokUitleg;
  $$('[data-soort]').forEach((k) => {
    k.onclick = () => toonModule(k.dataset.soort);
  });
}

/* Alle modules met oefenreeksen. Elke module meldt zich hier aan met:
   naam, reeksen, vraag() (toont één vraag), terug() en eventueel uitleg() en uitlegNaam. */
const MODULES = {};

const reeksSleutel = (soort, reeks) => `${soort}-${reeks.id}`;
const besteScore = (sleutel) => huidig.scores[sleutel];

function uitlegKaartHtml(naam) {
  return `
    <button class="uitleg-kaart" id="uitleg-kaart">
      <span class="uitleg-icoon">📖</span>
      <span class="reeks-tekst">
        <span class="reeks-naam">Uitleg: ${naam}</span>
        <span class="reeks-voorbeeld">Eerst rustig ontdekken hoe het werkt</span>
      </span>
      <span class="pijl">➜</span>
    </button>`;
}

// Het modulescherm: bovenaan de uitleg (als die er is), daaronder de oefenreeksen.
// De eerste reeks die nog niet goed genoeg ging, krijgt het label "Volgende".
function toonModule(sleutel) {
  const mod = MODULES[sleutel];
  const reeksen = mod.reeksen;
  const score = (r) => (r.score ? r.score() : besteScore(reeksSleutel(sleutel, r)));
  const volgende = reeksen.find((r) => (r.gehaald ? !r.gehaald() : (score(r) || 0) < 8));

  const kaarten = reeksen.map((r) => {
    const beste = score(r);
    const voorbeeld = r.voorbeeld || (sleutel === 'analoog' ? r.woord : r.digi);
    const status = r.statusTekst ? r.statusTekst()
      : beste === 10 ? '🏅 10/10'
      : beste !== undefined ? `Beste: ${beste}/10`
      : '';
    return `
      <button class="reeks ${r === volgende ? 'volgende' : ''} ${r.met24 ? 'is24' : ''}" data-id="${r.id}">
        <span class="reeks-nr">${r.id}</span>
        <span class="reeks-tekst">
          <span class="reeks-naam">${r.naam}</span>
          <span class="reeks-voorbeeld ${r.voorbeeld || sleutel === 'analoog' ? '' : 'mono'}">${voorbeeld}</span>
        </span>
        <span class="reeks-status">${r === volgende ? '<span class="label-volgende">Volgende!</span>' : ''}${status}</span>
      </button>`;
  }).join('');

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>${mod.naam}</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    ${mod.uitleg ? uitlegKaartHtml(mod.uitlegNaam || 'Zo werkt het') : ''}
    <p class="klein midden-tekst">Kies een reeks. Begin bovenaan en werk naar beneden. Haal je 8 of meer goed, dan ben je klaar voor de volgende!</p>
    <div class="reeksen">${kaarten}</div>
  `);
  $('#terug').onclick = mod.terug;
  if (mod.uitleg) $('#uitleg-kaart').onclick = mod.uitleg;
  $$('.reeks').forEach((k) => {
    const r = reeksen.find((x) => x.id === Number(k.dataset.id));
    k.onclick = () => (r.open ? r.open() : startReeks(sleutel, r));
  });
}

function startReeks(sleutel, reeks, extra = {}) {
  // Sommige modules (zoals sudoku) hebben kortere rondes
  const totaal = MODULES[sleutel].totaal || 10;
  startRonde('module', { module: sleutel, klokSoort: sleutel, reeks, totaal, ...extra });
}

// Waar je naartoe gaat bij "stoppen" of "terug" na een ronde
function terugNaRonde() {
  if (!ronde) return toonMenu();
  if (ronde.module) return toonModule(ronde.module);
  if (ronde.soort === 'tafel') return ronde.tafel === 'mix' ? toonTafels() : toonTafel(ronde.tafel);
  return toonMenu();
}


/* ---------- 5. Oefenronde ----------
   Een ronde heeft 10 vragen. Elke goede vraag levert een ster op. */

function startRonde(soort, extra = {}) {
  ronde = { soort, nr: 0, goed: 0, totaal: 10, uitslagen: [], vorige: null, ...extra };
  volgendeVraag();
}

function volgendeVraag() {
  if (ronde.nr >= ronde.totaal) return toonResultaat();
  ronde.nr++;
  if (ronde.module) MODULES[ronde.module].vraag();
  else toonTafelVraag();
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
  // Score omgerekend naar "van de 10", ook bij kortere rondes (zoals 5 sudoku's)
  const s10 = Math.round((10 * g) / ronde.totaal);
  const tekst = g === ronde.totaal ? 'Alles goed! Wauw!'
    : s10 >= 8 ? 'Heel goed gedaan!'
    : s10 >= 5 ? 'Goed bezig!'
    : 'Blijf oefenen, je wordt steeds beter!';
  const emoji = g === ronde.totaal ? '🏆' : s10 >= 5 ? '🎉' : '💪';

  // Tafeldiploma: een hele tafel in één keer goed
  let diploma = '';
  if (ronde.soort === 'tafel' && ronde.tafel !== 'mix' && g === ronde.totaal) {
    const nieuw = !huidig.tafelDiploma[ronde.tafel];
    huidig.tafelDiploma[ronde.tafel] = true;
    bewaar();
    diploma = `<p class="diploma">🏅 ${nieuw ? 'Je hebt het diploma voor' : 'Weer helemaal goed:'} de tafel van ${ronde.tafel}!</p>`;
  }

  // Oefenreeksen: beste score bewaren, en bij 8 of meer de volgende reeks aanbieden
  let volgendeReeks = null;
  if (ronde.module) {
    const sleutel = ronde.scoreSleutel || reeksSleutel(ronde.module, ronde.reeks);
    const oud = huidig.scores[sleutel];
    if (oud === undefined || s10 > oud) {
      huidig.scores[sleutel] = s10;
      bewaar();
      if (oud !== undefined) diploma = `<p class="diploma">📈 Nieuw record voor deze reeks!</p>`;
    }
    if (g === ronde.totaal) diploma = `<p class="diploma">🏅 Reeks "${ronde.titel || ronde.reeks.naam}" gehaald!</p>`;
    if (s10 >= 8) {
      const reeksen = MODULES[ronde.module].reeksen;
      volgendeReeks = reeksen[reeksen.indexOf(ronde.reeks) + 1] || null;
    }
  }

  scherm(`
    <main class="midden resultaat">
      <div class="groot-emoji">${emoji}</div>
      <h1>${tekst}</h1>
      <p>Je had <b>${g}</b> van de ${ronde.totaal} goed.</p>
      <p class="sterren-erbij">+${g} ⭐</p>
      ${diploma}
      <div class="knoppen">
        ${volgendeReeks ? `<button class="knop" id="volgende">Volgende reeks: ${volgendeReeks.naam} ➜</button>` : ''}
        <button class="knop ${volgendeReeks ? 'tweede' : ''}" id="opnieuw">Nog een keer</button>
        <button class="knop tweede" id="terug">Terug</button>
      </div>
    </main>
  `);
  const { soort, module, klokSoort, tafel, reeks, provincie, scoreSleutel, titel, totaal } = ronde;
  $('#opnieuw').onclick = () => startRonde(soort, { module, klokSoort, tafel, reeks, provincie, scoreSleutel, titel, totaal });
  $('#terug').onclick = terugNaRonde;
  if (volgendeReeks) {
    $('#volgende').onclick = () => (volgendeReeks.open ? volgendeReeks.open() : startReeks(module, volgendeReeks));
  }
}


/* Twee vraagschermen die door veel modules gebruikt worden */

// Kies het goede antwoord uit een paar knoppen.
// beeld = een plaatje naast de knoppen; stapel = plaatje boven de knoppen (voor brede plaatjes)
function keuzeVraag({ vraag, beeld = '', stapel = false, opties, juist, uitleg = () => '', naTekenen, naFout }) {
  const knoppen = opties.map((o, i) => `<button class="keuze" data-i="${i}">${o}</button>`).join('');
  // Bij een plaatje ernaast staan de melding en "Verder" in de rechterkolom, zodat alles in beeld blijft
  const melding = '<div class="melding" id="melding"></div><div id="verder-plek"></div>';
  const midden = !beeld ? `<div class="keuzes rooster">${knoppen}</div>${melding}`
    : stapel ? `<div class="stapel-opdracht">${beeld}<div class="keuzes rooster">${knoppen}</div></div>${melding}`
    : `<div class="klok-opdracht">${beeld}<div class="keuze-kolom"><div class="keuzes">${knoppen}</div>${melding}</div></div>`;
  scherm(`
    ${rondeKop()}
    <main class="midden ${beeld && !stapel ? 'boven' : ''}">
      <p class="opdracht">${vraag}</p>
      ${midden}
    </main>
  `);
  koppelStop();
  if (naTekenen) naTekenen();
  const juisteKnop = $$('.keuze').find((k) => opties[Number(k.dataset.i)] === juist);
  let klaar = false;
  $$('.keuze').forEach((knop) => {
    knop.onclick = () => {
      if (klaar) return;
      klaar = true;
      const goed = knop === juisteKnop;
      registreer(goed);
      juisteKnop.classList.add('goed');
      if (goed) {
        geluid.goed();
        $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
        straks(volgendeVraag, 1100);
        return;
      }
      knop.classList.add('fout', 'schud');
      geluid.fout();
      $('#melding').innerHTML = `<span class="fout-tekst">Het goede antwoord is <b>${juist}</b>.</span>
        <p class="uitleg-zin">${uitleg()}</p>`;
      if (naFout) naFout();
      toonVerder($('#verder-plek'));
    };
  });
}

// Typ een getal met de cijfertoetsen. som = wat er vóór het =-teken staat.
function getalVraag({ boven = '', som, antwoord, uitleg = () => '', max = 4, teken = '=' }) {
  scherm(`
    ${rondeKop()}
    <main class="midden">
      ${boven}
      <div class="som"><span>${som}${teken ? ' ' + teken : ''}</span><span class="antwoord" id="antw">&nbsp;</span></div>
      <div class="melding" id="melding"></div>
      ${toetsenbordHtml()}
    </main>
  `);
  koppelStop();
  const vak = $('#antw');
  pasSomIn(max);
  cijferInvoer(vak, max, (getal) => {
    const goed = getal === antwoord;
    registreer(goed);
    if (goed) {
      geluid.goed();
      vak.classList.add('goed');
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 900);
      return;
    }
    geluid.fout();
    vak.classList.add('fout', 'schud');
    $('#melding').innerHTML = `<span class="fout-tekst">Bijna! Het antwoord is <b>${antwoord}</b>.</span>
      <p class="uitleg-zin">${uitleg()}</p>`;
    toonVerder($('.toetsen'));
  });
}

// Houd de som (of getallenreeks) op één regel: maak de letters kleiner tot het past.
// Het antwoordvak krijgt meteen ruimte voor het hele antwoord, zodat niets verspringt.
function pasSomIn(max) {
  const som = $('.som');
  $('#antw').style.minWidth = `${max + 0.3}ch`;
  let grootte = parseFloat(getComputedStyle(som).fontSize);
  while (som.scrollWidth > som.clientWidth && grootte > 26) {
    grootte -= 4;
    som.style.fontSize = `${grootte}px`;
  }
}

// Kiest een nieuwe vraag, maar niet twee keer achter elkaar dezelfde
function nieuweVraag(maak, sleutel) {
  let v;
  let pogingen = 0;
  do { v = maak(); pogingen++; } while (sleutel(v) === ronde.vorige && pogingen < 20);
  ronde.vorige = sleutel(v);
  return v;
}

// Een paar foute antwoorden die op het goede lijken
function afleidersUit(juist, kandidaten, aantal = 3, geldig = () => true) {
  const uit = [];
  for (const k of husselen(kandidaten)) {
    if (k === juist || uit.includes(k) || !geldig(k)) continue;
    uit.push(k);
    if (uit.length === aantal) break;
  }
  return uit;
}


/* ---------- 6. Toetsen (gedeeld) ---------- */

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

// Toetsen voor het intypen van een digitale tijd, met een dubbele punt
function tijdToetsenbordHtml() {
  const cijfers = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map((c) => `<button class="toets" data-cijfer="${c}">${c}</button>`).join('');
  return `
    <div class="toetsen tijd">
      ${cijfers}
      <button class="toets dubbelepunt" data-actie="dubbelepunt" aria-label="Dubbele punt">:</button>
      <button class="toets" data-cijfer="0">0</button>
      <button class="toets wis" data-actie="wis" aria-label="Wissen">⌫</button>
      <button class="toets ok breed" data-actie="ok" aria-label="Klaar">✓</button>
    </div>`;
}

// Koppelt de schermtoetsen én het gewone toetsenbord (handig op de Mac)
function koppelToetsenbord({ cijfer, wis, ok, dubbelepunt = () => {} }) {
  $$('.toets').forEach((knop) => {
    knop.onclick = () => {
      if (knop.dataset.cijfer) cijfer(knop.dataset.cijfer);
      else if (knop.dataset.actie === 'wis') wis();
      else if (knop.dataset.actie === 'dubbelepunt') dubbelepunt();
      else ok();
    };
  });
  window.onkeydown = (e) => {
    if (/^[0-9]$/.test(e.key)) cijfer(e.key);
    else if (e.key === 'Backspace') wis();
    else if (e.key === 'Enter') ok();
    else if (e.key === ':' || e.key === '.') dubbelepunt();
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

/* ---------- 6b. Tafels ----------
   Per tafel: bekijken (met groepjes stippen) en oefenen.
   Een hele tafel in één ronde goed = een 🏅 tafeldiploma. */

const ALLE_TAFELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function toonTafels() {
  const knoppen = ALLE_TAFELS.map((t) => `
    <button class="tafel-knop" data-t="${t}">
      <span class="tafel-getal">${t}</span>
      <span class="tafel-naam">tafel van ${t}</span>
      ${huidig.tafelDiploma[t] ? '<span class="medaille">🏅</span>' : ''}
    </button>`).join('');

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>✖️ Tafels</h1>
      <span class="ster-teller">🏅 ${Object.keys(huidig.tafelDiploma).length} / 10</span>
    </header>
    <p class="klein midden-tekst">Tik op een tafel om hem te bekijken en te oefenen. Alles goed? Dan krijg je een 🏅!</p>
    <div class="tafel-grid">${knoppen}</div>
    <div class="knoppen"><button class="knop" id="mix">🔀 Tafels door elkaar</button></div>
  `);
  $('#terug').onclick = toonRekenMenu;
  $$('.tafel-knop').forEach((k) => { k.onclick = () => toonTafel(Number(k.dataset.t)); });
  $('#mix').onclick = () => startRonde('tafel', { tafel: 'mix' });
}

// Groepjes stippen: a groepjes van t (in rijtjes van 5, zodat je makkelijk telt)
function groepjesHtml(a, t) {
  const groepje = `<div class="groepje">${'<span class="stipje"></span>'.repeat(t)}</div>`;
  return `<div class="groepjes">${groepje.repeat(a)}</div>`;
}

function optelSom(a, t) {
  return Array(a).fill(t).join(' + ');
}

function toonTafel(t) {
  let gekozen = 3;

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>Tafel van ${t} ${huidig.tafelDiploma[t] ? '🏅' : ''}</h1>
      <button class="knop" id="oefen">✏️ Oefenen</button>
    </header>
    <main class="tafel-uitleg">
      <div class="tafel-rijen">
        ${ALLE_TAFELS.map((a) => `<button class="tafel-rij" data-a="${a}">${a} × ${t} = <b>${a * t}</b></button>`).join('')}
      </div>
      <div class="tafel-beeld">
        <p class="tafel-som" id="tafel-som"></p>
        <div id="groepjes"></div>
        <p class="uitleg-zin" id="tafel-zin"></p>
      </div>
    </main>
  `);

  function teken() {
    $$('.tafel-rij').forEach((r) => r.classList.toggle('aan', Number(r.dataset.a) === gekozen));
    $('#tafel-som').textContent = `${gekozen} × ${t} = ${gekozen * t}`;
    $('#groepjes').innerHTML = groepjesHtml(gekozen, t);
    $('#tafel-zin').innerHTML = `${gekozen} ${gekozen === 1 ? 'groepje' : 'groepjes'} van ${t} = <b>${gekozen * t}</b>` +
      (gekozen > 1 ? `<br><span class="klein">${optelSom(gekozen, t)} = ${gekozen * t}</span>` : '');
  }

  $$('.tafel-rij').forEach((r) => {
    r.onclick = () => { gekozen = Number(r.dataset.a); geluid.tik(); teken(); };
  });
  $('#terug').onclick = toonTafels;
  $('#oefen').onclick = () => startRonde('tafel', { tafel: t });
  teken();
}

// Een handige tip als een tafelsom fout gaat
function tafelTip(a, t) {
  const uit = a * t;
  if (a === 1)  return `1 keer ${t} is gewoon ${t}.`;
  if (a === 10) return `10 keer ${t}: zet een 0 achter de ${t}. Dat is ${uit}.`;
  if (a <= 5)   return `${a} keer ${t} is ${optelSom(a, t)} = ${uit}.`;
  return `Tip: 5 × ${t} = ${5 * t}. Daar komt nog ${a - 5} × ${t} = ${(a - 5) * t} bij. ${5 * t} + ${(a - 5) * t} = ${uit}.`;
}

function toonTafelVraag() {
  let a, t;
  if (ronde.tafel === 'mix') {
    const tafels = ALLE_TAFELS;
    do { t = kies(tafels); a = rnd(1, 10); } while (`${a}x${t}` === ronde.vorige);
    ronde.vorige = `${a}x${t}`;
  } else {
    // Elke som van de tafel precies één keer, in willekeurige volgorde
    if (!ronde.volgorde) ronde.volgorde = husselen(ALLE_TAFELS);
    t = ronde.tafel;
    a = ronde.volgorde[ronde.nr - 1];
  }

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <div class="som"><span>${a} × ${t} =</span><span class="antwoord" id="antw">&nbsp;</span></div>
      <div class="melding" id="melding"></div>
      ${toetsenbordHtml()}
    </main>
  `);
  koppelStop();

  const vak = $('#antw');
  const melding = $('#melding');
  cijferInvoer(vak, 3, (getal) => {
    if (getal === a * t) {
      registreer(true);
      geluid.goed();
      vak.classList.add('goed');
      melding.innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 900);
    } else {
      registreer(false);
      geluid.fout();
      vak.classList.add('fout', 'schud');
      melding.innerHTML = `<span class="fout-tekst">Bijna! ${a} × ${t} = <b>${a * t}</b>.</span>
        <p class="uitleg-zin">${tafelTip(a, t)}</p>`;
      toonVerder($('.toetsen'));
    }
  });
}


/* ---------- 7. Klokkijken ---------- */

/* Oefenreeksen, van makkelijk naar moeilijk.
   stap   = om de hoeveel minuten de tijden vallen (elke reeks bevat ook de makkelijkere tijden)
   vorige = de stap van de reeks ervoor; tijden die daar niet in zaten zijn "nieuw" en komen vaker
   met24  = digitale tijden met de 24-uursklok (alleen bij Digitaal en Mix) */
const KLOK_REEKSEN = [
  { id: 1, naam: 'Hele en halve uren',      stap: 30, vorige: null, met24: false, digi: '3:00 · 3:30',   woord: 'drie uur · half vier' },
  { id: 2, naam: 'Kwartieren',              stap: 15, vorige: 30,   met24: false, digi: '3:15 · 3:45',   woord: 'kwart over · kwart voor' },
  { id: 3, naam: 'Per 5 minuten',           stap: 5,  vorige: 15,   met24: false, digi: '3:25 · 3:50',   woord: 'vijf voor half · tien voor' },
  { id: 4, naam: 'Per minuut',              stap: 1,  vorige: 5,    met24: false, digi: '3:07 · 3:42',   woord: 'zeven over drie' },
  { id: 5, naam: '24-uur: hele en halve uren', stap: 30, vorige: null, met24: true, digi: '15:00 · 21:30' },
  { id: 6, naam: '24-uur: kwartieren',      stap: 15, vorige: 30,   met24: true,  digi: '15:15 · 08:45' },
  { id: 7, naam: '24-uur: per 5 minuten',   stap: 5,  vorige: 15,   met24: true,  digi: '15:25 · 19:50' },
  { id: 8, naam: '24-uur: per minuut',      stap: 1,  vorige: 5,    met24: true,  digi: '15:07 · 22:42' },
];

// Kiest een tijd voor een reeks: ongeveer 70% met het nieuwe deel van de reeks,
// 30% herhaling van de makkelijkere tijden
function reeksTijd(reeks, met24) {
  const alle = Array.from({ length: 60 / reeks.stap }, (_, i) => i * reeks.stap);
  let minuten = alle;
  if (reeks.vorige) {
    const nieuw = alle.filter((m) => m % reeks.vorige !== 0);
    const oud = alle.filter((m) => m % reeks.vorige === 0);
    minuten = Math.random() < 0.7 ? nieuw : oud;
  }
  const u = rnd(0, 11);
  return { u, m: kies(minuten), h: met24 ? u + 12 * rnd(0, 1) : u };
}

// De wijzerklok kent geen 24-uursklok, dus daar alleen de eerste vijf reeksen
function reeksenVoor(soort) {
  if (soort === 'tijd') return TIJD_REEKSEN;
  return soort === 'analoog' ? KLOK_REEKSEN.filter((r) => !r.met24) : KLOK_REEKSEN;
}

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

/* Een tijd is een object { u, m, h }:
   u = uur op de wijzerklok (0 t/m 11), m = minuten, h = uur van de dag (0 t/m 23). */

function dagdeel(h) {
  if (h < 6)  return { naam: "'s nachts",   emoji: '🌙', deel: 'nacht' };
  if (h < 12) return { naam: "'s ochtends", emoji: '🌅', deel: 'ochtend' };
  if (h < 18) return { naam: "'s middags",  emoji: '☀️', deel: 'middag' };
  return { naam: "'s avonds", emoji: '🌆', deel: 'avond' };
}

// Hoe het op een digitale klok staat: 2:35, of met de 24-uursklok 14:35
function digiTekst(t, met24) {
  const uur = met24 ? String(t.h).padStart(2, '0') : String(t.u % 12 || 12);
  return `${uur}:${String(t.m).padStart(2, '0')}`;
}

// De tijd in woorden; met de 24-uursklok komt het dagdeel erachter
function woorden(t, met24) {
  return tijdInWoorden(t.u, t.m) + (met24 ? ` ${dagdeel(t.h).naam}` : '');
}

function digiklokHtml(tekst, extraKlasse = '') {
  return `<div class="digiklok ${extraKlasse}">${tekst}</div>`;
}

// Drie foute antwoorden die wel lijken op het goede (veelgemaakte vergissingen)
function afleiders(t, stap, met24 = false) {
  const s = Math.max(stap, 5);
  const verschuivingen = [[1, 0], [-1, 0], [0, s], [0, -s], [0, 30], [1, 30], [2, 0], [-2, 0], [0, 15], [0, -15], [3, 0], [6, 0]];
  const kandidaten = verschuivingen.map(([du, dm]) => {
    const totaal = (((t.u + du) * 60 + t.m + dm) % 720 + 720) % 720;
    const u = Math.floor(totaal / 60);
    return { u, m: totaal % 60, h: u + (t.h >= 12 ? 12 : 0) };
  });
  const lijst = husselen(kandidaten);
  // Met de 24-uursklok: altijd ook dezelfde tijd in het verkeerde dagdeel
  if (met24) lijst.unshift({ u: t.u, m: t.m, h: (t.h + 12) % 24 });

  const gezien = new Set([woorden(t, met24)]);
  const uit = [];
  for (const k of lijst) {
    if (k.m % stap !== 0) continue;          // blijf binnen het niveau
    const w = woorden(k, met24);
    if (gezien.has(w)) continue;
    gezien.add(w);
    uit.push(w);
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

// Uitleg hoe je een digitale klok leest
function uitlegDigitaal(t, met24) {
  const m = t.m;
  const mm = String(m).padStart(2, '0');
  const volgend = UUR_WOORD[(t.u + 1) % 12];
  let zin = `Eerst staat het uur, na de dubbele punt de minuten: <b>${mm}</b>. `;
  if (m === 0)       zin += '00 minuten betekent: precies het hele uur.';
  else if (m < 15)   zin += `${m} minuten na het hele uur. Dus ${GETAL_WOORD[m]} over.`;
  else if (m === 15) zin += '15 minuten is een kwartier. Dus kwart over.';
  else if (m < 30)   zin += `Nog ${30 - m} minuten tot 30, en 30 is half. Dus ${GETAL_WOORD[30 - m]} voor half ${volgend}.`;
  else if (m === 30) zin += `30 minuten is een half uur. Dus half ${volgend}.`;
  else if (m < 45)   zin += `${m} is 30 + ${m - 30}. Dus ${GETAL_WOORD[m - 30]} over half ${volgend}.`;
  else if (m === 45) zin += `Nog 15 minuten tot het volgende uur. Dus kwart voor ${volgend}.`;
  else               zin += `Nog ${60 - m} minuten tot 60. Dus ${GETAL_WOORD[60 - m]} voor ${volgend}.`;

  if (met24) {
    const d = dagdeel(t.h);
    const klok12 = `${t.u || 12}:${mm} ${d.naam}`;
    if (t.h === 0)       zin += `<br>${d.emoji} 0 uur is middernacht, twaalf uur 's nachts. Dus ${klok12}.`;
    else if (t.h < 12)   zin += `<br>${d.emoji} Vóór 12 uur blijft het uur hetzelfde: ${klok12}.`;
    else if (t.h === 12) zin += `<br>${d.emoji} 12 uur is twaalf uur 's middags: ${klok12}.`;
    else                 zin += `<br>${d.emoji} Na 12 uur haal je er 12 af: ${t.h} − 12 = ${t.h - 12}. Dus ${klok12}.`;
  }
  return zin;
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
  const st = { h: 15, m: 0 };                 // h = uur van de dag (0 t/m 23)
  let met24 = false;
  let speelt = false;
  let speelTimer = null;

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Zo werkt de klok</h1>
      <label class="schakel klein-schakel">
        <input type="checkbox" id="schakel24" ${met24 ? 'checked' : ''}> 24-uursklok
      </label>
    </header>
    <main class="uitleg">
      <div class="klok-opdracht">
        ${klokSvg(true)}
        <div class="uitleg-paneel">
          <p class="tijd-groot" id="tijd-woorden"></p>
          <div id="digiklok"></div>
          <p class="uitleg-zin" id="uitleg-zin"></p>
          <p class="uitleg-zin" id="digi-zin"></p>
          <div class="uur-kiezer">
            <button class="rond-knop" id="uur-min" aria-label="Uur terug">◀</button>
            <span>Uur: <b id="uur-label"></b></span>
            <button class="rond-knop" id="uur-plus" aria-label="Uur verder">▶</button>
            <button class="knop klein" id="afspelen">▶ Laat alles zien</button>
          </div>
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
    const t = { u: st.h % 12, m: st.m, h: st.h };
    zetWijzers(svg, t.u, t.m);
    zetTelboog(svg, t.m);
    $('#tijd-woorden').textContent = woorden(t, met24);
    $('#digiklok').innerHTML = digiklokHtml(digiTekst(t, met24), 'middel');
    $('#uitleg-zin').innerHTML = '🕒 ' + uitlegZin(t.u, t.m);
    $('#digi-zin').innerHTML = '🔢 ' + uitlegDigitaal(t, met24);
    $('#uur-label').textContent = met24 ? `${st.h} ${dagdeel(st.h).emoji}` : (t.u || 12);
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
  $('#uur-min').onclick = () => { stopAfspelen(); st.h = (st.h + 23) % 24; geluid.tik(); teken(); };
  $('#uur-plus').onclick = () => { stopAfspelen(); st.h = (st.h + 1) % 24; geluid.tik(); teken(); };
  $('#schakel24').onchange = (e) => { met24 = e.target.checked; teken(); };

  // Loopt automatisch in stapjes van 5 minuten een heel uur rond
  $('#afspelen').onclick = () => {
    if (speelt) return stopAfspelen();
    speelt = true;
    $('#afspelen').textContent = '⏸ Stop';
    st.m = 0;
    teken();
    herhaal(() => {
      if (!speelt) return;
      if (st.m === 55) { st.m = 0; st.h = (st.h + 1) % 24; } else st.m += 5;
      teken();
      if (st.m === 0) stopAfspelen();
    }, 3000);
    speelTimer = timers[timers.length - 1];
  };

  $('#terug').onclick = toonKlokLezen;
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

/* Soorten klokvragen:
   lees      wijzerklok → kies de tijd in woorden
   zet       tijd in woorden → zet de wijzers
   dig-woord digitale klok → kies de tijd in woorden
   woord-dig tijd in woorden → typ de digitale tijd
   ana-dig   wijzerklok → typ de digitale tijd
   dig-zet   digitale klok → zet de wijzers */
const KLOK_VRAAGSOORTEN = {
  analoog:  ['lees', 'zet'],
  digitaal: ['dig-woord', 'woord-dig'],
  mix:      ['ana-dig', 'dig-zet', 'lees', 'dig-woord', 'zet', 'woord-dig'],
};

function toonKlokVraag() {
  const niveau = ronde.reeks;
  const lijst = KLOK_VRAAGSOORTEN[ronde.klokSoort] || KLOK_VRAAGSOORTEN.analoog;
  const soort = lijst[(ronde.nr - 1) % lijst.length];
  const zetten = soort === 'zet' || soort === 'dig-zet';
  // De 24-uursklok geldt alleen voor vragen met een digitale klok
  const met24 = soort !== 'lees' && soort !== 'zet' && niveau.met24;

  let t;
  do {
    t = reeksTijd(niveau, met24);
  } while (
    digiTekst(t, true) === ronde.vorige ||
    (zetten && t.u === 0 && t.m === 0)          // de wijzerklok begint al op 12 uur
  );
  ronde.vorige = digiTekst(t, true);
  t.met24 = met24;

  if (soort === 'lees')           klokKiezen(t, niveau, false);
  else if (soort === 'dig-woord') klokKiezen(t, niveau, true);
  else if (soort === 'zet')       klokZetten(t, niveau, false);
  else if (soort === 'dig-zet')   klokZetten(t, niveau, true);
  else if (soort === 'ana-dig')   klokTypen(t, 'wijzerklok');
  else                            klokTypen(t, 'woorden');
}

// Een kleine wijzerklok in de uitleg na een fout antwoord, voor beter begrip
function miniKlokHtml() {
  return `<div class="mini-klok">${klokSvg()}</div>`;
}
function zetMiniKlok(t) {
  const mini = $('.mini-klok .klok');
  if (mini) zetWijzers(mini, t.u, t.m);
}

// "Hoe laat is het?" — kies uit vier tijden in woorden.
// De vraag toont een wijzerklok of (digitaal = true) een digitale klok.
function klokKiezen(t, niveau, digitaal) {
  const juist = woorden(t, t.met24);
  const opties = husselen([juist, ...afleiders(t, niveau.stap, t.met24)]);
  const beeld = digitaal ? digiklokHtml(digiTekst(t, t.met24)) : klokSvg();

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">Hoe laat is het?</p>
      <div class="klok-opdracht">
        ${beeld}
        <div class="keuzes">
          ${opties.map((o) => `<button class="keuze">${o}</button>`).join('')}
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  if (!digitaal) zetWijzers($('.klok'), t.u, t.m);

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
        $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} (${digiTekst(t, t.met24)})</span>`;
        straks(volgendeVraag, 1100);
        return;
      }
      knop.classList.add('fout', 'schud');
      $$('.keuze').find((k) => k.textContent === juist).classList.add('goed');
      geluid.fout();
      if (digitaal) {
        $('#melding').innerHTML = `
          <div class="met-klok">
            ${miniKlokHtml()}
            <div><span class="fout-tekst">Het is <b>${juist}</b>.</span>
            <p class="uitleg-zin">${uitlegDigitaal(t, t.met24)}</p></div>
          </div>`;
        zetMiniKlok(t);
      } else {
        $('#melding').innerHTML = `<span class="fout-tekst">Het is <b>${juist}</b> (${digiTekst(t, false)}).</span>
          <p class="uitleg-zin">${uitlegZin(t.u, t.m)}</p>`;
      }
      toonVerder();
    };
  });
}

// "Typ de tijd zoals op een digitale klok" — vanaf een wijzerklok of vanaf woorden
function klokTypen(t, bron, extra = {}) {
  const d = dagdeel(t.h);
  const dagdeelRegel = t.met24 ? `<p class="dagdeel">${d.emoji} Het is ${d.deel}.</p>` : '';
  const vraag = extra.vraagHtml || (bron === 'wijzerklok'
    ? `<div class="vraag-kolom">
         <p class="opdracht">Hoe laat is het op een digitale klok?</p>
         ${klokSvg()}
         ${dagdeelRegel}
       </div>`
    : `<p class="opdracht">Typ de tijd zoals op een digitale klok:<br><b>${woorden(t, t.met24)}</b></p>`);

  scherm(`
    ${rondeKop()}
    <main class="midden boven">
      <div class="klok-opdracht">
        ${vraag}
        <div class="invoer-kolom">
          <div class="digiklok invoer">
            <span class="vak" id="in-uur"></span><span class="dp">:</span><span class="vak" id="in-min"></span>
          </div>
          ${tijdToetsenbordHtml()}
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  if (bron === 'wijzerklok') zetWijzers($('.klok'), t.u, t.m);
  if (extra.klaarGezet) extra.klaarGezet();

  let uur = '';
  let min = '';
  let deel = 'uur';
  let vast = false;

  function toon() {
    $('#in-uur').textContent = uur || '_';
    $('#in-min').textContent = min.padEnd(2, '_');
    $('#in-uur').classList.toggle('actief', deel === 'uur' && !vast);
    $('#in-min').classList.toggle('actief', deel === 'min' && !vast);
  }

  // Na het eerste cijfer van het uur gaan we vanzelf door naar de minuten
  // als er geen tweede uurcijfer meer kan komen (bijv. na een 3 bij "3:35").
  const maxEersteCijfer = t.met24 ? 2 : 1;

  function controleer() {
    const H = Number(uur);
    const M = Number(min);
    const goed = M === t.m && (t.met24 ? H === t.h : H <= 23 && H % 12 === t.u);
    registreer(goed);
    vast = true;
    toon();
    const juist = digiTekst(t, t.met24);
    if (goed) {
      geluid.goed();
      $('.digiklok.invoer').classList.add('goed');
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 1100);
      return;
    }
    geluid.fout();
    $('.digiklok.invoer').classList.add('fout', 'schud');
    const metKlok = bron === 'woorden';
    if (extra.foutHtml) {
      $('#melding').innerHTML = extra.foutHtml();
      extra.naFout?.();
    } else $('#melding').innerHTML = `
      <div class="${metKlok ? 'met-klok' : ''}">
        ${metKlok ? miniKlokHtml() : ''}
        <div><span class="fout-tekst">Het is <b>${juist}</b>.</span>
        <p class="uitleg-zin">${uitlegDigitaal(t, t.met24)}</p></div>
      </div>`;
    if (metKlok && !extra.foutHtml) zetMiniKlok(t);
    // Toetsen grijs laten staan (zodat het scherm niet verspringt); de ✓ wordt "Verder"
    $$('.toets').forEach((k) => k.classList.add('uit'));
    toonVerder($('.toets.ok'));
  }

  koppelToetsenbord({
    cijfer(c) {
      if (vast) return;
      if (deel === 'uur') {
        if (uur.length >= 2) return;
        uur += c;
        if (uur.length === 2 || Number(uur) > maxEersteCijfer) deel = 'min';
      } else {
        if (min.length >= 2) return;
        min += c;
      }
      geluid.tik();
      toon();
    },
    dubbelepunt() {
      if (vast || uur === '') return;
      deel = 'min';
      toon();
    },
    wis() {
      if (vast) return;
      if (deel === 'min' && min.length) min = min.slice(0, -1);
      else { deel = 'uur'; uur = uur.slice(0, -1); }
      toon();
    },
    ok() {
      if (vast || uur === '' || min === '') return;
      if (min.length === 1) {
        $('#melding').innerHTML = '<span class="hint-tekst">Minuten hebben altijd 2 cijfers, zoals 05.</span>';
        return;
      }
      controleer();
    },
  });
  toon();
}

// Een hint na de eerste foute poging bij het klok zetten.
// Eerst over de lange wijzer; staat die goed, dan over de korte wijzer.
function zetHint(t, staat, digitaal) {
  const m = t.m;
  if (staat.m !== m) {
    if (digitaal) {
      return `Kijk naar de minuten: <b>${String(m).padStart(2, '0')}</b>. Elk cijfer op de klok is 5 minuten: de 1 is 5, de 2 is 10, de 3 is 15, enzovoort.`;
    }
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
  if (digitaal && t.met24 && t.h > 12) {
    return `De lange wijzer staat goed! Op de wijzerklok gaat het uur maar tot 12. Haal er 12 af: ${t.h} − 12 = ${t.h - 12}.`;
  }
  const uurCijfer = t.u % 12 || 12;
  const volgend = (t.u + 1) % 12 || 12;
  if (m === 0)  return 'De lange wijzer staat goed! Kijk nu naar de korte wijzer: bij een heel uur wijst die precies naar het uur.';
  if (m <= 15)  return `De lange wijzer staat goed! Kijk nu naar de korte wijzer: die is net een stukje voorbij de ${uurCijfer}.`;
  return `De lange wijzer staat goed! Let op de korte wijzer: je gaat al naar ${volgend} uur, dus die staat nog vóór de ${volgend}.`;
}

// "Zet de klok op ..." — sleep de wijzers. De opdracht staat in woorden of (digitaal = true) op een digitale klok.
function klokZetten(t, niveau, digitaal) {
  const juist = tijdInWoorden(t.u, t.m);
  const staat = { u: 0, m: 0, vast: false };
  const opdracht = digitaal
    ? `<div class="opdracht-digi"><p class="opdracht">Zet de klok op:</p>${digiklokHtml(digiTekst(t, t.met24), 'middel')}</div>`
    : `<p class="opdracht">Zet de klok op: <b>${juist}</b></p>`;

  scherm(`
    ${rondeKop()}
    <main class="midden">
      ${opdracht}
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
        <p class="uitleg-zin">💡 ${zetHint(t, staat, digitaal)}</p>`;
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
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} (${juist})</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1100);
    } else {
      geluid.fout();
      $('#melding').innerHTML = `<span class="fout-tekst">Kijk, zo staat de klok op <b>${juist}</b> (${digiTekst(t, t.met24)}).</span>
        <p class="uitleg-zin">${digitaal ? uitlegDigitaal(t, t.met24) : uitlegZin(t.u, t.m)}</p>`;
      svg.classList.add('animeer');
      zetWijzers(svg, t.u, t.m);
      toonVerder($('#check'));
    }
  };
  $('#check').onclick = controleer;
  window.onkeydown = (e) => { if (e.key === 'Enter') controleer(); };
}


/* ---------- 7b. Tijdrekenen ----------
   "Het is nu kwart voor vier. Hoe laat is het over een half uur?"
   Tijden rekenen we in minuten vanaf middernacht (0 t/m 1439). */

const TIJD_REEKSEN = [
  { id: 1, naam: 'Uren erbij', voorbeeld: '3 uur, over 2 uur?' },
  { id: 2, naam: 'Kwartier en half uur erbij', voorbeeld: 'half 4, over een kwartier?' },
  { id: 3, naam: 'Over het hele uur heen', voorbeeld: 'kwart voor 4, over een half uur?' },
  { id: 4, naam: 'Per 5 minuten', voorbeeld: '3:40, over 25 minuten?' },
  { id: 5, naam: 'Terugrekenen', voorbeeld: '4:15, een half uur geleden?' },
  { id: 6, naam: 'Hoe lang duurt het?', voorbeeld: 'van 3:15 tot 4:00' },
  { id: 7, naam: '24-uur: over middernacht', voorbeeld: '22:30, over 3 uur?', met24: true },
];

// Minuten sinds middernacht → tijd-object { u, m, h }
function tijdUit(s) {
  s = ((s % 1440) + 1440) % 1440;
  const h = Math.floor(s / 60);
  return { u: h % 12, m: s % 60, h };
}

const minWoord = (n) => `${n} ${n === 1 ? 'minuut' : 'minuten'}`;

// 90 → "anderhalf uur", 75 → "1 uur en een kwartier"
function duurWoord(min) {
  min = Math.abs(min);
  if (min === 15) return 'een kwartier';
  if (min === 30) return 'een half uur';
  if (min === 45) return 'drie kwartier';
  if (min === 90) return 'anderhalf uur';
  const u = Math.floor(min / 60);
  const m = min % 60;
  const mDeel = m === 15 ? 'een kwartier' : m === 30 ? 'een half uur' : minWoord(m);
  if (!u) return mDeel;
  return m ? `${u} uur en ${mDeel}` : `${u} uur`;
}

// Kleine verhaaltjes, zodat het voelt als iets uit hun eigen dag.
// S = begintijd, D = hoe lang, E = eindtijd
const VERHAAL_VOORUIT = [
  (S, D) => `🎬 De film begint om <b>${S}</b>. Hij duurt <b>${D}</b>. Hoe laat is de film afgelopen?`,
  (S, D) => `🏊 Je gaat om <b>${S}</b> zwemmen. Je zwemt <b>${D}</b>. Hoe laat ben je klaar?`,
  (S, D) => `🎂 De taart gaat om <b>${S}</b> de oven in. Hij moet <b>${D}</b> bakken. Hoe laat is de taart klaar?`,
  (S, D) => `⚽ De training begint om <b>${S}</b> en duurt <b>${D}</b>. Hoe laat is de training afgelopen?`,
  (S, D) => `🍝 Het is <b>${S}</b>. Over <b>${D}</b> gaan we eten. Hoe laat eten we?`,
];
const VERHAAL_TERUG = [
  (S, D) => `🏫 Je moet om <b>${S}</b> op school zijn. Fietsen duurt <b>${D}</b>. Hoe laat moet je weggaan?`,
  (S, D) => `🎉 Het feestje begint om <b>${S}</b>. De reis duurt <b>${D}</b>. Hoe laat moet je vertrekken?`,
  (S, D) => `📺 Het programma was om <b>${S}</b> afgelopen. Het duurde <b>${D}</b>. Hoe laat begon het?`,
];
const VERHAAL_24 = [
  (S, D) => `✈️ Het vliegtuig vertrekt om <b>${S}</b> en vliegt <b>${D}</b>. Hoe laat landt het?`,
  (S, D) => `🚂 De nachttrein vertrekt om <b>${S}</b> en rijdt <b>${D}</b>. Hoe laat komt hij aan?`,
  (S, D) => `🎆 Het is <b>${S}</b>. Het vuurwerk begint over <b>${D}</b>. Hoe laat begint het vuurwerk?`,
];
const VERHAAL_DUUR = [
  (S, E) => `🎬 De film begint om <b>${S}</b> en is om <b>${E}</b> afgelopen. Hoe lang duurt de film?`,
  (S, E) => `🚗 We vertrekken om <b>${S}</b> en komen om <b>${E}</b> aan. Hoe lang duurt de reis?`,
  (S, E) => `🛝 Je gaat om <b>${S}</b> naar de speeltuin en bent om <b>${E}</b> weer thuis. Hoe lang was je weg?`,
];

const vijfTal = () => rnd(0, 11) * 5;

/* Maakt een vraag voor reeks r:
   { start, delta (minuten, negatief = terug), vorm: 'zet' | 'typ' | 'duur', met24, tekst } */
function maakTijdVraag(r, nr) {
  let start, delta, vorm = 'zet', verhaalKans = 0, alsWoord = true;
  const wissel = nr % 2 ? 'zet' : 'typ';
  const uur = rnd(0, 11) * 60;

  switch (r.id) {
    case 1:
      start = uur + kies([0, 0, 30]);
      delta = rnd(1, 3) * 60;
      break;
    case 2: {
      const m = kies([0, 15, 30]);
      start = uur + m;
      delta = kies({ 0: [15, 30, 45], 15: [15, 30], 30: [15] }[m]);
      break;
    }
    case 3: {
      const m = kies([30, 45, 45, 15]);
      start = uur + m;
      delta = kies({ 15: [45, 60 + 45], 30: [30, 45, 90], 45: [15, 30, 45, 60 + 15, 90] }[m]);
      verhaalKans = 0.3;
      break;
    }
    case 4: {
      const m = vijfTal();
      start = uur + m;
      const alle = Array.from({ length: 11 }, (_, i) => (i + 1) * 5);
      const over = alle.filter((d) => m + d > 60);       // over het hele uur heen
      const binnen = alle.filter((d) => m + d <= 60);
      delta = kies(over.length && (Math.random() < 0.6 || !binnen.length) ? over : binnen);
      if (Math.random() < 0.2) delta += 60;
      vorm = wissel; alsWoord = false; verhaalKans = 0.3;
      break;
    }
    case 5: {
      const m = vijfTal();
      start = uur + m;
      const d = Math.random() < 0.5 ? kies([15, 30, 45, 60, 90]) : rnd(1, 11) * 5;
      delta = -d;
      vorm = wissel; alsWoord = false; verhaalKans = 0.4;
      break;
    }
    case 6:
      start = uur + (Math.random() < 0.5 ? kies([0, 15, 30, 45]) : vijfTal());
      delta = kies([15, 30, 45, 60, 90, 120, 10, 20, 25, 40, 50, 75]);
      vorm = 'duur'; verhaalKans = 0.4;
      break;
    default: {                                         // 7: 24-uursklok
      const h = Math.random() < 0.4 ? rnd(19, 23) : rnd(0, 23);
      start = h * 60 + kies([0, 0, 15, 30, 30, 45, 10, 20, 40, 50]);
      const kans = Math.random();
      if (kans < 0.12) delta = 24 * 60;                // strikvraag: zelfde tijd, alleen morgen
      else if (kans < 0.22) delta = 12 * 60;
      else delta = rnd(1, 9) * 60 + kies([0, 0, 0, 15, 30, 45]);
      vorm = 'typ'; alsWoord = false; verhaalKans = delta < 12 * 60 ? 0.3 : 0;
    }
  }

  const met24 = !!r.met24;
  const tijdTekst = (s) => {
    const t = tijdUit(s);
    return alsWoord ? tijdInWoorden(t.u, t.m) : digiTekst(t, met24);
  };
  const S = tijdTekst(start);
  const D = duurWoord(delta);
  let tekst;
  if (Math.random() < verhaalKans) {
    if (vorm === 'duur') tekst = kies(VERHAAL_DUUR)(S, tijdTekst(start + delta));
    else tekst = kies(met24 ? VERHAAL_24 : delta > 0 ? VERHAAL_VOORUIT : VERHAAL_TERUG)(S, D);
  } else if (vorm === 'duur') {
    tekst = `Van <b>${S}</b> tot <b>${tijdTekst(start + delta)}</b>. Hoe lang is dat?`;
  } else if (delta > 0) {
    tekst = `Het is nu <b>${S}</b>. Hoe laat is het <b>over ${D}</b>?`;
  } else {
    tekst = `Het is nu <b>${S}</b>. Hoe laat was het <b>${D} geleden</b>?`;
  }
  return { start, delta, vorm, met24, tekst };
}

// De uitleg in stapjes: eerst de hele uren, dan de minuten (over het hele uur heen in twee stappen)
function stappenUitleg(start, delta, met24) {
  const fmt = (s) => digiTekst(tijdUit(s), met24);
  if (delta && delta % 1440 === 0) {
    return '24 uur is een hele dag. Dan is het precies dezelfde tijd, alleen morgen! 🌅';
  }
  const vooruit = delta > 0;
  const abs = Math.abs(delta);
  const u = Math.floor(abs / 60);
  const m = abs % 60;
  const regels = [];
  let s = start;
  if (u) {
    const s2 = s + (vooruit ? 1 : -1) * u * 60;
    regels.push(`${u} uur ${vooruit ? 'later' : 'eerder'}: het uur gaat ${u} ${vooruit ? 'verder' : 'terug'}, de minuten blijven hetzelfde. ${fmt(s)} → <b>${fmt(s2)}</b>`);
    const h1 = Math.floor(s / 60) % 24;
    if (met24 && vooruit && h1 + u >= 24) {
      regels.push(`🌙 ${h1} + ${u} = ${h1 + u}. Na 24 uur begint een nieuwe dag bij 0: ${h1 + u} − 24 = ${h1 + u - 24}.`);
    }
    s = s2;
  }
  if (m) {
    const mNu = ((s % 60) + 60) % 60;
    if (vooruit && mNu + m > 60) {
      const tot = 60 - mNu;
      regels.push(`Eerst ${minWoord(tot)} naar het hele uur: ${fmt(s)} → ${fmt(s + tot)}`);
      regels.push(`Dan nog ${minWoord(m - tot)} erbij: → <b>${fmt(s + m)}</b>`);
    } else if (!vooruit && m > mNu && mNu > 0) {
      regels.push(`Eerst ${minWoord(mNu)} terug naar het hele uur: ${fmt(s)} → ${fmt(s - mNu)}`);
      regels.push(`Dan nog ${minWoord(m - mNu)} terug: → <b>${fmt(s - m)}</b>`);
    } else {
      regels.push(`${minWoord(m)} ${vooruit ? 'erbij' : 'eraf'}: ${fmt(s)} → <b>${fmt(s + (vooruit ? m : -m))}</b>`);
    }
  }
  if (met24 && vooruit && start + delta >= 1440 && !regels.some((r) => r.startsWith('🌙'))) {
    regels.push('🌙 Na 23:59 begint een nieuwe dag, bij 00:00.');
  }
  return regels.join('<br>');
}

// "Hoe lang duurt het?" in stapjes: naar het hele uur, hele uren, en de rest
function duurUitleg(start, d) {
  const fmt = (s) => digiTekst(tijdUit(s), false);
  const regels = [];
  let s = start;
  const mNu = s % 60;
  if (mNu && mNu + d > 60) {
    regels.push(`Van ${fmt(s)} tot ${fmt(s + 60 - mNu)} is ${minWoord(60 - mNu)}.`);
    s += 60 - mNu;
  }
  const eind = start + d;
  const heleUren = Math.floor((eind - s) / 60);
  if (heleUren) {
    regels.push(`Van ${fmt(s)} tot ${fmt(s + heleUren * 60)} is ${heleUren} uur.`);
    s += heleUren * 60;
  }
  if (eind > s) regels.push(`Van ${fmt(s)} tot ${fmt(eind)} is ${minWoord(eind - s)}.`);
  if (regels.length > 1) regels.push(`Samen: <b>${duurWoord(d)}</b>.`);
  else regels[0] = regels[0].replace(/is (.*)\.$/, `is <b>${duurWoord(d)}</b>.`);
  return regels.join('<br>');
}

/* Laat de klok zelf meedraaien van de begintijd naar het antwoord.
   Het stuk dat de lange wijzer aflegt kleurt mee. */
function animeerTijd(svg, start, delta, wacht = 400) {
  // Een vorige animatie op deze klok eerst stoppen
  clearTimeout(svg._wacht);
  clearInterval(svg._anim);
  svg.classList.remove('animeer');
  let pad = $('.verstreken', svg);
  if (!pad) {
    pad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pad.setAttribute('class', 'verstreken');
    $('.plaat', svg).after(pad);
  }
  const zet = (s) => { const t = tijdUit(s); zetWijzers(svg, t.u, t.m); };
  const stappen = Math.min(30, Math.max(6, Math.abs(delta) / 5));
  let i = 0;
  zet(start);
  pad.setAttribute('d', '');
  svg._wacht = setTimeout(() => {
    svg._anim = setInterval(stap, 110);
    timers.push(svg._anim);
  }, wacht);
  timers.push(svg._wacht);
  function stap() {
    if (i >= stappen) return clearInterval(svg._anim);
    i++;
    const d = Math.round((delta * i) / stappen);
    const nu = start + d;
    zet(nu);
    const rest = Math.abs(d) % 60;
    const a1 = ((((Math.min(start, nu) % 60) + 60) % 60)) * 6;
    pad.setAttribute('d', rest ? taartPunt(a1, a1 + rest * 6) : '');
  }
}

const nogEensKnop = '<button class="knop klein tweede" id="nog-eens">🔁 Laat nog eens zien</button>';

function toonTijdVraag() {
  let q;
  do {
    q = maakTijdVraag(ronde.reeks, ronde.nr);
  } while (`${q.start}/${q.delta}` === ronde.vorige);
  ronde.vorige = `${q.start}/${q.delta}`;

  if (q.vorm === 'zet') tijdZetten(q);
  else if (q.vorm === 'typ') tijdTypen(q);
  else tijdDuur(q);
}

// Een hint na de eerste foute poging bij het zetten
function tijdHint(q, staat) {
  const doel = tijdUit(q.start + q.delta);
  const vooruit = q.delta > 0;
  const abs = Math.abs(q.delta);
  const u = Math.floor(abs / 60);
  const m = abs % 60;
  const kant = vooruit ? 'verder' : 'terug';
  if (staat.m !== doel.m) {
    if (!m) return 'Bij hele uren blijft de lange wijzer staan waar hij was. Alleen de korte wijzer gaat verder.';
    const stuk = m === 15 ? 'een kwart rondje (3 cijfers)'
      : m === 30 ? 'een half rondje (6 cijfers)'
      : m === 45 ? 'driekwart rondje (9 cijfers)'
      : `${m / 5} ${m === 5 ? 'cijfer' : 'cijfers'} (elk cijfer is 5 minuten)`;
    const uitgesplitst = u && !duurWoord(abs).includes(' en ') ? `${duurWoord(abs)} is ${u} uur en ${duurWoord(m)}. ` : '';
    return `${uitgesplitst}Kijk naar de lange wijzer. Bij ${duurWoord(m)} gaat die ${stuk} ${kant}.`
      + (u ? ` En daarna nog ${u} uur ${kant} met de korte wijzer.` : '');
  }
  const startM = ((q.start % 60) + 60) % 60;
  const overDe12 = vooruit ? startM + m >= 60 : m > startM;
  let tip = 'De lange wijzer staat goed! Kijk nu naar de korte wijzer.';
  if (u) tip += ` Die gaat ${u} ${u === 1 ? 'cijfer' : 'cijfers'} ${kant}.`;
  if (overDe12 && m) tip += ` Let op: de lange wijzer gaat voorbij de 12, dus de korte wijzer schuift ook een uur ${kant}.`;
  return tip;
}

// Antwoord geven door de wijzers te verslepen. De klok begint op de begintijd.
function tijdZetten(q) {
  const begin = tijdUit(q.start);
  const doel = tijdUit(q.start + q.delta);
  const staat = { u: begin.u, m: begin.m, vast: false };

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht tijd-vraag">${q.tekst}</p>
      <div class="klok-opdracht">
        ${klokSvg()}
        <div class="uitleg-wijzers">
          <p class="klein">De klok staat op de begintijd. Draai de wijzers naar het antwoord.</p>
          <p><span class="bol uur"></span>Korte wijzer = uren</p>
          <p><span class="bol min"></span>Lange wijzer = minuten</p>
          <button class="knop" id="check">Klaar ✓</button>
          <button class="knop klein tweede" id="reset">↺ Terug naar begin</button>
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();

  const svg = $('.klok');
  svg.classList.add('sleepbaar');
  zetWijzers(svg, staat.u, staat.m);
  maakSleepbaar(svg, staat, 5);

  $('#reset').onclick = () => {
    if (staat.vast) return;
    staat.u = begin.u; staat.m = begin.m;
    svg.classList.add('animeer');
    zetWijzers(svg, staat.u, staat.m);
    straks(() => svg.classList.remove('animeer'), 850);
  };

  let pogingen = 0;
  const controleer = () => {
    if (staat.vast) return;
    const goed = staat.u === doel.u && staat.m === doel.m;
    pogingen++;
    if (!goed && pogingen === 1) {
      geluid.fout();
      $('#melding').innerHTML = `<span class="hint-tekst">Nog niet helemaal! Probeer het nog een keer.</span>
        <p class="uitleg-zin">💡 ${tijdHint(q, staat)}</p>`;
      svg.classList.add('schud');
      straks(() => svg.classList.remove('schud'), 500);
      $('#check').textContent = 'Nog een keer ✓';
      return;
    }
    staat.vast = true;
    svg.classList.remove('sleepbaar');
    $('#reset').remove();
    registreer(goed);
    const juist = `${tijdInWoorden(doel.u, doel.m)} (${digiTekst(doel, false)})`;
    if (goed) {
      geluid.goed();
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} Het is ${juist}.</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1400);
      return;
    }
    geluid.fout();
    $('#melding').innerHTML = `<span class="fout-tekst">Kijk mee! Het antwoord is <b>${juist}</b>.</span>
      <p class="uitleg-zin">${stappenUitleg(q.start, q.delta, false)}</p>${nogEensKnop}`;
    animeerTijd(svg, q.start, q.delta);
    $('#nog-eens').onclick = () => animeerTijd(svg, q.start, q.delta);
    toonVerder($('#check'));
  };
  $('#check').onclick = controleer;
  window.onkeydown = (e) => { if (e.key === 'Enter') controleer(); };
}

// Antwoord intypen zoals op een digitale klok (hergebruikt het typscherm van klokkijken)
function tijdTypen(q) {
  const doel = tijdUit(q.start + q.delta);
  doel.met24 = q.met24;
  const beeld = q.met24
    ? digiklokHtml(digiTekst(tijdUit(q.start), true), 'middel')
    : klokSvg();
  klokTypen(doel, 'tijd', {
    vraagHtml: `<div class="vraag-kolom">
        <p class="opdracht tijd-vraag">${q.tekst}</p>
        ${beeld}
        <p class="klein">Typ het antwoord zoals op een digitale klok.</p>
      </div>`,
    klaarGezet() {
      if (!q.met24) { const b = tijdUit(q.start); zetWijzers($('.klok'), b.u, b.m); }
    },
    foutHtml: () => `
      <span class="fout-tekst">Het antwoord is <b>${digiTekst(doel, q.met24)}</b>.</span>
      <p class="uitleg-zin">${stappenUitleg(q.start, q.delta, q.met24)}</p>${q.met24 ? '' : nogEensKnop}`,
    naFout() {
      // De grote klok in de vraag draait mee naar het antwoord
      if (q.met24) return;
      const klok = $('.vraag-kolom .klok');
      animeerTijd(klok, q.start, q.delta);
      $('#nog-eens').onclick = () => animeerTijd(klok, q.start, q.delta);
    },
  });
}

// "Hoe lang duurt het?" — twee klokken, kies uit vier antwoorden
function tijdDuur(q) {
  const d = q.delta;
  // Bij kwartieren alleen foute antwoorden in kwartieren, anders ook in stapjes van 5
  const stapjes = d % 15 === 0 ? [15, 30, 60] : [5, 10, 15, 30, 60];
  const kandidaten = husselen(stapjes.flatMap((x) => [d + x, d - x]))
    .filter((x) => x > 0 && x !== d);
  const gezien = new Set([duurWoord(d)]);
  const fout = [];
  for (const x of kandidaten) {
    const w = duurWoord(x);
    if (gezien.has(w)) continue;
    gezien.add(w);
    fout.push(w);
    if (fout.length === 3) break;
  }
  const juist = duurWoord(d);
  const opties = husselen([juist, ...fout]);

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht tijd-vraag">${q.tekst}</p>
      <div class="duur-opdracht">
        <div class="twee-klokken">
          <figure>${klokSvg()}<figcaption>Begin</figcaption></figure>
          <figure>${klokSvg()}<figcaption>Eind</figcaption></figure>
        </div>
        <div class="keuzes">
          ${opties.map((o) => `<button class="keuze">${o}</button>`).join('')}
        </div>
      </div>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  const [beginKlok, eindKlok] = $$('.klok');
  const b = tijdUit(q.start);
  const e = tijdUit(q.start + d);
  zetWijzers(beginKlok, b.u, b.m);
  zetWijzers(eindKlok, e.u, e.m);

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
        $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
        straks(volgendeVraag, 1200);
        return;
      }
      knop.classList.add('fout', 'schud');
      $$('.keuze').find((k) => k.textContent === juist).classList.add('goed');
      geluid.fout();
      $('#melding').innerHTML = `<span class="fout-tekst">Het duurt <b>${juist}</b>.</span>
        <p class="uitleg-zin">${duurUitleg(q.start, d)}</p>${nogEensKnop}`;
      // De eindklok draait vanaf de begintijd naar de eindtijd
      animeerTijd(eindKlok, q.start, d);
      $('#nog-eens').onclick = () => animeerTijd(eindKlok, q.start, d);
      toonVerder();
    };
  });
}


// Uitleg tijdrekenen: een "tijdmachine". Tik op +5 minuten, +een kwartier enzovoort
// en zie de klok vooruit (of terug) draaien.
function toonTijdUitleg() {
  let nu = 3 * 60 + 45;
  const knoppen = [-60, -30, -15, -5, 5, 15, 30, 60];
  const knopTekst = (d) => `${d > 0 ? '+' : '−'} ${{ 5: '5 min', 15: 'kwartier', 30: 'half uur', 60: '1 uur' }[Math.abs(d)]}`;

  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 De tijdmachine</h1>
    </header>
    <main class="uitleg">
      <div class="klok-opdracht">
        ${klokSvg()}
        <div class="uitleg-paneel">
          <p class="tijd-groot" id="tijd-woorden"></p>
          <div id="digiklok"></div>
          <p class="uitleg-zin" id="som-zin">Tik op een knop. De klok draait mee!</p>
        </div>
      </div>
      <div class="machine-knoppen">
        ${knoppen.map((d) => `<button class="min-knop ${d < 0 ? 'terug' : ''}" data-d="${d}">${knopTekst(d)}</button>`).join('')}
      </div>
      <p class="klein midden-tekst">💡 Een kwartier is een kwart rondje van de lange wijzer. Een half uur is een half rondje. Een uur is een heel rondje, en dan schuift de korte wijzer één cijfer verder.</p>
    </main>
  `);
  const svg = $('.klok');
  function teken() {
    const t = tijdUit(nu);
    $('#tijd-woorden').textContent = tijdInWoorden(t.u, t.m);
    $('#digiklok').innerHTML = digiklokHtml(digiTekst(t, false), 'middel');
  }
  const b = tijdUit(nu);
  zetWijzers(svg, b.u, b.m);
  teken();
  $$('[data-d]').forEach((k) => {
    k.onclick = () => {
      const d = Number(k.dataset.d);
      const oud = tijdUit(nu);
      geluid.tik();
      animeerTijd(svg, nu, d, 0);
      nu = ((nu + d) % 720 + 720) % 720;
      const n = tijdUit(nu);
      $('#som-zin').innerHTML = `<b>${tijdInWoorden(oud.u, oud.m)}</b> ${d > 0 ? '+' : '−'} ${duurWoord(d)} = <b>${tijdInWoorden(n.u, n.m)}</b><br>${stappenUitleg(nu - d, d, false)}`;
      teken();
    };
  });
  $('#terug').onclick = () => toonModule('tijd');
}

// De klokmodules aanmelden
MODULES.analoog = { naam: '🕒 Wijzerklok', reeksen: reeksenVoor('analoog'), vraag: toonKlokVraag, terug: toonKlokLezen };
MODULES.digitaal = { naam: '🔢 Digitaal', reeksen: reeksenVoor('digitaal'), vraag: toonKlokVraag, terug: toonKlokLezen };
MODULES.mix = { naam: '🔀 Mix', reeksen: reeksenVoor('mix'), vraag: toonKlokVraag, terug: toonKlokLezen };
MODULES.tijd = {
  naam: '⏱️ Tijdrekenen', reeksen: TIJD_REEKSEN, vraag: toonTijdVraag,
  uitleg: toonTijdUitleg, uitlegNaam: 'de tijdmachine', terug: toonKlokMenu,
};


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

// Overzicht voor ouders: beste score per oefenreeks, voor alle modules
function voortgangHtml(p) {
  const regels = Object.entries(MODULES).map(([sleutel, mod]) => {
    const scores = Object.entries(p.scores)
      .filter(([k]) => k.startsWith(sleutel + '-'))
      .map(([k, s]) => {
        const [id, extra] = k.slice(sleutel.length + 1).split('-');
        const prov = extra && typeof TOPO !== 'undefined' ? TOPO.provincies.find((x) => x.code === extra) : null;
        return { id: Number(id), tekst: `${id}${prov ? ` (${prov.naam})` : ''}: ${s}/10` };
      })
      .sort((a, b) => a.id - b.id)
      .map((x) => x.tekst);
    return scores.length ? `<p class="klein"><b>${mod.naam}</b> · reeks ${scores.join(' · ')}</p>` : '';
  }).join('');
  const diplomas = Object.keys(p.tafelDiploma).sort((a, b) => a - b);
  const tafels = diplomas.length ? `<p class="klein"><b>✖️ Tafeldiploma's</b> · ${diplomas.join(', ')}</p>` : '';
  return (regels + tafels) || '<p class="klein">Nog geen reeksen geoefend.</p>';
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
      <h2>📊 Voortgang</h2>
      <p class="klein">Het kind kiest zelf een oefenreeks, van makkelijk naar moeilijk.
        De reeks waar het kind aan toe is, krijgt het label "Volgende".</p>
      ${voortgangHtml(p)}
    </section>

    ${bestaand ? `
    <section class="paneel">
      <h2>Overig</h2>
      <div class="knoppen" style="justify-content:flex-start">
        <button class="knop tweede" id="sterren-nul">Sterren, diploma's en scores op 0 zetten</button>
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
    const fout = !naam ? 'Vul een naam in.' : '';
    if (fout) { $('#melding').textContent = fout; window.scrollTo(0, document.body.scrollHeight); return; }

    p.naam = naam;
    p.avatar = gekozenWaarden('avatar')[0] || p.avatar;
    p.kleur = gekozenWaarden('kleur')[0] || p.kleur;

    if (bestaand) Object.assign(bestaand, p);
    else data.profielen.push(p);
    bewaar();
    toonOuderScherm();
  };

  if (bestaand) {
    $('#sterren-nul').onclick = () => {
      if (!confirm(`Alle sterren, tafeldiploma's en scores van ${bestaand.naam} op 0 zetten?`)) return;
      bestaand.sterren = 0;
      bestaand.tafelDiploma = {};
      bestaand.scores = {};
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


/* ---------- 9. Opstarten ----------
   Pas starten als alle bestanden (ook de modules) geladen zijn. */

window.addEventListener('DOMContentLoaded', toonStart);

// De "service worker" zorgt dat de app ook zonder internet werkt
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
