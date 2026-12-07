// Pagina van de FIRE-calculator: invoervelden, uitkomst, grafiek en tabellen. Rekent met fire.js.
(function () {
  'use strict';
  const F = window.FIRE;
  const OPSLAG = 'fire.invoer';
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const AOW_ALLEEN = 1550, AOW_SAMEN = 1100;

  // Elk veld krijgt een schuif én een getalveld. `max` is de schuifgrens; in het getalveld mag je verder.
  const VELDEN = {
    geboortejaar:     { label: 'Geboortejaar', min: 1940, max: 2008, step: 1, unit: '', jaartal: true },
    geboortemaand:    { label: 'Geboortemaand', keuze: MAANDEN },
    stopleeftijd:     { label: 'Stoppen met werken op', min: 30, max: 75, step: 1, unit: 'jaar',
                        help: 'Met een partner stoppen jullie tegelijk, als jij deze leeftijd hebt.' },
    eindleeftijd:     { label: 'Geld moet reiken tot', min: 70, max: 105, step: 1, unit: 'jaar',
                        help: 'Met een partner: tot de jongste van jullie deze leeftijd heeft. Neem liever wat te ruim: de kans dat je 90 haalt is groter dan je denkt.' },
    partner:          { label: 'Ik heb een partner met wie ik de kosten deel', vink: true,
                        help: 'Reken voor jullie samen: vermogen, inleg en uitgaven zijn van het huishouden, de AOW en het pensioen van jullie allebei tellen mee, de box 3-vrijstelling telt dubbel en jullie stoppen tegelijk. Vul hieronder de gegevens van je partner in.' },
    vermogen:         { label: 'Huidig vermogen', min: 0, max: 2000000, step: 5000, unit: '€',
                        help: 'Beleggingen en spaargeld die je voor later bestemt. Zonder je huis en zonder pensioen.' },
    inleg:            { label: 'Inleg per maand tot je stopt', min: 0, max: 10000, step: 50, unit: '€' },
    eenmalig:         { label: 'Eenmalig bedrag later', min: 0, max: 500000, step: 5000, unit: '€',
                        help: 'Een erfenis, schenking of bonus die je later verwacht. Vul het netto bedrag in, na erf- of schenkbelasting, in euro’s van nu. Het gaat bij je vermogen en wordt belegd zoals de rest. Geld dat je al hebt, tel je op bij je huidige vermogen.' },
    eenmaligLeeftijd: { label: 'Dat krijg je als je bent', min: 30, max: 100, step: 1, unit: 'jaar', toonAls: q => q.eenmalig > 0,
                        help: 'Jouw leeftijd op dat moment. Komt het bedrag na je stopleeftijd, dan heb je bij het stoppen minder nodig. Wel moet je tot dan rondkomen: de app leent niet vooruit op geld dat nog moet komen.' },
    uitgaven:         { label: 'Netto uitgaven per maand na stoppen', min: 500, max: 15000, step: 50, unit: '€',
                        help: 'Van het hele huishouden: alles wat jullie dan uitgeven, ook zorgverzekering, vakanties en vervanging van auto of keuken.' },
    aow:              { label: 'AOW per maand (netto)', min: 0, max: 3000, step: 25, unit: '€',
                        help: 'In 2026 ongeveer € 1.550 alleenstaand en € 1.100 per persoon samenwonend. AOW bouw je op door in Nederland te wonen, niet door te werken.' },
    aowLeeftijd:      { label: 'AOW vanaf', min: 65, max: 72, step: 0.25, unit: 'jaar',
                        help: 'De AOW-leeftijd ligt vast tot en met 2032 (67 jaar en 3 maanden). Ben je na september 1965 geboren, dan staat hij nog niet vast en schat de app hem uit je geboortejaar. Elk jaar in november wordt hij voor 5 jaar later vastgesteld.' },
    pensioenOpgebouwd:  { label: 'Pensioen opgebouwd tot nu (bruto per jaar)', min: 0, max: 100000, step: 500, unit: '€',
                        help: 'Van mijnpensioenoverzicht.nl, alle werkgevers bij elkaar. Vul je dit en het te bereiken pensioen in, dan schat de app je netto pensioen bij je stopleeftijd. Laat beide op € 0 als je het netto maandbedrag liever zelf invult.' },
    pensioenTeBereiken: { label: 'Te bereiken pensioen (bruto per jaar)', min: 0, max: 150000, step: 500, unit: '€',
                        help: 'Ook van mijnpensioenoverzicht.nl: wat je krijgt als je doorwerkt tot je AOW-leeftijd. Stop je eerder, dan rekent de app naar rato van de jaren die je nog werkt.' },
    pensioenBelasting:{ label: 'Belasting op het pensioen', min: 0, max: 50, step: 1, unit: '%', toonAls: q => (q.pensioenOpgebouwd > 0 || q.pensioenTeBereiken > 0) || (q.partner && (q.pensioenOpgebouwd2 > 0 || q.pensioenTeBereiken2 > 0)),
                        help: 'Inkomstenbelasting en premies over het pensioen, als percentage van het bruto bedrag. Na je AOW-leeftijd is dat bij een gemiddeld pensioen zo’n 20 à 30%.' },
    pensioen:         { label: 'Werkgeverspensioen per maand (netto)', min: 0, max: 6000, step: 25, unit: '€', toonAls: q => !(q.pensioenOpgebouwd > 0 || q.pensioenTeBereiken > 0),
                        help: 'Kijk op mijnpensioenoverzicht.nl. Let op: als je eerder stopt, bouw je daarna geen pensioen meer op.' },
    pensioenLeeftijd: { label: 'Pensioen vanaf', min: 55, max: 72, step: 0.25, unit: 'jaar' },
    rendement:        { label: 'Nominaal rendement per jaar', min: 0, max: 12, step: 0.1, unit: '%',
                        help: 'Gemiddeld, vóór inflatie en kosten. Een wereldwijd aandelenfonds deed historisch zo’n 6 à 7%.' },
    inflatie:         { label: 'Inflatie per jaar', min: 0, max: 8, step: 0.1, unit: '%',
                        help: 'De uitkomst hangt af van het reële rendement: rendement min kosten, na inflatie. Dat zie je rechts bij de uitkomst.' },
    kosten:           { label: 'Beleggingskosten per jaar', min: 0, max: 3, step: 0.05, unit: '%' },
    box3:             { label: 'Box 3-belasting per jaar', min: 0, max: 4, step: 0.01, unit: '%',
                        help: 'Als percentage van je vermogen boven de vrijstelling. 2,16% = 36% over een forfaitair rendement van 6%. Vanaf 2028 wil het kabinet belasten over het werkelijke rendement.' },
    vrijstelling:     { label: 'Vrijstelling box 3', min: 0, max: 150000, step: 1000, unit: '€',
                        help: 'Per persoon. Met een partner telt de app hem dubbel.' },
    ikbSaldo:         { label: 'Spaarverlof dat je nu hebt', min: 0, max: 3600, step: 10, unit: 'uur',
                        help: 'Je huidige saldo IKB-spaarverlof; dat zie je in P-Direkt. Werk je niet bij het Rijk, zet dan alles hier op 0.' },
    ikbPerJaar:       { label: 'IKB-uren per jaar', min: 0, max: 400, step: 1, unit: 'uur',
                        help: 'Geboren in 1973 t/m 1977: 64 + 30 extra = 94 IKB-uren per jaar tot de AOW, anders 64. Zet op 0 als je geen IKB hebt.' },
    ikbExtra:         { label: 'Compensatie-/overwerkuren per jaar', min: 0, max: 100, step: 1, unit: 'uur',
                        help: 'Uren die je elk jaar extra aan je spaarverlof toevoegt, bijvoorbeeld 32 uur compensatie voor overwerk.' },
    urenPerWeek:      { label: 'Contracturen per week', min: 1, max: 40, step: 1, unit: 'uur',
                        help: 'Je kunt maximaal 3.600 uur sparen bij 36 uur per week, naar rato bij deeltijd. Een week verlof kost je contracturen.' },
    geboortejaar2:    { label: 'Geboortejaar', min: 1940, max: 2008, step: 1, unit: '', jaartal: true },
    geboortemaand2:   { label: 'Geboortemaand', keuze: MAANDEN },
    aow2:             { label: 'AOW per maand (netto)', min: 0, max: 3000, step: 25, unit: '€',
                        help: 'Samenwonend ongeveer € 1.100 netto per persoon (2026).' },
    aowLeeftijd2:     { label: 'AOW vanaf', min: 65, max: 72, step: 0.25, unit: 'jaar' },
    pensioenOpgebouwd2: { label: 'Pensioen opgebouwd tot nu (bruto per jaar)', min: 0, max: 100000, step: 500, unit: '€',
                        help: 'Van mijnpensioenoverzicht.nl van je partner. Laat beide op € 0 als je het netto maandbedrag liever zelf invult, of als je partner geen pensioen opbouwt.' },
    pensioenTeBereiken2:{ label: 'Te bereiken pensioen (bruto per jaar)', min: 0, max: 150000, step: 500, unit: '€' },
    pensioen2:        { label: 'Pensioen per maand (netto)', min: 0, max: 6000, step: 25, unit: '€', toonAls: q => !(q.pensioenOpgebouwd2 > 0 || q.pensioenTeBereiken2 > 0),
                        help: 'Laat op € 0 staan als je partner geen pensioen opbouwt.' },
    pensioenLeeftijd2:{ label: 'Pensioen vanaf', min: 55, max: 72, step: 0.25, unit: 'jaar', toonAls: q => q.pensioen2 > 0 || (q.pensioenOpgebouwd2 > 0 || q.pensioenTeBereiken2 > 0) },
    ikbSaldo2:        { label: 'Spaarverlof nu', min: 0, max: 3600, step: 10, unit: 'uur',
                        help: 'Alleen als je partner bij het Rijk werkt; anders alles hieronder op 0.' },
    ikbPerJaar2:      { label: 'IKB-uren per jaar', min: 0, max: 400, step: 1, unit: 'uur' },
    ikbExtra2:        { label: 'Compensatie-/overwerkuren per jaar', min: 0, max: 100, step: 1, unit: 'uur' },
    urenPerWeek2:     { label: 'Contracturen per week', min: 1, max: 40, step: 1, unit: 'uur' },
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
  let c; // p met de afgeleide leeftijden van vandaag (zie F.opDatum)

  function vandaag() {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1];
  }

  // Neemt de bekende getallen over uit opgeslagen invoer. Oude versies bewaarden een leeftijd in plaats van
  // een geboortedatum: die wordt omgezet. Geeft [invoer, aantal gevonden waarden].
  function uitOpgeslagen(o) {
    const uit = { ...F.DEFAULTS };
    let gevonden = 0;
    if (o && Number.isFinite(o.leeftijd) && !Number.isFinite(o.geboortejaar)) {
      const [jaar, maand] = vandaag();
      uit.geboortejaar = jaar - o.leeftijd - 1;
      uit.geboortemaand = maand;
      gevonden++;
    }
    for (const k of Object.keys(uit)) {
      if (o && Number.isFinite(o[k])) { uit[k] = Math.max(0, o[k]); gevonden++; }
    }
    // Ontbreekt wat uit het geboortejaar volgt, leid het daar dan uit af.
    const heeft = k => o && Number.isFinite(o[k]);
    if (!heeft('ikbPerJaar')) uit.ikbPerJaar = F.ikbUrenVoor(uit.geboortejaar);
    if (!heeft('aowLeeftijd')) uit.aowLeeftijd = F.aowSchatting(uit.geboortejaar);
    if (!heeft('aowLeeftijd2')) uit.aowLeeftijd2 = F.aowSchatting(uit.geboortejaar2);
    return [uit, gevonden];
  }

  function laad() {
    try { return uitOpgeslagen(JSON.parse(localStorage.getItem(OPSLAG) || '{}'))[0]; }
    catch (e) { return { ...F.DEFAULTS }; }
  }
  function bewaar() { try { localStorage.setItem(OPSLAG, JSON.stringify(p)); } catch (e) { /* privé-modus */ } }

  // ---------- Invoer ----------

  function bouwVelden() {
    document.querySelectorAll('.field').forEach(el => {
      const k = el.dataset.key, d = VELDEN[k];
      if (!d) { el.remove(); return; } // veld uit een andere versie van de pagina
      const id = 'f-' + k;
      if (d.keuze) {
        el.innerHTML = `<div class="field-head"><label for="${id}">${esc(d.label)}</label>` +
          `<select id="${id}" class="keuze">${d.keuze.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></div>`;
        el.querySelector('select').addEventListener('change', e => zet(k, Number(e.target.value), 'keuze'));
        return;
      }
      if (d.vink) {
        const uitleg = d.help
          ? `<button type="button" class="info" aria-label="Uitleg bij ${esc(d.label)}" aria-describedby="uitleg-${k}">i</button>` +
            `<span class="uitleg" id="uitleg-${k}" role="tooltip">${esc(d.help)}</span>`
          : '';
        el.innerHTML = `<div class="field-head vink-head"><span class="label-wrap"><label class="vink"><input type="checkbox" id="${id}"> ${esc(d.label)}</label>${uitleg}</span></div>`;
        el.querySelector('input').addEventListener('change', e => zet(k, e.target.checked ? 1 : 0, 'keuze'));
        return;
      }
      const info = d.help
        ? `<button type="button" class="info" aria-label="Uitleg bij ${esc(d.label)}" aria-describedby="uitleg-${k}">i</button>` +
          `<span class="uitleg" id="uitleg-${k}" role="tooltip">${esc(d.help)}</span>`
        : '';
      el.innerHTML =
        `<div class="field-head"><span class="label-wrap"><label for="${id}">${esc(d.label)}</label>${info}</span>` +
        `<span class="num-wrap">${d.unit === '€' ? '<span class="unit">€</span>' : ''}` +
        `<input id="${id}" type="text" inputmode="decimal" class="num">` +
        `${d.unit !== '€' ? `<span class="unit">${esc(d.unit)}</span>` : ''}</span></div>` +
        `<input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${esc(d.label)}">`;
      const num = el.querySelector('.num'), schuif = el.querySelector('input[type=range]');
      schuif.addEventListener('input', () => zet(k, Number(schuif.value), 'schuif'));
      num.addEventListener('input', () => {
        const v = leesGetal(num.value);
        if (v != null) zet(k, v, 'getal');
      });
      num.addEventListener('blur', () => toonVeld(k));
    });
  }

  // Uitleg bij een veld: met de muis erboven (zie CSS), of tikken op de i (aanraakscherm). Tik ernaast of Esc sluit hem.
  document.addEventListener('click', e => {
    const knop = e.target.closest('.info');
    document.querySelectorAll('.label-wrap.open').forEach(w => { if (!knop || w !== knop.parentElement) w.classList.remove('open'); });
    if (knop) knop.parentElement.classList.toggle('open');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.label-wrap.open').forEach(w => w.classList.remove('open'));
  });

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
    if (!el) return;
    const d = VELDEN[k];
    if (d.keuze) { el.querySelector('select').value = String(Math.min(12, Math.max(1, Math.round(p[k])))); return; }
    if (d.vink) { el.querySelector('input').checked = !!p[k]; return; }
    el.querySelector('.num').value = d.jaartal ? String(Math.round(p[k])) : d.unit === '€' ? getal.format(Math.round(p[k])) : getal.format(p[k]);
    el.querySelector('input[type=range]').value = p[k];
  }

  // Waarden die uit het geboortejaar volgen (IKB-uren, AOW-leeftijd) en de AOW bij samenwonen schuiven mee,
  // maar alleen zolang je ze zelf niet hebt veranderd.
  function volg(k, oud) {
    const mee = (veld, was, wordt) => { if (p[veld] === was && was !== wordt) { p[veld] = wordt; toonVeld(veld); } };
    if (k === 'geboortejaar') {
      mee('ikbPerJaar', F.ikbUrenVoor(oud), F.ikbUrenVoor(p.geboortejaar));
      mee('aowLeeftijd', F.aowSchatting(oud), F.aowSchatting(p.geboortejaar));
    }
    if (k === 'geboortejaar2') mee('aowLeeftijd2', F.aowSchatting(oud), F.aowSchatting(p.geboortejaar2));
    if (k === 'partner') mee('aow', p.partner ? AOW_ALLEEN : AOW_SAMEN, p.partner ? AOW_SAMEN : AOW_ALLEEN);
  }

  function zet(k, v, bron) {
    const oud = p[k];
    p[k] = Math.max(0, v);
    volg(k, oud);
    // Houd de leeftijden logisch, maar zonder het veld waarin je typt te overschrijven.
    const nu = F.opDatum(p, ...vandaag()).leeftijd;
    if (p.stopleeftijd < nu && k !== 'geboortejaar') { p.stopleeftijd = nu; if (bron !== 'getal' || k !== 'stopleeftijd') toonVeld('stopleeftijd'); }
    if (p.eindleeftijd <= p.stopleeftijd) { p.eindleeftijd = p.stopleeftijd + 1; toonVeld('eindleeftijd'); }
    if (bron === 'schuif' || bron === 'tegel') toonVeld(k);
    else if (bron === 'getal') document.querySelector(`.field[data-key="${k}"] input[type=range]`).value = p[k];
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

  // Toont of verbergt velden die van andere keuzes afhangen.
  function zichtbaarheid() {
    const kaart = document.getElementById('partner-kaart');
    if (kaart) kaart.hidden = !p.partner;
    for (const [k, d] of Object.entries(VELDEN)) {
      if (!d.toonAls) continue;
      const el = document.querySelector(`.field[data-key="${k}"]`);
      if (el) el.hidden = !d.toonAls(p);
    }
    const info = (id, tekst) => { const el = document.getElementById(id); if (el) el.textContent = tekst; };
    // Met een partner spreekt de invoer van "jullie": wat jullie samen hebben, inleggen en uitgeven.
    const w = (alleen, samen) => p.partner ? samen : alleen;
    const kop = (fase, tekst) => { const h = document.querySelector(`.groep[data-fase="${fase}"] h2`); if (h) h.textContent = tekst; };
    kop('werk', w('Tot je stopt', 'Tot jullie stoppen'));
    kop('verlof', w('Spaarverlof', 'Jouw spaarverlof'));
    kop('overbrugging', w('Leven van je vermogen', 'Leven van jullie vermogen'));
    kop('aow', w('AOW en pensioen', 'Jouw AOW en pensioen'));
    const label = (k, tekst) => { const l = document.querySelector(`.field[data-key="${k}"] label`); if (l) l.textContent = tekst; };
    label('vermogen', w('Huidig vermogen', 'Jullie vermogen nu'));
    label('inleg', w('Inleg per maand tot je stopt', 'Jullie inleg per maand tot jullie stoppen'));
    label('uitgaven', w('Netto uitgaven per maand na stoppen', 'Jullie netto uitgaven per maand na stoppen'));
    label('stopleeftijd', w('Stoppen met werken op', 'Samen stoppen; jij bent dan'));
    label('aow', w('AOW per maand (netto)', 'Jouw AOW per maand (netto)'));
    label('pensioen', w('Werkgeverspensioen per maand (netto)', 'Jouw pensioen per maand (netto)'));
    info('leeftijd-1', `Je bent nu ${c.leeftijd}.`);
    const geschat = (wie, id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const v = F.pensioenSchatting(c, c.stopleeftijd, wie);
      el.hidden = v == null;
      if (v != null) el.textContent = `Geschat netto pensioen als ${c.partner ? `jullie stoppen als jij ${c.stopleeftijd} bent` : `je stopt op ${c.stopleeftijd}`}: ${geld(v)} per maand.`;
    };
    geschat(1, 'pensioen-info');
    geschat(2, 'pensioen-info-2');
    info('leeftijd-2', `Je partner is nu ${c.leeftijd + c.verschil2}, en ${c.stopleeftijd + c.verschil2} als jullie stoppen.`);
  }

  const een = x => Math.round(x * 10) / 10;

  function render() {
    c = F.opDatum(p, ...vandaag());
    zichtbaarheid();
    const u = F.bereken(c);
    const stop = c.stopleeftijd;
    const w = (alleen, samen) => c.partner ? samen : alleen;
    // AOW (en pensioen) van jullie samen, in jouw leeftijd.
    let samenTekst = '';
    if (c.partner && c.aow > 0 && c.aow2 > 0) {
      const jij = c.aowLeeftijd, partner = c.aowLeeftijd2 - c.verschil2;
      const later = Math.max(jij, partner), eerder = Math.min(jij, partner);
      const pensioen = u.pensioen + u.pensioen2;
      samenTekst = `<div class="samen">
          <p><strong>AOW samen: ${geld(c.aow + c.aow2)} per maand</strong>, zodra jullie allebei de AOW-leeftijd hebben: als jij ${getal.format(later)} bent.</p>` +
        (later - eerder >= 0.25
          ? `<p>Tussen ${getal.format(eerder)} en ${getal.format(later)} (jouw leeftijd) is er alleen AOW voor ${jij <= partner ? 'jou' : 'je partner'}: ${geld(jij <= partner ? c.aow : c.aow2)}.</p>` : '') +
        (pensioen > 0 ? `<p>Met jullie pensioenen erbij komt er samen ${geld(c.aow + c.aow2 + pensioen)} per maand binnen.</p>` : '') +
        `</div>`;
    }

    const ob = u.opbouw, obTot = ob.overbrugging + ob.aanvulling || 1;
    const grens = Math.round(u.eersteInkomen * 10) / 10;
    const uitDienst = een(Math.min(...u.verlof.map(x => x.uitDienst)));
    bouwUitkomst();
    zetHtml('afdruk-kop', afdrukKop(u));
    tekenTegels(u);
    zetHtml('paneel-grafiek', `
      <section class="card">
        <h2>${w('Je vermogen', 'Jullie vermogen')} door de jaren</h2>
        <div class="legend">
          <span><i class="ln ln-a"></i>Verwacht, met ${geld(c.inleg)} per maand</span>
          <span><i class="ln ln-b"></i>Precies genoeg${Number.isFinite(u.nodigeInleg) ? `, met ${geld(u.nodigeInleg)} per maand` : ''}</span>
        </div>
        <div class="chart" id="grafiek"></div>
        ${u.pad.op != null ? `<p class="status warn"><span aria-hidden="true">!</span> ${w(`Bij je huidige inleg is je geld op rond je ${u.pad.op}e.`, `Bij jullie huidige inleg is jullie geld op als jij ongeveer ${u.pad.op} bent.`)}</p>` : ''}
        <details class="tabel-wrap"><summary>Als tabel</summary>${tabelPad(u)}</details>
      </section>

      <section class="card">
        <h2>${w('Wat als je eerder of later stopt?', 'Wat als jullie eerder of later stoppen?')}</h2>
        ${tabelStop()}
      </section>

      <section class="card">
        <h2>Wat als het rendement tegenvalt?</h2>
        ${tabelRendement()}
      </section>`);
    zetHtml('paneel-uitleg', `
      <section class="card">
        <h2>Waar het geld voor nodig is</h2>
        <div class="split" role="img" aria-label="Overbrugging ${pct.format(ob.overbrugging / obTot)}, aanvulling ${pct.format(ob.aanvulling / obTot)}">
          <span class="seg seg-a" style="flex:${ob.overbrugging}"></span><span class="seg seg-b" style="flex:${ob.aanvulling}"></span>
        </div>
        <dl class="list">
          <div><dt><i class="sw sw-a"></i>Overbrugging ${getal.format(Math.min(uitDienst, grens))}–${getal.format(grens)}: ${c.partner ? 'jullie leven van jullie' : 'je leeft van je'} vermogen</dt><dd>${geld(ob.overbrugging)}</dd></div>
          <div><dt><i class="sw sw-b"></i>Aanvulling vanaf ${getal.format(grens)}: het deel dat AOW en pensioen${c.partner ? ' van jullie samen' : ''} niet dekken</dt><dd>${geld(ob.aanvulling)}</dd></div>
          ${ob.eenmalig > 0 ? `<div><dt>Eenmalig bedrag op je ${Math.round(c.eenmaligLeeftijd)}e: telt nu mee voor</dt><dd>−${geld(ob.eenmalig)}</dd></div>` : ''}
          <div class="sub"><dt>${ob.eenmalig > 0 ? 'Box 3-belasting, en genoeg om rond te komen tot het bedrag binnenkomt' : 'Box 3-belasting komt hier nog bij'}</dt><dd>${geld(u.nodig - obTot + ob.eenmalig)}</dd></div>
        </dl>
        ${samenTekst}
        <p class="note">Ter vergelijking: met de klassieke ${getal.format(c.opnamePct)}%-regel, zonder AOW en pensioen en voor altijd, zou${w(' je', 'den jullie')} ${geld(u.vuistregel)} nodig hebben.</p>
      </section>

      <section class="card werkwijze">
        <h2>Hoe er gerekend wordt</h2>
        <ul>
          <li>Alles is in euro's van nu. Daarom rekent de calculator met het <em>reële</em> rendement: rendement min kosten, gecorrigeerd voor inflatie. AOW, pensioen en uitgaven groeien zo vanzelf mee met de inflatie.</li>
          <li>Leeftijden in de uitkomst, de grafiek en de tabellen zijn jouw leeftijd${c.partner ? '; jullie stoppen tegelijk' : ''}.</li>
          <li>Het benodigde vermogen is het bedrag waarmee het geld precies reikt tot ${c.partner ? `de jongste van jullie ${c.eindleeftijd} is (jij bent dan ${u.horizon})` : `je ${c.eindleeftijd}e`}, als je elk jaar de uitgaven min AOW en pensioen opneemt en box 3 betaalt.</li>
          <li>IKB-spaarverlof neem je op vanaf de stopleeftijd. Het salaris loopt dan door, dus in die periode haal je niets uit je vermogen en leg je ook niets meer in.${c.partner ? ' Met een partner dekt ieder salaris de helft van de uitgaven.' : ''} Opbouw van pensioen en nieuwe IKB-uren tijdens het verlof zijn niet meegeteld.</li>${c.partner ? `
          <li>De app rekent alsof jullie allebei tot de eindleeftijd leven. Overlijdt een van jullie eerder, dan vallen diens AOW en pensioen weg, maar dalen ook de uitgaven en komt er vaak een nabestaandenpensioen.</li>` : ''}
          <li>Box 3 wordt elk jaar betaald over je vermogen boven de vrijstelling. Opnames uit box 3 zijn verder onbelast, dus je netto uitgaven zijn ook wat je opneemt.</li>
          <li>Het rendement is elk jaar gelijk. In het echt schommelt het, en een slechte beurs vlak na je stoppen weegt zwaar. Kijk daarom ook naar de tabel met lagere rendementen, of houd een buffer aan.</li>
          ${c.eenmalig > 0 ? `<li>Het eenmalige bedrag van ${geld(c.eenmalig)} komt aan het begin van het jaar waarin jij ${Math.max(c.leeftijd, Math.round(c.eenmaligLeeftijd))} bent bij het vermogen en wordt daarna belegd. ${Math.round(c.eenmaligLeeftijd) > c.stopleeftijd ? 'Omdat het na het stoppen komt, verlaagt het wat je bij het stoppen nodig hebt; tot het binnenkomt moet je vermogen het wel redden.' : 'Omdat het vóór of op het stoppen komt, zit het in je verwachte vermogen.'}</li>` : ''}
          <li>Niet meegenomen: je huis (overwaarde of aflossen), ${c.eenmalig > 0 ? '' : 'erfenissen, '}lijfrente of andere fiscale potjes, en dat je uitgaven met de jaren kunnen veranderen.</li>
        </ul>
      </section>`);
    zetHtml('afdruk-bijlage', afdrukBijlage(u));

    tekenGrafiek(u);
    tekenLevenslijn(u);

    // Vaste balk op smalle schermen, zodat je bij het schuiven de uitkomst blijft zien.
    const balk = document.getElementById('balk');
    if (balk) balk.innerHTML =
      `<span><small>Nodig op ${stop}</small>${kort(u.nodig)}</span>` +
      `<span><small>Verwacht</small>${kort(u.verwacht)}</span>` +
      `<span class="${u.haalbaar ? 'good' : 'warn'}"><small>${u.haalbaar ? 'Speling' : 'Tekort'}</small>${kort(Math.abs(u.verschil))}</span>`;
  }

  // ---------- Uitkomst: tabs met tegels ----------

  // Drie tabbladen. De opbouw staat er één keer; daarna wordt alleen de inhoud bijgewerkt,
  // zodat een schuif in een tegel die je vasthebt niet onder je vinger verdwijnt.
  const TABS = [
    { id: 'overzicht', naam: 'Overzicht' },
    { id: 'grafiek', naam: 'Door de jaren' },
    { id: 'uitleg', naam: 'Opbouw en uitleg' }
  ];
  // Schuiven in de tegels: dezelfde invoer als links, alleen dichter bij de uitkomst.
  const TEGELSCHUIVEN = {
    stopleeftijd: v => v + ' jaar',
    inleg: v => geld(v),
    ikbExtra: v => getal.format(v) + ' uur',
    uitgaven: v => geld(v),
    pensioen: v => geld(v)
  };
  let tabNu = (() => { try { return localStorage.getItem('fire.tab') || 'overzicht'; } catch (e) { return 'overzicht'; } })();
  if (!TABS.some(t => t.id === tabNu)) tabNu = 'overzicht';
  let donutKeuze = null; // het deel van de donut dat je aanwijst

  const zetHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

  function tegelSchuif(k) {
    const d = VELDEN[k];
    return `<div class="tegel-schuif" data-schuif="${k}"><label for="t-${k}">${esc(d.label)}<output id="to-${k}"></output></label>` +
      `<input type="range" id="t-${k}" data-tegel="${k}" min="${d.min}" max="${d.max}" step="${d.step}"></div>`;
  }

  function bouwUitkomst() {
    const box = document.getElementById('uitkomst');
    if (box.dataset.gebouwd) return;
    box.dataset.gebouwd = '1';
    box.innerHTML = `
      <div id="afdruk-kop"></div>
      <div class="tabs" role="tablist" aria-label="Uitkomst">${TABS.map(t =>
        `<button type="button" role="tab" id="tab-${t.id}" aria-controls="paneel-${t.id}">${t.naam}</button>`).join('')}</div>
      <section class="paneel tegels" role="tabpanel" id="paneel-overzicht" aria-labelledby="tab-overzicht">
        <section class="tegel oordeel" id="t-oordeel" aria-live="polite"></section>
        <section class="tegel" data-fase="werk"><div class="tegel-kop"><h2>Werken</h2><span class="wanneer" id="w-werk"></span></div>
          <div id="t-werk"></div><div class="tegel-onder">${tegelSchuif('stopleeftijd')}${tegelSchuif('inleg')}</div></section>
        <section class="tegel" data-fase="verlof"><div class="tegel-kop"><h2>Spaarverlof</h2><span class="wanneer" id="w-verlof"></span></div>
          <div id="t-verlof"></div><div class="tegel-onder">${tegelSchuif('ikbExtra')}</div></section>
        <section class="tegel" data-fase="overbrugging"><div class="tegel-kop"><h2 id="h-overbrugging">Leven van je vermogen</h2><span class="wanneer" id="w-overbrugging"></span></div>
          <div id="t-overbrugging"></div><div class="tegel-onder">${tegelSchuif('uitgaven')}</div></section>
        <section class="tegel" data-fase="aow"><div class="tegel-kop"><h2 id="h-aow">AOW en pensioen</h2><span class="wanneer" id="w-aow"></span></div>
          <div id="t-aow"></div><div class="tegel-onder">${tegelSchuif('pensioen')}</div></section>
      </section>
      <section class="paneel" role="tabpanel" id="paneel-grafiek" aria-labelledby="tab-grafiek"></section>
      <section class="paneel" role="tabpanel" id="paneel-uitleg" aria-labelledby="tab-uitleg"></section>
      <div id="afdruk-bijlage"></div>`;

    const knoppen = [...box.querySelectorAll('[role=tab]')];
    const kies = (id, focus) => {
      tabNu = id;
      try { localStorage.setItem('fire.tab', id); } catch (e) { /* privé-modus */ }
      toonTab();
      if (focus) document.getElementById('tab-' + id).focus();
      if (id === 'grafiek') plan(); // de grafiek rekent met de breedte die hij nu pas krijgt
    };
    knoppen.forEach((k, i) => {
      k.addEventListener('click', () => kies(TABS[i].id));
      k.addEventListener('keydown', e => {
        const stap = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (stap) { e.preventDefault(); kies(TABS[(i + stap + TABS.length) % TABS.length].id, true); }
        if (e.key === 'Home') { e.preventDefault(); kies(TABS[0].id, true); }
        if (e.key === 'End') { e.preventDefault(); kies(TABS[TABS.length - 1].id, true); }
      });
    });
    box.addEventListener('input', e => {
      const k = e.target.dataset.tegel;
      if (k) zet(k, Number(e.target.value), 'tegel');
    });
    // Donut: aanwijzen met de muis, aantikken op iPhone en iPad, of met Tab naar een regel van de legenda.
    const aow = document.getElementById('t-aow');
    const wijs = k => { if (donutKeuze !== k) { donutKeuze = k; plan(); } };
    aow.addEventListener('pointerover', e => { const el = e.target.closest('[data-deel]'); if (el && e.pointerType === 'mouse') wijs(el.dataset.deel); });
    aow.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') wijs(null); });
    aow.addEventListener('click', e => { const el = e.target.closest('[data-deel]'); wijs(el && donutKeuze !== el.dataset.deel ? el.dataset.deel : null); });
    aow.addEventListener('keydown', e => {
      const el = e.target.closest('[data-deel]');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); wijs(donutKeuze !== el.dataset.deel ? el.dataset.deel : null); }
    });
    toonTab();
  }

  function toonTab() {
    TABS.forEach(t => {
      const knop = document.getElementById('tab-' + t.id), aan = t.id === tabNu;
      knop.setAttribute('aria-selected', String(aan));
      knop.tabIndex = aan ? 0 : -1;
      document.getElementById('paneel-' + t.id).hidden = !aan;
    });
  }

  function tekenTegels(u) {
    const stop = c.stopleeftijd, w = (alleen, samen) => c.partner ? samen : alleen;
    const verlofEind = Math.max(stop, ...u.verlof.map(x => x.uitDienst));
    const aowStart = Math.min(u.horizon, Math.max(verlofEind, u.eersteInkomen));
    const ob = u.opbouw;
    const cijfer = v => `<span class="cijfer">${v}</span>`;

    // Oordeel
    const vroeg = u.vroegste == null ? '–' : u.vroegste <= c.leeftijd ? 'nu' : String(u.vroegste);
    const zin = (c.partner
      ? `Als jullie stoppen, jij op ${stop} en je partner op ${stop + c.verschil2}, hebben jullie samen ${cijfer(geld(u.nodig))} nodig. `
      : `Op je ${stop}e heb je ${cijfer(geld(u.nodig))} nodig. `) +
      (u.haalbaar ? `Dat ${w('haal je', 'halen jullie')}, met ${cijfer(geld(u.verschil))} over.` : `${w('Je komt', 'Jullie komen')} ${cijfer(geld(-u.verschil))} tekort.`);
    zetHtml('t-oordeel', `
      <p class="oordeel-zin">${zin}</p>
      <div class="vroegst"><p class="groot">${vroeg}</p><p class="tegel-tekst">${u.vroegste == null ? `niet vóór ${F.MAX_LEEFTIJD}` : w('vroegst stoppen', 'vroegst samen stoppen')}</p></div>
      <div class="lat" role="img" aria-label="Verwacht ${geld(u.verwacht)} van de nodige ${geld(u.nodig)}">
        <div class="lat-balk"><div class="lat-vol" style="width:${Math.min(100, u.verwacht / Math.max(1, u.nodig, u.verwacht) * 100)}%"></div></div>
        <div class="lat-onder"><span>Verwacht <b>${geld(u.verwacht)}</b></span>${u.haalbaar
          ? `<span class="plus">Over <b>${geld(u.verschil)}</b></span>` : `<span class="min">Tekort <b>${geld(-u.verschil)}</b></span>`}</div>
      </div>`);

    // Werken
    zetHtml('w-werk', `${c.leeftijd}–${stop} jaar`);
    zetHtml('t-werk', `<p class="groot">${geld(u.verwacht)}</p><p class="tegel-tekst">${w('je verwachte vermogen', 'jullie verwachte vermogen')} op ${w(`je ${stop}e`, `jouw ${stop}e`)}. ` +
      (u.haalbaar ? 'Genoeg om te stoppen.' : Number.isFinite(u.nodigeInleg)
        ? `Om het te halen is ${cijfer(geld(u.nodigeInleg))} per maand inleg nodig.` : 'Met meer inleg alleen lukt het niet.') + `</p>`);

    // Spaarverlof (van jou, en van je partner als die het heeft)
    const ik = u.verlof[0], ander = u.verlof[1];
    const weken = x => Math.round(x.uren / ((x.wie === 2 ? c.urenPerWeek2 : c.urenPerWeek) || 36));
    const heeftIkb = ik.uren > 0 || (ander && ander.uren > 0);
    document.querySelector('[data-schuif="ikbExtra"]').hidden = !(c.ikbPerJaar > 0 || c.ikbSaldo > 0);
    zetHtml('w-verlof', ik.jaren > 0 ? `${stop}–${getal.format(een(ik.uitDienst))} jaar` : 'geen');
    zetHtml('t-verlof', heeftIkb
      ? `<p class="groot">${getal.format(weken(ik))} weken</p><p class="tegel-tekst">${w('met doorbetaald salaris. Je vermogen hoeft pas daarna te betalen.',
          'jouw verlof met doorbetaald salaris.' + (ander && ander.uren > 0 ? ` Je partner heeft ${cijfer(getal.format(weken(ander)) + ' weken')}.` : '') + ' Zolang een van jullie met verlof is, dekt dat de helft van de uitgaven.')}</p>
        <div class="maat"><div class="maat-balk"><span style="flex-grow:${ik.uren};background:var(--verlof)"></span><span style="flex-grow:${Math.max(0, ik.max - ik.uren)}"></span></div>
        <div class="maat-onder"><span>${cijfer(getal.format(Math.round(ik.uren)))} uur gespaard</span><span>maximaal ${cijfer(getal.format(Math.round(ik.max)))}</span></div></div>`
      : `<p class="groot">Geen</p><p class="tegel-tekst">Werk je bij het Rijk, vul dan links bij Spaarverlof je IKB-uren in.</p>`);

    // Leven van je vermogen
    zetHtml('h-overbrugging', w('Leven van je vermogen', 'Leven van jullie vermogen'));
    zetHtml('w-overbrugging', aowStart > verlofEind ? `${getal.format(een(verlofEind))}–${getal.format(een(aowStart))} jaar` : 'niet nodig');
    zetHtml('t-overbrugging', `<p class="groot">${geld(ob.overbrugging)}</p><p class="tegel-tekst">om ${cijfer(getal.format(een(Math.max(0, aowStart - verlofEind))))} jaar te overbruggen tot AOW en pensioen.` +
      (ob.eenmalig > 0 ? ` Het eenmalige bedrag op ${w('je', 'jouw')} ${Math.round(c.eenmaligLeeftijd)}e scheelt ${cijfer(geld(ob.eenmalig))}.` : '') + `</p>
      <div class="maat"><div class="maat-balk"><span style="flex-grow:${ob.overbrugging};background:var(--overbrugging)"></span><span style="flex-grow:${ob.aanvulling};background:var(--aow-zacht)"></span></div>
      <div class="maat-onder"><span>overbrugging</span><span>daarna aanvulling ${cijfer(geld(ob.aanvulling))}</span></div></div>`);

    // AOW en pensioen: hoe je maandelijkse uitgaven straks gedekt worden
    const aowSom = c.aow + (c.partner ? c.aow2 : 0), pensSom = u.pensioen + (c.partner ? u.pensioen2 : 0);
    const totaal = Math.max(1, c.uitgaven);
    const delen = [
      { k: 'aow', naam: 'AOW', bedrag: Math.min(aowSom, totaal), kleur: 'var(--aow)' },
      { k: 'pensioen', naam: 'Pensioen', bedrag: Math.max(0, Math.min(totaal, aowSom + pensSom) - Math.min(aowSom, totaal)), kleur: 'var(--aow-zacht)' },
      { k: 'vermogen', naam: 'Uit vermogen', bedrag: Math.max(0, totaal - aowSom - pensSom), kleur: 'var(--overbrugging)' }
    ];
    const over = Math.max(0, aowSom + pensSom - totaal);
    const R = 70, O = 2 * Math.PI * R;
    let start = 0;
    const bogen = delen.map(d => {
      const lengte = d.bedrag / totaal * O, zicht = Math.max(0, lengte - (d.bedrag > 0 ? 3 : 0));
      const html = `<circle data-deel="${d.k}" r="${R}" cx="95" cy="95" stroke="${d.kleur}" stroke-dasharray="${zicht} ${O}" stroke-dashoffset="${-start}"` +
        `${donutKeuze && donutKeuze !== d.k ? ' class="zacht"' : ''}><title>${d.naam}: ${geld(d.bedrag)}</title></circle>`;
      start += lengte;
      return html;
    }).join('');
    const keuze = delen.find(d => d.k === donutKeuze);
    const midden = keuze
      ? `<small>${keuze.naam}</small><strong>${geld(keuze.bedrag)}</strong><small>${Math.round(keuze.bedrag / totaal * 100)}% van de uitgaven</small>`
      : `<small>${w('je uitgaven', 'jullie uitgaven')}</small><strong>${geld(c.uitgaven)}</strong><small>per maand</small>`;
    const hulp = F.pensioenSchatting(c, stop, 1) != null;
    document.querySelector('[data-schuif="pensioen"]').hidden = hulp;
    zetHtml('h-aow', w('AOW en pensioen', 'Jullie AOW en pensioen'));
    zetHtml('w-aow', `vanaf ${getal.format(een(aowStart))} jaar`);
    zetHtml('t-aow', `<div class="donut-rij">
        <div class="donut"><svg viewBox="0 0 190 190" role="img" aria-label="${w('Je', 'Jullie')} uitgaven na de AOW-leeftijd: ${delen.map(d => `${d.naam} ${geld(d.bedrag)}`).join(', ')}">${bogen}</svg>
          <div class="donut-midden">${midden}</div></div>
        <ul class="delen">${delen.filter(d => d.bedrag > 0).map(d => `<li data-deel="${d.k}" tabindex="0" class="${donutKeuze === d.k ? 'aan' : ''}"><i style="background:${d.kleur}"></i><span>${d.naam}</span>${cijfer(geld(d.bedrag))}</li>`).join('')}` +
          (over > 0 ? `<li class="over"><i></i><span>Over</span>${cijfer(geld(over))}</li>` : '') + `</ul>
      </div>` + (c.partner && c.aow > 0 && c.aow2 > 0 && Math.abs((c.aowLeeftijd2 - c.verschil2) - c.aowLeeftijd) >= 0.25
        ? `<p class="tegel-tekst">Zodra jullie allebei AOW hebben, als jij ${getal.format(Math.max(c.aowLeeftijd, c.aowLeeftijd2 - c.verschil2))} bent.</p>` : '') +
      (hulp ? `<p class="tegel-tekst">Pensioen geschat uit je bedragen van mijnpensioenoverzicht.nl.</p>` : ''));

    // Schuiven in de tegels gelijk houden met de invoer links
    for (const k of Object.keys(TEGELSCHUIVEN)) {
      const d = VELDEN[k], el = document.getElementById('t-' + k);
      if (document.activeElement !== el) el.value = p[k];
      el.style.setProperty('--pct', Math.min(100, Math.max(0, (p[k] - d.min) / (d.max - d.min) * 100)) + '%');
      document.getElementById('to-' + k).textContent = TEGELSCHUIVEN[k](p[k]);
    }
    document.querySelector('label[for="t-ikbExtra"]').firstChild.textContent = 'Compensatie-uren per jaar';
    document.querySelector('label[for="t-inleg"]').firstChild.textContent = w('Inleg per maand', 'Jullie inleg per maand');
    document.querySelector('label[for="t-stopleeftijd"]').firstChild.textContent = w('Stoppen op', 'Samen stoppen, jij bent dan');
    document.querySelector('label[for="t-uitgaven"]').firstChild.textContent = w('Uitgaven per maand', 'Jullie uitgaven per maand');
    document.querySelector('label[for="t-pensioen"]').firstChild.textContent = w('Pensioen per maand (netto)', 'Jouw pensioen per maand (netto)');
  }

  // Alleen in de PDF: een kop met datum, voor wie het is en de levenslijn op volle breedte.
  function afdrukKop(u) {
    const datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
    const maand = m => MAANDEN[Math.round(m) - 1] || '';
    const wie = c.partner
      ? `Jij (geboren ${maand(c.geboortemaand)} ${c.geboortejaar}) en je partner (geboren ${maand(c.geboortemaand2)} ${c.geboortejaar2}) stoppen tegelijk, als jij ${c.stopleeftijd} bent en je partner ${c.stopleeftijd + c.verschil2}.`
      : `Geboren in ${maand(c.geboortemaand)} ${c.geboortejaar}, stoppen met werken op je ${c.stopleeftijd}e.`;
    const lijn = levenslijnHtml(u, 680);
    return `<header class="alleen-print pdf-kop">
        <p class="pdf-datum">${datum}</p>
        <h1>FIRE-berekening</h1>
        <p class="pdf-wie">${esc(wie)}</p>
        <div class="levenslijn pdf-lijn" role="img" aria-label="${esc(lijn.label)}">${lijn.html}</div>
        <p class="pdf-noot">Alle bedragen in euro's van nu. Leeftijden zijn jouw leeftijd. Dit is een rekenmodel, geen financieel advies.</p>
      </header>`;
  }

  // Alleen in de PDF: al je uitgangspunten als bijlage, per groep in de kleur van de fase, en daarna het vermogen per jaar.
  function afdrukBijlage(u) {
    const groepen = [...document.querySelectorAll('#invoer section.groep')].filter(s => !s.hidden && s.querySelector('.field'));
    const blokken = groepen.map(s => {
      const velden = [...s.querySelectorAll('.field')].filter(el => !el.hidden && VELDEN[el.dataset.key]);
      const rijen = velden.map(el => {
        const k = el.dataset.key, d = VELDEN[k];
        let w;
        if (d.keuze) w = d.keuze[Math.round(p[k]) - 1] || '';
        else if (d.vink) w = p[k] ? 'ja' : 'nee';
        else if (d.jaartal) w = String(Math.round(p[k]));
        else if (d.unit === '€') w = geld(p[k]);
        else w = getal.format(p[k]) + (d.unit ? ' ' + d.unit : '');
        return `<div><dt>${esc(el.querySelector('label')?.textContent.trim() || d.label)}</dt><dd>${esc(w)}</dd></div>`;
      }).join('');
      return `<section class="pdf-groep" data-fase="${esc(s.dataset.fase || '')}"><h3>${esc(s.querySelector('h2').textContent)}</h3><dl>${rijen}</dl></section>`;
    }).join('');
    return `<section class="alleen-print pdf-bijlage">
        <h2>Waarmee is gerekend</h2>
        <div class="pdf-groepen">${blokken}</div>
      </section>
      <section class="alleen-print pdf-jaren">
        <h2>${c.partner ? 'Jullie' : 'Je'} vermogen per jaar</h2>
        ${tabelPad(u)}
      </section>`;
  }

  function tabelPad(u) {
    const nodig = new Map(u.padNodig.punten.map(x => [x.leeftijd, x.vermogen]));
    const rijen = u.pad.punten.map(x =>
      `<tr${x.leeftijd === c.stopleeftijd ? ' class="hl"' : ''}><td>${x.leeftijd}</td><td>${geld(x.vermogen)}</td><td>${geld(nodig.get(x.leeftijd))}</td><td>${geld((x.leeftijd >= c.stopleeftijd ? F.opnameNa(c, c.stopleeftijd, x.leeftijd) : 0) / 12)}</td></tr>`).join('');
    return `<div class="scroll"><table><thead><tr><th>Leeftijd</th><th>Verwacht</th><th>Precies genoeg</th><th>Opname per maand</th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  function tabelStop() {
    const van = Math.max(c.leeftijd, c.stopleeftijd - 5), tot = Math.min(F.MAX_LEEFTIJD, c.stopleeftijd + 6);
    let rijen = '';
    for (let s = van; s <= tot; s++) {
      const n = F.nodigBijStop(c, s), v = F.vermogenBijStop(c, s), m = F.nodigeInleg(c, s);
      const ok = v >= n;
      rijen += `<tr${s === c.stopleeftijd ? ' class="hl"' : ''}><td>${s}</td><td>${geld(n)}</td><td>${geld(v)}</td>` +
        `<td>${Number.isFinite(m) ? geld(m) : '–'}</td><td class="${ok ? 'good' : 'warn'}">${ok ? '✓ haalbaar' : '✗ tekort'}</td></tr>`;
    }
    return `<div class="scroll"><table><thead><tr><th>Stoppen op</th><th>Nodig</th><th>Verwacht</th><th>Inleg nodig /mnd</th><th></th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  function tabelRendement() {
    const basis = Math.round(c.rendement);
    let rijen = '';
    for (let r = Math.max(0, basis - 3); r <= basis + 2; r++) {
      const q = { ...c, rendement: r };
      const n = F.nodigBijStop(q, c.stopleeftijd), m = F.nodigeInleg(q, c.stopleeftijd), s = F.vroegsteStop(q);
      rijen += `<tr${r === basis ? ' class="hl"' : ''}><td>${r}%</td><td>${geld(n)}</td><td>${Number.isFinite(m) ? geld(m) : '–'}</td><td>${s == null ? `na ${F.MAX_LEEFTIJD}` : s}</td></tr>`;
    }
    return `<div class="scroll"><table><thead><tr><th>Rendement</th><th>Nodig op ${c.stopleeftijd}</th><th>Inleg nodig /mnd</th><th>Vroegst stoppen</th></tr></thead><tbody>${rijen}</tbody></table></div>`;
  }

  // ---------- Levenslijn ----------
  // De fases van nu tot de eindleeftijd op schaal, in jouw leeftijd. Kleuren zoals de invoergroepen.
  function levenslijnHtml(u, breed) {
    const een = x => Math.round(x * 10) / 10;
    const start = c.leeftijd, eind = u.horizon, stop = c.stopleeftijd;
    const verlofEind = Math.max(stop, ...u.verlof.map(x => x.uitDienst));
    const aowStart = Math.min(eind, Math.max(verlofEind, u.eersteInkomen));
    const fases = [
      { naam: 'werken', kleur: 'var(--werk)', van: start, tot: stop },
      { naam: 'verlof', kleur: 'var(--verlof)', van: stop, tot: verlofEind },
      { naam: 'vermogen', kleur: 'var(--overbrugging)', van: verlofEind, tot: aowStart },
      { naam: 'AOW en pensioen', kleur: 'var(--aow)', van: aowStart, tot: eind }
    ].filter(f => f.tot - f.van > 0.05);
    const pos = x => ((x - start) / Math.max(1, eind - start)) * 100;
    // Een fasenaam staat alleen boven zijn stuk als hij daar past (ruwe schatting: 7,5 px per teken).
    const namen = fases.filter(f => (pos(f.tot) - pos(f.van)) / 100 * breed >= f.naam.length * 7.5 + 6)
      .map(f => `<span class="ll-naam" style="left:${pos(f.van)}%">${f.naam}</span>`).join('');
    // Leeftijden op de grenzen; een label dat te dicht bij het vorige staat valt weg (de laatste blijft altijd).
    const grenzen = [start, ...fases.map(f => f.tot)];
    const labels = [];
    grenzen.forEach((g, i) => {
      const laatste = i === grenzen.length - 1;
      while (laatste && labels.length > 1 && pos(g) - pos(labels[labels.length - 1]) < 8) labels.pop();
      if (laatste || !labels.length || pos(g) - pos(labels[labels.length - 1]) >= 8) labels.push(g);
    });
    return {
      label: 'Levenslijn: ' + fases.map(f => `${f.naam} van ${getal.format(een(f.van))} tot ${getal.format(een(f.tot))}`).join(', ') + '.',
      html: `<div class="ll-namen">${namen}</div>` +
        `<div class="ll-balk">${fases.map(f => `<span class="ll-fase" style="flex-grow:${f.tot - f.van};background:${f.kleur}"></span>`).join('')}</div>` +
        `<div class="ll-leeftijden">${labels.map(g => `<span class="ll-leeftijd" style="left:${pos(g)}%">${getal.format(een(g))}</span>`).join('')}</div>`
    };
  }

  function tekenLevenslijn(u) {
    const box = document.getElementById('levenslijn');
    if (!box) return;
    const lijn = levenslijnHtml(u, box.clientWidth || 320);
    box.setAttribute('aria-label', lijn.label);
    box.innerHTML = lijn.html;
  }

  // ---------- Grafiek ----------

  function mooiStap(max) {
    const ruw = max / 4, macht = Math.pow(10, Math.floor(Math.log10(ruw || 1)));
    const f = ruw / macht;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * macht;
  }

  function tekenGrafiek(u) {
    const box = document.getElementById('grafiek');
    const W = Math.max(300, box.clientWidth || (document.getElementById('uitkomst').clientWidth - 34) || 600), H = 280;
    const m = { l: 64, r: 12, t: 12, b: 30 };
    const a = u.pad.punten, b = u.padNodig.punten;
    const x0 = c.leeftijd, x1 = u.horizon;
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
    // Een markeringslabel gaat op de eerste regel waar het niet over een eerder label heen valt.
    const geplaatst = [];
    const markeer = (leeftijd, tekst) => {
      if (!(leeftijd > x0 && leeftijd < x1)) return '';
      const x = X(leeftijd), breed = tekst.length * 6.5 + 8;
      let regel = 0;
      while (geplaatst.some(g => g.regel === regel && x < g.x + g.breed && g.x < x + breed)) regel++;
      geplaatst.push({ x, breed, regel });
      return `<line class="mark" x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b}"/><text class="mark-t" x="${x + 4}" y="${m.t + 10 + regel * 14}">${tekst}</text>`;
    };
    const vlak = `${lijn(a)}L${X(a[a.length - 1].leeftijd)},${Y(0)}L${X(a[0].leeftijd)},${Y(0)}Z`;

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Verwacht vermogen per leeftijd, van ${x0} tot ${x1}">
      ${grid}
      ${markeer(c.stopleeftijd, 'stop')}
      ${u.verlof[0].jaren >= 0.5 ? markeer(u.verlof[0].uitDienst, 'uit dienst') : ''}
      ${markeer(c.aowLeeftijd, 'AOW')}
      ${c.eenmalig > 0 ? markeer(Math.max(c.leeftijd, Math.round(c.eenmaligLeeftijd)), 'eenmalig') : ''}
      ${c.partner && Math.abs(c.aowLeeftijd2 - c.verschil2 - c.aowLeeftijd) >= 1 ? markeer(c.aowLeeftijd2 - c.verschil2, 'AOW partner') : ''}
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
      tip.innerHTML = `<strong>${da.leeftijd} jaar${c.partner ? ` (partner ${da.leeftijd + c.verschil2})` : ''}</strong><span><i class="ln ln-a"></i>Verwacht ${geld(da.vermogen)}</span><span><i class="ln ln-b"></i>Precies genoeg ${geld(db.vermogen)}</span>`;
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
  document.getElementById('opslaan')?.addEventListener('click', async () => {
    const inhoud = { app: 'fire-calculator', versie: 2, opgeslagen: new Date().toISOString().slice(0, 10), invoer: p };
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

  // PDF via de afdrukweergave van de browser: kies daar "Bewaar als PDF" (op iPhone en iPad: deel-knop → Bewaar in Bestanden).
  document.getElementById('pdf')?.addEventListener('click', () => {
    render(); // uitgangspunten in de afdruk actueel
    const titel = document.title;
    const open = [...document.querySelectorAll('details')].filter(d => !d.open);
    open.forEach(d => { d.open = true; });
    document.title = 'FIRE-berekening ' + new Date().toISOString().slice(0, 10);
    const terug = () => { document.title = titel; open.forEach(d => { d.open = false; }); window.removeEventListener('afterprint', terug); };
    window.addEventListener('afterprint', terug);
    window.print();
  });

  const kiezer = document.getElementById('bestand');
  document.getElementById('inlezen')?.addEventListener('click', () => kiezer.click());
  kiezer?.addEventListener('change', async () => {
    const bestand = kiezer.files[0];
    kiezer.value = '';
    if (!bestand) return;
    try {
      const data = JSON.parse(await bestand.text());
      const invoer = data && typeof data.invoer === 'object' ? data.invoer : data;
      const [nieuw, gevonden] = uitOpgeslagen(invoer);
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
