'use strict';

/* =========================================================
   Aardrijkskunde: Topografie van Nederland
   De kaart (provincies en plaatsen) staat in topo-data.js.
   ========================================================= */

const PROV_KLEUR = {
  GR: '#f6c453', FR: '#f4a261', DR: '#e76f51', OV: '#8fc9a8', FL: '#9bb7f0', GE: '#c9a7e3',
  UT: '#b5e48c', NH: '#ffafcc', ZH: '#90dbf4', ZE: '#ffd6a5', NB: '#e9c46a', LI: '#a0c4ff',
};

// Betere plekken voor sommige provincienamen, zodat ze niet over een stip vallen
const LABEL_PLEK = { GR: [598, 143], FR: [480, 92], FL: [395, 352], UT: [385, 472], NB: [305, 650], LI: [515, 605] };

const provincie = (code) => TOPO.provincies.find((p) => p.code === code);
const hoofdstadVan = (code) => TOPO.plaatsen.find((p) => p.prov === code && p.hoofdstad);
const plaatsenIn = (code) => TOPO.plaatsen.filter((p) => p.prov === code);
const plaats = (naam) => TOPO.plaatsen.find((p) => p.naam === naam);

// Teken de kaart. plaatsen = welke stippen erop staan; kleuren = elke provincie een eigen kleur
function kaartSvg({ plaatsen = [], kleuren = false, provNamen = false } = {}) {
  return `
    <svg class="kaart ${kleuren ? 'gekleurd' : ''}" viewBox="${TOPO.viewBox}">
      <rect class="zee" x="-1000" y="-1000" width="3000" height="3000"/>
      <path class="buitenland" d="${TOPO.buitenland}"/>
      <g class="provincies">
        ${TOPO.provincies.map((p) => `<path class="prov" data-prov="${p.code}" d="${p.d}" ${kleuren ? `style="fill:${PROV_KLEUR[p.code]}"` : ''}/>`).join('')}
      </g>
      ${TOPO.namen.map((n) => `<text class="kaart-naam ${n.land ? 'land' : 'water'}" x="${n.x}" y="${n.y}">${n.naam}</text>`).join('')}
      <g class="prov-namen ${provNamen ? '' : 'verborgen'}">
        ${TOPO.provincies.map((p) => `<text class="prov-naam" data-prov-naam="${p.code}" x="${(LABEL_PLEK[p.code] || p.label)[0]}" y="${(LABEL_PLEK[p.code] || p.label)[1]}">${p.naam}</text>`).join('')}
      </g>
      <g class="plaatsen">
        ${plaatsen.map((pl) => `
          <g class="plaats ${pl.hoofdstad ? 'hoofdstad' : ''}" data-plaats="${esc(pl.naam)}" transform="translate(${pl.x} ${pl.y})">
            <circle r="7"/><text class="plaats-naam" y="-13">${esc(pl.naam)}</text>
          </g>`).join('')}
      </g>
    </svg>`;
}

