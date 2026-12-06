'use strict';

/* =========================================================
   Breuken & procenten
   Het gaat vooral om begrip: 35% betekent 35 van de 100,
   en ½ is hetzelfde als 50%. Steeds met plaatjes: een accu,
   een pizza en een honderdveld (10 × 10 vakjes).
   ========================================================= */

const PROCENT_REEKSEN = [
  { id: 1, naam: 'Hoeveel is gekleurd?', voorbeeld: 'pizza, accu of honderdveld' },
  { id: 2, naam: 'Breuk en procent', voorbeeld: '½ = 50% · ¾ = ?' },
  { id: 3, naam: 'Schuif naar…', voorbeeld: 'Zet de accu op 35%' },
  { id: 4, naam: 'Wat is meer?', voorbeeld: '¼ of 30%?' },
  { id: 5, naam: 'Procent van een getal', voorbeeld: '25% van 40 · 10% van 70' },
];

// Breuken die we goed kennen, met hun procent
const BEKENDE_BREUKEN = [
  { p: 10, t: 1, n: 10 }, { p: 20, t: 1, n: 5 }, { p: 25, t: 1, n: 4 }, { p: 33, t: 1, n: 3, ongeveer: true },
  { p: 50, t: 1, n: 2 }, { p: 75, t: 3, n: 4 }, { p: 100, t: 1, n: 1 },
];
const BREUK_PAREN = [
  [1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 10, 10], [1, 5, 20], [2, 5, 40],
  [3, 10, 30], [2, 4, 50], [7, 10, 70], [3, 5, 60], [4, 5, 80], [9, 10, 90], [1, 1, 100],
];

function breukHtml(t, n) {
  return `<span class="breuk"><span>${t}</span><span>${n}</span></span>`;
}

// Een pizza (cirkel) die voor p procent gekleurd is, eventueel in stukken gesneden
function pizzaSvg(p, stukken = 0) {
  const vlak = p >= 100 ? '<circle r="90" class="pizza-vol"/>' : p > 0 ? `<path class="pizza-vol" d="${taartPunt(0, p * 3.6, 90)}"/>` : '';
  let lijnen = '';
  for (let i = 0; i < stukken && stukken > 1; i++) {
    const a = (i * 2 * Math.PI) / stukken;
    lijnen += `<line x1="0" y1="0" x2="${(Math.sin(a) * 90).toFixed(1)}" y2="${(-Math.cos(a) * 90).toFixed(1)}"/>`;
  }
  return `<svg class="pizza" viewBox="-100 -100 200 200"><circle r="90" class="pizza-bodem"/>${vlak}<g class="pizza-snee">${lijnen}</g><circle r="90" class="pizza-rand"/></svg>`;
}

function accuSvg(p) {
  const kleur = p > 50 ? 'vol' : p >= 20 ? 'half' : 'leeg';
  return `
    <svg class="accu" viewBox="0 0 230 110">
      <rect x="4" y="4" width="200" height="102" rx="16" class="accu-rand"/>
      <rect x="208" y="36" width="16" height="38" rx="5" class="accu-knop"/>
      <rect x="12" y="12" width="${(184 * Math.min(100, p)) / 100}" height="86" rx="9" class="accu-vulling ${kleur}"/>
    </svg>`;
}

function honderdveldHtml(n) {
  return `<div class="honderdveld">${Array.from({ length: 100 }, (_, i) => `<span class="${i < n ? 'aan' : ''}"></span>`).join('')}</div>`;
}

const procentOpties = (p, extra = []) => {
  const kandidaten = [p + 10, p - 10, p + 5, p - 5, 100 - p, p + 25, p - 25, p + 20, p - 20, ...extra]
    .filter((x) => x >= 0 && x <= 100).map((x) => `${x}%`);
  return husselen([`${p}%`, ...afleidersUit(`${p}%`, kandidaten)]);
};

