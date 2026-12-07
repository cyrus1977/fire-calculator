// Pagina van de FIRE-calculator: invoervelden, uitkomst, grafiek en tabellen. Rekent met fire.js.
(function () {
  'use strict';
  const F = window.FIRE;
  const OPSLAG = 'fire.invoer';

  // Elk veld krijgt een schuif én een getalveld. `max` is de schuifgrens; in het getalveld mag je verder.
  const VELDEN = {
    leeftijd:         { label: 'Huidige leeftijd', min: 18, max: 75, step: 1, unit: 'jaar' },
    stopleeftijd:     { label: 'Stoppen met werken op', min: 30, max: 75, step: 1, unit: 'jaar' },
    eindleeftijd:     { label: 'Geld moet reiken tot', min: 70, max: 105, step: 1, unit: 'jaar',
                        help: 'Neem liever wat te ruim: de kans dat je 90 haalt is groter dan je denkt.' },
    vermogen:         { label: 'Huidig vermogen', min: 0, max: 2000000, step: 5000, unit: '€',
                        help: 'Beleggingen en spaargeld die je voor later bestemt. Zonder je huis en zonder pensioen.' },
    inleg:            { label: 'Inleg per maand tot je stopt', min: 0, max: 10000, step: 50, unit: '€' },
    uitgaven:         { label: 'Netto uitgaven per maand na stoppen', min: 500, max: 15000, step: 50, unit: '€',
                        help: 'Alles wat je dan uitgeeft, ook zorgverzekering, vakanties en vervanging van auto of keuken.' },
    aow:              { label: 'AOW per maand (netto)', min: 0, max: 3000, step: 25, unit: '€',
                        help: 'In 2026 ongeveer € 1.550 alleenstaand en € 1.100 per persoon samenwonend. AOW bouw je op door in Nederland te wonen, niet door te werken.' },
    aowLeeftijd:      { label: 'AOW vanaf', min: 65, max: 72, step: 0.25, unit: 'jaar',
                        help: 'Voor wie nu 48 is staat de AOW-leeftijd nog niet vast; 68 is een redelijke schatting.' },
    pensioen:         { label: 'Werkgeverspensioen per maand (netto)', min: 0, max: 6000, step: 25, unit: '€',
                        help: 'Kijk op mijnpensioenoverzicht.nl. Let op: als je eerder stopt, bouw je daarna geen pensioen meer op.' },
    pensioenLeeftijd: { label: 'Pensioen vanaf', min: 55, max: 72, step: 0.25, unit: 'jaar' },
    rendement:        { label: 'Rendement per jaar', min: 0, max: 12, step: 0.1, unit: '%',
                        help: 'Gemiddeld, vóór inflatie. Een wereldwijd aandelenfonds deed historisch zo’n 6 à 7%.' },
    inflatie:         { label: 'Inflatie per jaar', min: 0, max: 8, step: 0.1, unit: '%' },
    kosten:           { label: 'Beleggingskosten per jaar', min: 0, max: 3, step: 0.05, unit: '%' },
    box3:             { label: 'Box 3-belasting per jaar', min: 0, max: 4, step: 0.01, unit: '%',
                        help: 'Als percentage van je vermogen boven de vrijstelling. 2,16% = 36% over een forfaitair rendement van 6%. Vanaf 2028 wil het kabinet belasten over het werkelijke rendement.' },
    vrijstelling:     { label: 'Vrijstelling box 3', min: 0, max: 150000, step: 1000, unit: '€',
                        help: 'Met een fiscaal partner is de vrijstelling twee keer zo hoog.' },
    ikbSaldo:         { label: 'Spaarverlof dat je nu hebt', min: 0, max: 3600, step: 10, unit: 'uur',
                        help: 'Je huidige saldo IKB-spaarverlof; dat zie je in P-Direkt.' },
    ikbPerJaar:       { label: 'Uren die je per jaar spaart', min: 0, max: 400, step: 1, unit: 'uur',
                        help: 'Geboren in 1973 t/m 1977: 64 + 30 extra = 94 IKB-uren per jaar tot de AOW. Tel er gespaarde compensatie- of overwerkuren bij op. Zet op 0 als je geen IKB hebt.' },
    urenPerWeek:      { label: 'Contracturen per week', min: 1, max: 40, step: 1, unit: 'uur',
                        help: 'Je kunt maximaal 3.600 uur sparen bij 36 uur per week, naar rato bij deeltijd. Een week verlof kost je contracturen.' },
    opnamePct:        { label: 'Opnamepercentage vuistregel', min: 2, max: 6, step: 0.1, unit: '%',
                        help: 'Alleen voor de vergelijking met de bekende 4%-regel.' }
  };

  const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const getal = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
  const pct = new Intl.NumberFormat('nl-NL', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function geld(v) { return Number.isFinite(v) ? euro.format(Math.round(v)) : 'niet haalbaar'; }
  function kort(v) {
    if (Math.abs(v) >= 1e6) return '€ ' + getal.format(Math.round(v / 1e5) / 10) + ' mln';
    if (Math.abs(v) >= 1e3) return '€ ' + getal.format(Math.round(v / 1e3)) + 'k';
    return '€ ' + getal.format(Math.round(v));
  }
  function jaar(v) { return getal.format(v) + ' jaar'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  let p = laad();

  function laad() {
    try {
      const opgeslagen = JSON.parse(localStorage.getItem(OPSLAG) || '{}');
      const uit = { ...F.DEFAULTS };
      for (const k of Object.keys(uit)) if (Number.isFinite(opgeslagen[k])) uit[k] = opgeslagen[k];
      return uit;
    } catch (e) { return { ...F.DEFAULTS }; }
  }
  function bewaar() { try { localStorage.setItem(OPSLAG, JSON.stringify(p)); } catch (e) { /* privé-modus */ } }

  // ---------- Invoer ----------

  function bouwVelden() {
    document.querySelectorAll('.field').forEach(el => {
      const k = el.dataset.key, d = VELDEN[k];
      const id = 'f-' + k;
      el.innerHTML =
        `<div class="field-head"><label for="${id}">${esc(d.label)}</label>` +
        `<span class="num-wrap">${d.unit === '€' ? '<span class="unit">€</span>' : ''}` +
        `<input id="${id}" type="text" inputmode="decimal" class="num">` +
        `${d.unit !== '€' ? `<span class="unit">${esc(d.unit)}</span>` : ''}</span></div>` +
        `<input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${esc(d.label)}">` +
        (d.help ? `<p class="help">${esc(d.help)}</p>` : '');
      const num = el.querySelector('.num'), schuif = el.querySelector('input[type=range]');
      schuif.addEventListener('input', () => zet(k, Number(schuif.value), 'schuif'));
      num.addEventListener('input', () => {
        const v = leesGetal(num.value);
        if (v != null) zet(k, v, 'getal');
      });
      num.addEventListener('blur', () => toonVeld(k));
    });
  }

  // Accepteert "150.000", "150000", "2,5" en "2.5".
  function leesGetal(s) {
    let t = String(s).replace(/[€%\s]/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    if (t === '' || !/^-?\d*\.?\d+$/.test(t)) return null;
    return Number(t);
  }

  function toonVeld(k) {
    const el = document.querySelector(`.field[data-key="${k}"]`);
    const d = VELDEN[k];
    el.querySelector('.num').value = d.unit === '€' ? getal.format(Math.round(p[k])) : getal.format(p[k]);
    el.querySelector('input[type=range]').value = p[k];
  }

  function zet(k, v, bron) {
    p[k] = Math.max(0, v);
    // Houd de leeftijden logisch, maar zonder het veld waarin je typt te overschrijven.
    if (p.stopleeftijd < p.leeftijd) { p.stopleeftijd = p.leeftijd; if (bron !== 'getal' || k !== 'stopleeftijd') toonVeld('stopleeftijd'); }
    if (p.eindleeftijd <= p.stopleeftijd) { p.eindleeftijd = p.stopleeftijd + 1; toonVeld('eindleeftijd'); }
    if (bron === 'schuif') toonVeld(k);
    else document.querySelector(`.field[data-key="${k}"] input[type=range]`).value = p[k];
    bewaar();
    plan();
  }

  let wacht = false;
  function plan() {
    if (wacht) return;
    wacht = true;
    requestAnimationFrame(() => { wacht = false; render(); });
  }

  // ---------- Uitkomst ----------

  function render() {
    const u = F.bereken(p);
    const stop = p.stopleeftijd;
    const tekort = -u.verschil;
    const status = u.haalbaar
      ? `<p class="status good"><span aria-hidden="true">✓</span> Op deze koers kun je op ${stop} stoppen, met ${geld(u.verschil)} speling.</p>`
      : `<p class="status warn"><span aria-hidden="true">!</span> Op deze koers kom je op ${stop} ${geld(tekort)} tekort.</p>`;

    const vroeg = u.vroegste == null
      ? `Vóór ${F.MAX_LEEFTIJD} lukt het niet met deze inleg.`
      : u.vroegste <= p.leeftijd ? 'Nu al.' : `Op ${u.vroegste} jaar.`;

    const ob = u.opbouw, obTot = ob.overbrugging + ob.aanvulling || 1;
    const grens = Math.min(p.aowLeeftijd, p.pensioenLeeftijd);
    const vl = u.verlof, uitDienst = Math.round(vl.uitDienst * 10) / 10;
    const verlofTekst = vl.uren > 0
      ? `<p class="verlof">Op je ${stop}e heb je ${getal.format(Math.round(vl.uren))} uur IKB-spaarverlof${vl.uren >= vl.max - 0.5 ? ' (het maximum)' : ''}. ` +
        `Dat is ${getal.format(Math.round(vl.uren / p.urenPerWeek))} weken verlof met behoud van salaris: je stopt op ${stop} met werken, maar je vermogen hoeft pas vanaf ${getal.format(uitDienst)} jaar te betalen.</p>`
      : '';

    document.getElementById('uitkomst').innerHTML = `
      <section class="card hero">
        <p class="hero-label">Nodig op je ${stop}e</p>
        <p class="hero-num">${geld(u.nodig)}</p>
        <p class="hero-sub">Verwacht op je ${stop}e: <strong>${geld(u.verwacht)}</strong></p>
        ${status}
        ${verlofTekst}
      </section>

      <div class="tiles">
        <section class="card tile">
          <p class="tile-label">Nodige inleg om op ${stop} te stoppen</p>
          <p class="tile-num">${Number.isFinite(u.nodigeInleg) ? geld(u.nodigeInleg) + '<small> /mnd</small>' : 'niet haalbaar'}</p>
          <p class="tile-sub">Nu ${geld(p.inleg)} per maand</p>
        </section>
        <section class="card tile">
          <p class="tile-label">Vroegst mogelijke stopleeftijd</p>
          <p class="tile-num">${vroeg}</p>
          <p class="tile-sub">Met je huidige inleg</p>
        </section>
        <section class="card tile">
          <p class="tile-label">Reëel rendement</p>
          <p class="tile-num">${pct.format(u.reeel)}</p>
          <p class="tile-sub">Na kosten en inflatie, vóór box 3</p>
        </section>
      </div>

      <section class="card">
        <h2>Waar het geld voor nodig is</h2>
        <div class="split" role="img" aria-label="Overbrugging ${pct.format(ob.overbrugging / obTot)}, aanvulling ${pct.format(ob.aanvulling / obTot)}">
          <span class="seg seg-a" style="flex:${ob.overbrugging}"></span><span class="seg seg-b" style="flex:${ob.aanvulling}"></span>
        </div>
        <dl class="list">
          <div><dt><i class="sw sw-a"></i>Overbrugging ${getal.format(Math.min(uitDienst, grens))}–${getal.format(grens)}: je leeft volledig van je vermogen</dt><dd>${geld(ob.overbrugging)}</dd></div>
          <div><dt><i class="sw sw-b"></i>Aanvulling vanaf ${getal.format(grens)}: het deel dat AOW en pensioen niet dekken</dt><dd>${geld(ob.aanvulling)}</dd></div>
          <div class="sub"><dt>Box 3-belasting komt hier nog bij</dt><dd>${geld(u.nodig - obTot)}</dd></div>
        </dl>
        <p class="note">Ter vergelijking: met de klassieke ${getal.format(p.opnamePct)}%-regel, zonder AOW en pensioen en voor altijd, zou je ${geld(u.vuistregel)} nodig hebben.</p>
      </section>

      <section class="card">
        <h2>Je vermogen door de jaren</h2>
        <div class="legend">
          <span><i class="ln ln-a"></i>Verwacht, met ${geld(p.inleg)} per maand</span>
          <span><i class="ln ln-b"></i>Precies genoeg${Number.isFinite(u.nodigeInleg) ? `, met ${geld(u.nodigeInleg)} per maand` : ''}</span>
        </div>
        <div class="chart" id="grafiek"></div>
        ${u.pad.op != null ? `<p class="status warn"><span aria-hidden="true">!</span> Bij je huidige inleg is je geld op rond je ${u.pad.op}e.</p>` : ''}
        <details class="tabel-wrap"><summary>Als tabel</summary>${tabelPad(u)}</details>
      </section>

      <section class="card">
        <h2>Wat als je eerder of later stopt?</h2>
        ${tabelStop()}
      </section>

      <section class="card">
        <h2>Wat als het rendement tegenvalt?</h2>
        ${tabelRendement()}
      </section>

      <section class="card uitleg">
        <h2>Hoe er gerekend wordt</h2>
        <ul>
          <li>Alles is in euro's van nu. Daarom rekent de calculator met het <em>reële</em> rendement: rendement min kosten, gecorrigeerd voor inflatie. AOW, pensioen en uitgaven groeien zo vanzelf mee met de inflatie.</li>
          <li>Het benodigde vermogen is het bedrag waarmee je geld precies tot je ${p.eindleeftijd}e reikt, als je elk jaar je uitgaven min AOW en pensioen opneemt en box 3 betaalt.</li>
          <li>IKB-spaarverlof neem je op vanaf je stopleeftijd. Je salaris loopt dan door, dus in die periode haal je niets uit je vermogen en leg je ook niets meer in. Opbouw van pensioen en nieuwe IKB-uren tijdens het verlof zijn niet meegeteld.</li>
          <li>Box 3 wordt elk jaar betaald over je vermogen boven de vrijstelling. Opnames uit box 3 zijn verder onbelast, dus je netto uitgaven zijn ook wat je opneemt.</li>
          <li>Het rendement is elk jaar gelijk. In het echt schommelt het, en een slechte beurs vlak na je stoppen weegt zwaar. Kijk daarom ook naar de tabel met lagere rendementen, of houd een buffer aan.</li>
          <li>Niet meegenomen: je huis (overwaarde of aflossen), erfenissen, lijfrente of andere fiscale potjes, en dat je uitgaven met de jaren kunnen veranderen.</li>
        </ul>
      </section>`;

    tekenGrafiek(u);

    // Vaste balk op smalle schermen, zodat je bij het schuiven de uitkomst blijft zien.
    document.getElementById('balk').innerHTML =
      `<span><small>Nodig op ${stop}</small>${kort(u.nodig)}</span>` +
      `<span><small>Verwacht</small>${kort(u.verwacht)}</span>` +
      `<span class="${u.haalbaar ? 'good' : 'warn'}"><small>${u.haalbaar ? 'Speling' : 'Tekort'}</small>${kort(Math.abs(u.verschil))}</span>`;
  }

  function tabelPad(u) {
    const nodig = new Map(u.padNodig.punten.map(x => [x.leeftijd, x.vermogen]));
    const rijen = u.pad.punten.map(x =>
      `<tr${x.leeftijd === p.stopleeftijd ? ' class="hl"' : ''}><td>${x.leeftijd}</td><td>${geld(x.vermogen)}</td><td>${geld(nodig.get(x.leeftijd))}</td><td>${geld((x.leeftijd >= p.stopleeftijd ? F.opnameNa(p, p.stopleeftijd, x.leeftijd) : 0) / 12)}</td></tr>`).join('');
    return `<div class="scroll"><table><thead><tr><th>Leeftijd</th><th>Verwacht</th><th>Precies genoeg</th><th>Opname per maand</th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  function tabelStop() {
    const van = Math.max(p.leeftijd, p.stopleeftijd - 5), tot = Math.min(F.MAX_LEEFTIJD, p.stopleeftijd + 6);
    let rijen = '';
    for (let s = van; s <= tot; s++) {
      const n = F.nodigBijStop(p, s), v = F.vermogenBijStop(p, s), m = F.nodigeInleg(p, s);
      const ok = v >= n;
      rijen += `<tr${s === p.stopleeftijd ? ' class="hl"' : ''}><td>${s}</td><td>${geld(n)}</td><td>${geld(v)}</td>` +
        `<td>${Number.isFinite(m) ? geld(m) : '–'}</td><td class="${ok ? 'good' : 'warn'}">${ok ? '✓ haalbaar' : '✗ tekort'}</td></tr>`;
    }
    return `<div class="scroll"><table><thead><tr><th>Stoppen op</th><th>Nodig</th><th>Verwacht</th><th>Inleg nodig /mnd</th><th></th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  function tabelRendement() {
    const basis = Math.round(p.rendement);
    let rijen = '';
    for (let r = Math.max(0, basis - 3); r <= basis + 2; r++) {
      const q = { ...p, rendement: r };
      const n = F.nodigBijStop(q, p.stopleeftijd), m = F.nodigeInleg(q, p.stopleeftijd), s = F.vroegsteStop(q);
      rijen += `<tr${r === basis ? ' class="hl"' : ''}><td>${r}%</td><td>${geld(n)}</td><td>${Number.isFinite(m) ? geld(m) : '–'}</td><td>${s == null ? `na ${F.MAX_LEEFTIJD}` : s}</td></tr>`;
    }
    return `<div class="scroll"><table><thead><tr><th>Rendement</th><th>Nodig op ${p.stopleeftijd}</th><th>Inleg nodig /mnd</th><th>Vroegst stoppen</th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  // ---------- Grafiek ----------

  function mooiStap(max) {
    const ruw = max / 4, macht = Math.pow(10, Math.floor(Math.log10(ruw || 1)));
    const f = ruw / macht;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * macht;
  }

  function tekenGrafiek(u) {
    const box = document.getElementById('grafiek');
    const W = Math.max(300, box.clientWidth || 600), H = 280;
    const m = { l: 64, r: 12, t: 12, b: 30 };
    const a = u.pad.punten, b = u.padNodig.punten;
    const x0 = p.leeftijd, x1 = p.eindleeftijd;
    const maxV = Math.max(1, ...a.map(d => d.vermogen), ...b.map(d => d.vermogen));
    const stap = mooiStap(maxV), yMax = Math.ceil(maxV / stap) * stap;
    const X = v => m.l + (v - x0) / Math.max(1, x1 - x0) * (W - m.l - m.r);
    const Y = v => m.t + (1 - v / yMax) * (H - m.t - m.b);
    const lijn = pts => pts.map((d, i) => `${i ? 'L' : 'M'}${X(d.leeftijd).toFixed(1)},${Y(d.vermogen).toFixed(1)}`).join('');

    let grid = '';
    for (let v = 0; v <= yMax + 1; v += stap) {
      grid += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>` +
        `<text class="tick" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${kort(v)}</text>`;
    }
    const xStap = (x1 - x0) > 30 ? 10 : 5;
    for (let v = Math.ceil(x0 / xStap) * xStap; v <= x1; v += xStap) {
      grid += `<text class="tick" x="${X(v)}" y="${H - 10}" text-anchor="middle">${v}</text>`;
    }
    const markeer = (leeftijd, tekst) => leeftijd > x0 && leeftijd < x1
      ? `<line class="mark" x1="${X(leeftijd)}" x2="${X(leeftijd)}" y1="${m.t}" y2="${H - m.b}"/><text class="mark-t" x="${X(leeftijd) + 4}" y="${m.t + 10}">${tekst}</text>` : '';
    const vlak = `${lijn(a)}L${X(a[a.length - 1].leeftijd)},${Y(0)}L${X(a[0].leeftijd)},${Y(0)}Z`;

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Verwacht vermogen per leeftijd, van ${x0} tot ${x1}">
      ${grid}
      ${markeer(p.stopleeftijd, 'stop')}
      ${u.verlof.jaren >= 0.5 ? markeer(u.verlof.uitDienst, 'uit dienst') : ''}
      ${markeer(p.aowLeeftijd, 'AOW')}
      <path class="area" d="${vlak}"/>
      <path class="line-b" d="${lijn(b)}"/>
      <path class="line-a" d="${lijn(a)}"/>
      <g class="hover" hidden><line class="cross" y1="${m.t}" y2="${H - m.b}"/><circle class="dot-b" r="4"/><circle class="dot-a" r="5"/></g>
      <rect class="hit" x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/>
    </svg><div class="tip" hidden></div>`;

    const svg = box.querySelector('svg'), g = svg.querySelector('.hover'), tip = box.querySelector('.tip');
    function toon(evt) {
      const r = svg.getBoundingClientRect();
      const px = (evt.clientX - r.left) * (W / r.width);
      const leeftijd = Math.round(x0 + (px - m.l) / (W - m.l - m.r) * (x1 - x0));
      const i = Math.min(a.length - 1, Math.max(0, leeftijd - x0));
      const da = a[i], db = b[i];
      g.hidden = false;
      g.querySelector('.cross').setAttribute('x1', X(da.leeftijd)); g.querySelector('.cross').setAttribute('x2', X(da.leeftijd));
      const ca = g.querySelector('.dot-a'), cb = g.querySelector('.dot-b');
      ca.setAttribute('cx', X(da.leeftijd)); ca.setAttribute('cy', Y(da.vermogen));
      cb.setAttribute('cx', X(db.leeftijd)); cb.setAttribute('cy', Y(db.vermogen));
      tip.hidden = false;
      tip.innerHTML = `<strong>${da.leeftijd} jaar</strong><span><i class="ln ln-a"></i>Verwacht ${geld(da.vermogen)}</span><span><i class="ln ln-b"></i>Precies genoeg ${geld(db.vermogen)}</span>`;
      const left = X(da.leeftijd) / W * r.width;
      tip.style.left = Math.min(r.width - tip.offsetWidth - 4, Math.max(4, left + 12)) + 'px';
    }
    svg.addEventListener('pointermove', toon);
    svg.addEventListener('pointerdown', toon);
    svg.addEventListener('pointerleave', () => { g.hidden = true; tip.hidden = true; });
  }

  // ---------- Start ----------

  bouwVelden();
  Object.keys(VELDEN).forEach(toonVeld);
  document.getElementById('reset').addEventListener('click', () => {
    p = { ...F.DEFAULTS };
    Object.keys(VELDEN).forEach(toonVeld);
    bewaar();
    render();
  });

  // ---------- Invoer als bestand ----------

  const melding = (tekst, fout) => {
    const el = document.getElementById('bestand-melding');
    el.textContent = tekst;
    el.classList.toggle('fout', !!fout);
  };

  // Op iPhone en iPad via het deelmenu (Bewaar in Bestanden, AirDrop, mail); elders als download.
  document.getElementById('opslaan').addEventListener('click', async () => {
    const inhoud = { app: 'fire-calculator', versie: 1, opgeslagen: new Date().toISOString().slice(0, 10), invoer: p };
    const naam = `fire-invoer-${inhoud.opgeslagen}.json`;
    const blob = new Blob([JSON.stringify(inhoud, null, 2)], { type: 'application/json' });
    const aanraak = window.matchMedia('(pointer: coarse)').matches;
    if (aanraak && typeof File === 'function' && navigator.canShare) {
      const bestand = new File([blob], naam, { type: 'application/json' });
      if (navigator.canShare({ files: [bestand] })) {
        try {
          await navigator.share({ files: [bestand] });
          melding('Bewaard als ' + naam + '.');
        } catch (e) {
          if (e.name !== 'AbortError') melding('Opslaan lukte niet.', true);
        }
        return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = naam;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    melding('Opgeslagen als ' + naam + ' (in je downloads).');
  });

  const kiezer = document.getElementById('bestand');
  document.getElementById('inlezen').addEventListener('click', () => kiezer.click());
  kiezer.addEventListener('change', async () => {
    const bestand = kiezer.files[0];
    kiezer.value = '';
    if (!bestand) return;
    try {
      const data = JSON.parse(await bestand.text());
      const invoer = data && typeof data.invoer === 'object' ? data.invoer : data;
      const nieuw = { ...F.DEFAULTS };
      let gevonden = 0;
      for (const k of Object.keys(nieuw)) {
        if (Number.isFinite(invoer[k])) { nieuw[k] = Math.max(0, invoer[k]); gevonden++; }
      }
      if (!gevonden) throw new Error('geen invoer');
      p = nieuw;
      Object.keys(VELDEN).forEach(toonVeld);
      bewaar();
      render();
      melding(`Ingelezen uit ${bestand.name}.` + (gevonden < Object.keys(nieuw).length ? ' Ontbrekende waarden staan op de standaardwaarde.' : ''));
    } catch (e) {
      melding('Dit bestand kan ik niet lezen. Kies een bestand dat je met "Opslaan als bestand" hebt gemaakt.', true);
    }
  });
  let breedte = 0;
  window.addEventListener('resize', () => {
    const w = document.getElementById('grafiek')?.clientWidth;
    if (w && w !== breedte) { breedte = w; plan(); }
  });
  render();
})();