// Inzoomen op één provincie; stippen en letters worden mee kleiner gemaakt
function zoomNaar(svg, code) {
  const vlak = $(`[data-prov="${code}"]`, svg);
  const b = vlak.getBBox();
  const rand = Math.max(b.width, b.height) * 0.15;
  const breed = b.width + 2 * rand;
  const hoog = b.height + 2 * rand;
  svg.setAttribute('viewBox', `${b.x - rand} ${b.y - rand} ${breed} ${hoog}`);
  const schaal = Math.max(0.6, Math.max(breed, hoog) / 870);
  $$('.plaats', svg).forEach((g) => {
    const p = plaats(g.dataset.plaats);
    g.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${schaal})`);
  });
  $$('.prov', svg).forEach((p) => p.classList.toggle('vaag', p.dataset.prov !== code));
  $$('.kaart-naam', svg).forEach((t) => t.classList.add('verborgen'));
}

function svgPunt(svg, e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

// De stip die het dichtst bij de tik ligt (zo is tikken met een vinger makkelijk)
function dichtsteStip(svg, e) {
  const p = svgPunt(svg, e);
  let beste = null;
  let afstand = Infinity;
  $$('.plaats', svg).forEach((g) => {
    const pl = plaats(g.dataset.plaats);
    const d = Math.hypot(pl.x - p.x, pl.y - p.y);
    if (d < afstand) { afstand = d; beste = pl; }
  });
  return { plaats: beste, afstand };
}

const stipVan = (svg, naam) => $(`[data-plaats="${CSS.escape(naam)}"]`, svg);
function markeerStip(svg, naam, klasse) {
  const g = stipVan(svg, naam);
  if (!g) return;
  g.classList.add(klasse, 'toon');
  g.parentNode.appendChild(g);           // bovenop tekenen
}
function markeerProv(svg, code, klasse, metNaam = true) {
  $(`[data-prov="${code}"]`, svg).classList.add(klasse);
  if (metNaam) {
    $('.prov-namen', svg).classList.remove('verborgen');
    $$('.prov-naam', svg).forEach((t) => t.classList.toggle('verborgen', t.dataset.provNaam !== code && !t.classList.contains('blijf')));
    $(`[data-prov-naam="${code}"]`, svg).classList.add('blijf');
    $(`[data-prov-naam="${code}"]`, svg).classList.remove('verborgen');
  }
}


/* ---------- Oefenen ---------- */

const PLAATS_GEHAALD = 6;      // reeks 3 telt als gehaald bij 6 provincies met 8 of meer goed

function provinciesGehaald() {
  return TOPO.provincies.filter((p) => (huidig.scores[`topo-3-${p.code}`] || 0) >= 8).length;
}

const TOPO_REEKSEN = [
  { id: 1, naam: 'Provincies', voorbeeld: 'Tik op Gelderland · welke provincie is dit?' },
  { id: 2, naam: 'Hoofdsteden', voorbeeld: 'De hoofdstad van Gelderland is…' },
  {
    id: 3, naam: 'Plaatsen per provincie', voorbeeld: 'Kies zelf een provincie',
    open: () => toonProvincieKiezer(),
    statusTekst: () => `${provinciesGehaald()} van 12 🗺️`,
    gehaald: () => provinciesGehaald() >= PLAATS_GEHAALD,
  },
  { id: 4, naam: 'Heel Nederland', voorbeeld: 'Tik op Eindhoven · waar ligt Venlo?' },
];

function toonProvincieKiezer() {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>🗺️ Kies een provincie</h1>
      <span class="ster-teller">⭐ ${huidig.sterren}</span>
    </header>
    <div class="kaart-opdracht">
      <div class="kaart-vak">${kaartSvg({ kleuren: true, provNamen: true })}</div>
      <div class="kaart-zij">
        <p class="uitleg-zin">Tik op een provincie. Dan oefen je met de grootste plaatsen daar.</p>
        <p class="klein">🏅 = 8 of meer goed</p>
        <div class="prov-lijst">
          ${TOPO.provincies.map((p) => {
            const s = huidig.scores[`topo-3-${p.code}`];
            return `<button class="min-knop" data-kies="${p.code}">${p.naam}${s >= 8 ? ' 🏅' : s !== undefined ? ` ${s}/10` : ''}</button>`;
          }).join('')}
        </div>
      </div>
    </div>
  `);
  const reeks = TOPO_REEKSEN[2];
  const start = (code) => startReeks('topo', reeks, {
    provincie: code, scoreSleutel: `topo-3-${code}`, titel: `Plaatsen in ${provincie(code).naam}`,
  });
  const svg = $('.kaart');
  TOPO.provincies.forEach((p) => {
    if ((huidig.scores[`topo-3-${p.code}`] || 0) >= 8) $(`[data-prov-naam="${p.code}"]`, svg).textContent += ' 🏅';
  });
  svg.addEventListener('click', (e) => {
    const vlak = e.target.closest('[data-prov]');
    if (vlak) start(vlak.dataset.prov);
  });
  $$('[data-kies]').forEach((k) => { k.onclick = () => start(k.dataset.kies); });
  $('#terug').onclick = () => toonModule('topo');
}