function toonProcentVraag() {
  const id = ronde.reeks.id;

  if (id === 1) {
    const soort = ['pizza', 'veld', 'accu'][ronde.nr % 3];
    const v = nieuweVraag(() => {
      if (soort === 'pizza') {
        const n = kies([2, 4, 5, 10]);
        return { soort, n, t: rnd(1, n - 1), p: 0 };
      }
      if (soort === 'veld') return { soort, p: kans(0.5) ? rnd(1, 19) * 5 : rnd(1, 99) };
      return { soort, p: kies([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]) };
    }, (v) => `${v.soort}${v.p}${v.t}/${v.n}`);
    if (v.soort === 'pizza') v.p = (v.t * 100) / v.n;
    const beeld = v.soort === 'pizza' ? pizzaSvg(v.p, v.n) : v.soort === 'veld' ? honderdveldHtml(v.p) : accuSvg(v.p);
    const uitleg = v.soort === 'pizza'
      ? `De pizza is in ${v.n} gelijke stukken gesneden. Eén stuk is 100 : ${v.n} = ${100 / v.n}%. ${v.t} ${v.t === 1 ? 'stuk' : 'stukken'} = <b>${v.p}%</b>.`
      : v.soort === 'veld'
        ? `Er zijn ${v.p} van de 100 vakjes gekleurd. Dat is <b>${v.p}%</b>. Tip: elke volle rij is 10 vakjes.`
        : `Kijk hoe ver de accu vol is. Helemaal vol is 100%, half vol is 50%. Deze is <b>${v.p}%</b> vol.`;
    keuzeVraag({
      vraag: v.soort === 'accu' ? 'Hoe vol is de accu?' : 'Hoeveel procent is gekleurd?',
      beeld: `<div class="procent-beeld">${beeld}</div>`,
      opties: procentOpties(v.p),
      juist: `${v.p}%`,
      uitleg: () => uitleg,
    });
    return;
  }

  if (id === 2) {
    const [t, n, p] = nieuweVraag(() => kies(BREUK_PAREN), (x) => x.join());
    const naarProcent = ronde.nr % 2 === 1;
    const breuk = breukHtml(t, n);
    const anderen = BREUK_PAREN.filter((x) => x[2] !== p).map(([a, b]) => breukHtml(a, b));
    const uitleg = () => (n === 1
      ? `${breuk} is het hele ding: <b>100%</b>.`
      : `${breuk}: snijd het geheel in ${n} stukken. Eén stuk is 100 : ${n} = ${100 / n}%. ${t} ${t === 1 ? 'stuk' : 'stukken'} = <b>${p}%</b>.`)
      + `<div class="mini-pizza">${pizzaSvg(p, n)}</div>`;
    keuzeVraag({
      vraag: naarProcent ? `Hoeveel procent is ${breuk}?` : `Welke breuk is <b>${p}%</b>?`,
      opties: naarProcent ? procentOpties(p) : husselen([breuk, ...afleidersUit(breuk, anderen)]),
      juist: naarProcent ? `${p}%` : breuk,
      uitleg,
    });
    return;
  }

  if (id === 3) return schuifVraag();

  if (id === 4) {
    const v = nieuweVraag(() => {
      const [t, n, p] = kies([...BREUK_PAREN.slice(0, 7), [1, 3, 33]]);
      const q = kans(0.2) && n !== 3 ? p : Math.max(5, Math.min(95, p + kies([-20, -15, -10, -5, 5, 10, 15, 20])));
      return { t, n, p, q };
    }, (v) => `${v.t}/${v.n}-${v.q}`);
    const { t, n, p, q } = v;
    const breuk = breukHtml(t, n);
    const opties = [breuk, 'Evenveel', `${q}%`];
    const juist = p === q ? 'Evenveel' : p > q ? breuk : `${q}%`;
    const pTekst = n === 3 ? 'ongeveer 33%' : `${p}%`;
    keuzeVraag({
      vraag: `Wat is meer: ${breuk} of <b>${q}%</b>?`,
      opties,
      juist,
      uitleg: () => `${breuk} = ${pTekst}. ${p === q ? 'Dat is precies evenveel als' : p > q ? 'Dat is meer dan' : 'Dat is minder dan'} ${q}%.`,
    });
    return;
  }

  // 5: procent van een getal
  const v = nieuweVraag(() => {
    const p = kies([50, 25, 75, 10, 20]);
    const n = p === 50 ? rnd(1, 50) * 2
      : p === 25 ? rnd(1, 25) * 4
      : p === 75 ? rnd(1, 20) * 4
      : p === 10 ? rnd(1, 20) * 10
      : rnd(1, 20) * 5;
    return { p, n };
  }, (v) => `${v.p}-${v.n}`);
  const { p, n } = v;
  const a = (p * n) / 100;
  const uitleg = {
    50: `50% = ½, de helft. ${n} : 2 = <b>${a}</b>.`,
    25: `25% = ¼. ${n} : 4 = <b>${a}</b>.`,
    75: `75% = ¾. ¼ van ${n} is ${n / 4}, dus ¾ is 3 × ${n / 4} = <b>${a}</b>.`,
    10: `10% = 1/10. ${n} : 10 = <b>${a}</b>.`,
    20: `20% = 1/5. ${n} : 5 = <b>${a}</b>. (Of: 10% is ${n / 10}, dus 20% is 2 × ${n / 10}.)`,
  }[p];
  getalVraag({ som: `${p}% van ${n}`, antwoord: a, uitleg: () => uitleg, max: 3 });
}

// Schuif naar een procent of breuk. Je ziet het plaatje, maar niet het getal.
function schuifVraag() {
  const v = nieuweVraag(() => (ronde.nr % 2 === 1
    ? { soort: 'accu', doel: rnd(1, 19) * 5 }
    : (() => { const [t, n, p] = kies(BREUK_PAREN.filter((x) => x[1] !== 1)); return { soort: 'pizza', t, n, doel: p }; })()),
  (v) => `${v.soort}${v.doel}`);
  const marge = v.soort === 'accu' ? 5 : 4;
  const opdracht = v.soort === 'accu'
    ? `Zet de accu op <b>${v.doel}%</b>`
    : `Kleur ${breukHtml(v.t, v.n)} van de pizza`;
  let waarde = 0;

  scherm(`
    ${rondeKop()}
    <main class="midden">
      <p class="opdracht">${opdracht}</p>
      <div class="procent-beeld groot" id="beeld"></div>
      <input type="range" id="schuif" class="schuif breed" min="0" max="100" value="0">
      <button class="knop" id="check">Klaar ✓</button>
      <div class="melding" id="melding"></div>
    </main>
  `);
  koppelStop();
  const teken = (p, stukken = 0) => {
    $('#beeld').innerHTML = v.soort === 'accu' ? accuSvg(p) : pizzaSvg(p, stukken);
  };
  teken(0);
  let vast = false;
  $('#schuif').oninput = (e) => { if (!vast) { waarde = Number(e.target.value); teken(waarde); } };
  const controleer = () => {
    if (vast) return;
    vast = true;
    $('#schuif').disabled = true;
    const goed = Math.abs(waarde - v.doel) <= marge;
    registreer(goed);
    const doelTekst = v.soort === 'accu' ? `${v.doel}%` : `${breukHtml(v.t, v.n)} = ${v.doel}%`;
    if (goed) {
      geluid.goed();
      teken(waarde, v.soort === 'pizza' ? v.n : 0);
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)} Jij zette hem op ${waarde}%, het doel was ${doelTekst}.</span>`;
      $('#check').remove();
      straks(volgendeVraag, 1800);
      return;
    }
    geluid.fout();
    $('#melding').innerHTML = `<span class="fout-tekst">Jij zette hem op ${waarde}%. Het moest ${doelTekst} zijn.</span>
      <p class="uitleg-zin">Kijk, zo ziet ${doelTekst} eruit.${v.soort === 'pizza' ? ` De pizza is in ${v.n} stukken gesneden, daarvan zijn er ${v.t} gekleurd.` : ' Half vol is 50%, bijna leeg is 10%.'}</p>`;
    straks(() => teken(v.doel, v.soort === 'pizza' ? v.n : 0), 600);
    toonVerder($('#check'));
  };
  $('#check').onclick = controleer;
}

// Uitleg: één schuifje, drie plaatjes. Bij bekende breuken klikt het schuifje vast.
function toonProcentUitleg() {
  let p = 35;
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 Procenten en breuken</h1>
    </header>
    <main class="uitleg">
      <p class="tijd-groot procent-groot"><span id="pct"></span><span id="breuk-is"></span></p>
      <div class="procent-beelden">
        <figure><div id="b-accu"></div><figcaption>Accu</figcaption></figure>
        <figure><div id="b-pizza"></div><figcaption>Pizza</figcaption></figure>
        <figure><div id="b-veld"></div><figcaption>Honderdveld</figcaption></figure>
      </div>
      <input type="range" id="schuif" class="schuif breed" min="0" max="100" value="${p}">
      <div class="aantal-knoppen midden-rij">
        ${BEKENDE_BREUKEN.map((b) => `<button class="min-knop breuk-knop" data-p="${b.p}">${breukHtml(b.t, b.n)}</button>`).join('')}
      </div>
      <p class="uitleg-zin midden-tekst" id="zin"></p>
      <div class="snoep-rij" id="snoep"></div>
    </main>
  `);
  function teken() {
    const b = BEKENDE_BREUKEN.find((x) => x.p === p);
    $('#pct').textContent = `${p}%`;
    $('#breuk-is').innerHTML = b ? ` ${b.ongeveer ? '≈' : '='} ${breukHtml(b.t, b.n)}` : '';
    $('#b-accu').innerHTML = accuSvg(p);
    $('#b-pizza').innerHTML = pizzaSvg(p, b ? b.n : 0);
    $('#b-veld').innerHTML = honderdveldHtml(p);
    $('#schuif').value = p;
    $$('[data-p]').forEach((k) => k.classList.toggle('aan', Number(k.dataset.p) === p));

    let zin = `<b>${p}%</b> betekent: ${p} van de 100. In het honderdveld zijn ${p} van de 100 vakjes gekleurd.`;
    if (p === 0) zin = '<b>0%</b> is niets. De accu is leeg.';
    else if (p === 100) zin = '<b>100%</b> is alles: de hele pizza, een volle accu, alle 100 vakjes.';
    else if (b) {
      zin += `<br>${breukHtml(b.t, b.n)}: snijd de pizza in ${b.n} gelijke stukken en neem er ${b.t}. `
        + (b.ongeveer ? 'Dat is ongeveer 33% (net iets meer: 33,3…%).' : `Dat is precies ${p}%.`);
      if (p === 25 || p === 50 || p === 75) {
        zin += `<br>🕒 Ken je dit van de klok? ${{ 25: 'Een kwartier is ¼ uur', 50: 'Een half uur is ½ uur', 75: 'Drie kwartier is ¾ uur' }[p]}: de lange wijzer draait dan ${p}% van een rondje.`;
      }
    }
    $('#zin').innerHTML = zin;
    const snoepjes = (p * 20) / 100;
    $('#snoep').innerHTML = Number.isInteger(snoepjes)
      ? `<div>${Array.from({ length: 20 }, (_, i) => `<span class="${i < snoepjes ? 'aan' : ''}">🍬</span>`).join('')}</div>
         <p class="klein">${p}% van 20 snoepjes = <b>${snoepjes}</b> snoepjes</p>`
      : '<p class="klein">🍬 Kies een getal dat eindigt op 0 of 5, dan zie je hoeveel snoepjes dat is van 20.</p>';
  }
  $('#schuif').oninput = (e) => {
    p = Number(e.target.value);
    // Vlak bij een bekende breuk? Dan klikt het schuifje vast.
    const magneet = BEKENDE_BREUKEN.find((b) => Math.abs(b.p - p) <= 1 && b.p !== 100);
    if (magneet && magneet.p !== p) { p = magneet.p; geluid.tik(); }
    teken();
  };
  $$('[data-p]').forEach((k) => { k.onclick = () => { p = Number(k.dataset.p); geluid.tik(); teken(); }; });
  $('#terug').onclick = () => toonModule('procent');
  teken();
}

MODULES.procent = {
  naam: '🍕 Breuken & procenten', reeksen: PROCENT_REEKSEN, vraag: toonProcentVraag,
  uitleg: toonProcentUitleg, uitlegNaam: 'het procent-schuifje', terug: toonRekenMenu,
};