// Een vraag waarbij het kind op de kaart tikt (op een provincie of bij een stip)
function tikKaartVraag({ vraag, plaatsen = [], zoom, doelProv, doelPlaats, uitleg = () => '' }) {
  scherm(`
    ${rondeKop()}
    <main class="midden boven">
      <p class="opdracht">${vraag}</p>
      <div class="kaart-opdracht">
        <div class="kaart-vak">${kaartSvg({ plaatsen })}</div>
        <div class="kaart-zij"><div class="melding" id="melding"></div><div id="verder-plek"></div></div>
      </div>
    </main>
  `);
  koppelStop();
  const svg = $('.kaart');
  if (zoom) zoomNaar(svg, zoom);
  svg.classList.add('tikbaar');
  let klaar = false;
  svg.addEventListener('pointerdown', (e) => {
    if (klaar) return;
    let goed;
    let gekozen;
    if (doelProv) {
      const vlak = e.target.closest('[data-prov]');
      if (!vlak) return;                       // in de zee getikt: telt niet
      gekozen = vlak.dataset.prov;
      goed = gekozen === doelProv;
    } else {
      gekozen = dichtsteStip(svg, e).plaats.naam;
      goed = gekozen === doelPlaats;
    }
    klaar = true;
    svg.classList.remove('tikbaar');
    registreer(goed);
    if (doelProv) {
      markeerProv(svg, doelProv, 'goed');
      if (!goed) markeerProv(svg, gekozen, 'fout');
    } else {
      markeerStip(svg, doelPlaats, 'goed');
      if (!goed) markeerStip(svg, gekozen, 'fout');
    }
    if (goed) {
      geluid.goed();
      $('#melding').innerHTML = `<span class="goed-tekst">${kies(COMPLIMENTEN)}</span>`;
      straks(volgendeVraag, 1300);
      return;
    }
    geluid.fout();
    const naam = doelProv ? provincie(gekozen).naam : gekozen;
    $('#melding').innerHTML = `<span class="fout-tekst">Dat is ${naam}.</span>
      <p class="uitleg-zin">${uitleg()}</p>`;
    toonVerder($('#verder-plek'));
  });
}

function toonTopoVraag() {
  const id = ronde.reeks.id;
  const alleProv = TOPO.provincies.map((p) => p.naam);

  if (id === 1) {
    const p = nieuweVraag(() => kies(TOPO.provincies), (p) => p.code);
    if (ronde.nr % 2 === 1) {
      return tikKaartVraag({
        vraag: `Tik op <b>${p.naam}</b>`,
        doelProv: p.code,
        uitleg: () => `${p.naam} is nu groen gekleurd. De hoofdstad is ${hoofdstadVan(p.code).naam}.`,
      });
    }
    return keuzeVraag({
      vraag: 'Welke provincie is oranje?',
      beeld: `<div class="kaart-vak">${kaartSvg()}</div>`,
      opties: husselen([p.naam, ...afleidersUit(p.naam, alleProv)]),
      juist: p.naam,
      naTekenen: () => $(`[data-prov="${p.code}"]`).classList.add('vraag'),
      naFout: () => markeerProv($('.kaart'), p.code, 'vraag'),
    });
  }

  if (id === 2) {
    const p = nieuweVraag(() => kies(TOPO.provincies), (p) => p.code);
    const hs = hoofdstadVan(p.code);
    const alleHs = TOPO.plaatsen.filter((x) => x.hoofdstad);
    const soort = ronde.nr % 3;
    if (soort === 1) {
      return keuzeVraag({
        vraag: `Wat is de hoofdstad van <b>${p.naam}</b>?`,
        beeld: `<div class="kaart-vak">${kaartSvg({ plaatsen: alleHs })}</div>`,
        opties: husselen([hs.naam, ...afleidersUit(hs.naam, alleHs.map((x) => x.naam))]),
        juist: hs.naam,
        naTekenen: () => $(`[data-prov="${p.code}"]`).classList.add('vraag'),
        naFout: () => markeerStip($('.kaart'), hs.naam, 'goed'),
      });
    }
    if (soort === 2) {
      return tikKaartVraag({
        vraag: `Tik op <b>${hs.naam}</b>`,
        plaatsen: alleHs,
        doelPlaats: hs.naam,
        uitleg: () => `${hs.naam} is de hoofdstad van ${p.naam}. Hij staat nu groen.`,
      });
    }
    return keuzeVraag({
      vraag: `<b>${hs.naam}</b> is de hoofdstad van welke provincie?`,
      beeld: `<div class="kaart-vak">${kaartSvg({ plaatsen: [hs] })}</div>`,
      opties: husselen([p.naam, ...afleidersUit(p.naam, alleProv)]),
      juist: p.naam,
      naTekenen: () => markeerStip($('.kaart'), hs.naam, 'vraag'),
      naFout: () => markeerProv($('.kaart'), p.code, 'goed'),
    });
  }

  if (id === 3) {
    const code = ronde.provincie;
    const prov = provincie(code);
    const lijst = plaatsenIn(code);
    const pl = nieuweVraag(() => kies(lijst), (p) => p.naam);
    if (ronde.nr % 2 === 1) {
      return tikKaartVraag({
        vraag: `Tik op <b>${pl.naam}</b>`,
        plaatsen: lijst,
        zoom: code,
        doelPlaats: pl.naam,
        uitleg: () => `${pl.naam} staat nu groen.${pl.hoofdstad ? ` Het is de hoofdstad van ${prov.naam}.` : ''}`,
      });
    }
    return keuzeVraag({
      vraag: 'Welke plaats is dit?',
      beeld: `<div class="kaart-vak">${kaartSvg({ plaatsen: lijst })}</div>`,
      opties: husselen([pl.naam, ...afleidersUit(pl.naam, lijst.map((x) => x.naam))]),
      juist: pl.naam,
      naTekenen: () => { zoomNaar($('.kaart'), code); markeerStip($('.kaart'), pl.naam, 'vraag'); $(`[data-plaats="${CSS.escape(pl.naam)}"]`).classList.remove('toon'); },
      naFout: () => markeerStip($('.kaart'), pl.naam, 'goed'),
    });
  }

  // 4: heel Nederland
  const pl = nieuweVraag(() => kies(TOPO.plaatsen), (p) => p.naam);
  const prov = provincie(pl.prov);
  const soort = ronde.nr % 3;
  if (soort === 1) {
    return tikKaartVraag({
      vraag: `Tik op <b>${pl.naam}</b>`,
      plaatsen: TOPO.plaatsen,
      doelPlaats: pl.naam,
      uitleg: () => `${pl.naam} ligt in ${prov.naam} en staat nu groen.`,
    });
  }
  if (soort === 2) {
    const buren = TOPO.plaatsen.filter((x) => x.naam !== pl.naam).map((x) => x.naam);
    return keuzeVraag({
      vraag: 'Welke plaats is dit?',
      beeld: `<div class="kaart-vak">${kaartSvg({ plaatsen: TOPO.plaatsen })}</div>`,
      opties: husselen([pl.naam, ...afleidersUit(pl.naam, buren)]),
      juist: pl.naam,
      naTekenen: () => markeerStip($('.kaart'), pl.naam, 'vraag'),
      naFout: () => {
        const g = stipVan($('.kaart'), pl.naam);
        g.classList.add('goed');
      },
    });
  }
  return keuzeVraag({
    vraag: `In welke provincie ligt <b>${pl.naam}</b>?`,
    beeld: `<div class="kaart-vak">${kaartSvg({ plaatsen: [pl] })}</div>`,
    opties: husselen([prov.naam, ...afleidersUit(prov.naam, alleProv)]),
    juist: prov.naam,
    // De stip is pas na het antwoord te zien
    naTekenen: () => stipVan($('.kaart'), pl.naam).classList.add('verborgen'),
    naFout: () => {
      const svg = $('.kaart');
      stipVan(svg, pl.naam).classList.remove('verborgen');
      markeerStip(svg, pl.naam, 'goed');
      markeerProv(svg, prov.code, 'goed');
    },
  });
}


/* ---------- Uitleg: de ontdekkaart ---------- */

function toonOntdekkaart() {
  scherm(`
    <header class="kop">
      <button class="rond-knop" id="terug" aria-label="Terug">←</button>
      <h1>📖 De ontdekkaart</h1>
      <label class="schakel klein-schakel"><input type="checkbox" id="prov-namen"> Provincies</label>
      <label class="schakel klein-schakel"><input type="checkbox" id="namen"> Plaatsen</label>
    </header>
    <div class="kaart-opdracht">
      <div class="kaart-vak">${kaartSvg({ plaatsen: TOPO.plaatsen, kleuren: true })}</div>
      <div class="kaart-zij" id="info">
        <p class="uitleg-zin">Tik op een provincie of op een stip. Dan zie je hoe die heet.</p>
        <p class="klein">🔴 Grote stip = hoofdstad van de provincie</p>
        <p class="klein">Nederland heeft 12 provincies.</p>
      </div>
    </div>
    <p class="klein midden-tekst">Kaart: CBS / Kadaster (CC BY 4.0)</p>
  `);
  const svg = $('.kaart');
  $('#namen').onchange = (e) => svg.classList.toggle('alle-namen', e.target.checked);
  $('#prov-namen').onchange = (e) => {
    $('.prov-namen', svg).classList.toggle('verborgen', !e.target.checked);
    $$('.prov-naam', svg).forEach((t) => t.classList.remove('verborgen'));
  };
  function wis() {
    $$('.prov.gekozen', svg).forEach((x) => x.classList.remove('gekozen'));
    $$('.plaats.toon', svg).forEach((x) => x.classList.remove('toon', 'vraag'));
  }
  function toonProv(code) {
    const p = provincie(code);
    $(`[data-prov="${code}"]`, svg).classList.add('gekozen');
    const lijst = plaatsenIn(code);
    lijst.forEach((pl) => markeerStip(svg, pl.naam, 'toon'));
    $('#info').innerHTML = `
      <h2>${p.naam}</h2>
      <p class="uitleg-zin">Hoofdstad: <b>${hoofdstadVan(code).naam}</b></p>
      <p class="uitleg-zin">Grote plaatsen: ${lijst.filter((x) => !x.hoofdstad).map((x) => x.naam).join(', ')}</p>`;
  }
  svg.addEventListener('pointerdown', (e) => {
    wis();
    const { plaats: pl, afstand } = dichtsteStip(svg, e);
    if (pl && afstand < 14) {
      geluid.tik();
      toonProv(pl.prov);
      markeerStip(svg, pl.naam, 'vraag');
      $('#info').insertAdjacentHTML('afterbegin', `<p class="tijd-groot">📍 ${pl.naam}</p>
        <p class="uitleg-zin">${pl.naam} ${pl.hoofdstad ? 'is de hoofdstad van' : 'ligt in'} ${provincie(pl.prov).naam}.</p>`);
      return;
    }
    const vlak = e.target.closest('[data-prov]');
    if (vlak) { geluid.tik(); toonProv(vlak.dataset.prov); }
  });
  $('#terug').onclick = () => toonModule('topo');
}

MODULES.topo = {
  naam: '🗺️ Topografie', reeksen: TOPO_REEKSEN, vraag: toonTopoVraag,
  uitleg: toonOntdekkaart, uitlegNaam: 'de ontdekkaart', terug: toonAardrijkskundeMenu,
};
