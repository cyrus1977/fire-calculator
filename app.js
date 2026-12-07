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
      schuif.addEventListener('input', () => { vul(schuif); zet(k, Number(schuif.value), 'schuif'); });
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

  // Het gevulde deel van een schuif, in de kleur van de fase (zie --pct in de CSS).
  function vul(schuif) {
    const min = Number(schuif.min), max = Number(schuif.max);
    schuif.style.setProperty('--pct', (Math.min(1, Math.max(0, (Number(schuif.value) - min) / (max - min || 1))) * 100).toFixed(1) + '%');
  }

  function toonVeld(k) {
    const el = document.querySelector(`.field[data-key="${k}"]`);
    if (!el) return;
    const d = VELDEN[k];
    if (d.keuze) { el.querySelector('select').value = String(Math.min(12, Math.max(1, Math.round(p[k])))); return; }
    if (d.vink) { el.querySelector('input').checked = !!p[k]; return; }
    el.querySelector('.num').value = d.jaartal ? String(Math.round(p[k])) : d.unit === '€' ? getal.format(Math.round(p[k])) : getal.format(p[k]);
    const schuif = el.querySelector('input[type=range]');
    schuif.value = p[k];
    vul(schuif);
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
    if (bron === 'schuif') toonVeld(k);
    else if (bron === 'getal') { const s = document.querySelector(`.field[data-key="${k}"] input[type=range]`); s.value = p[k]; vul(s); }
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
    const tekort = -u.verschil;
    const w = (alleen, samen) => c.partner ? samen : alleen;
    const status = u.haalbaar
      ? `<p class="status good"><span aria-hidden="true">✓</span> Op deze koers ${w(`kun je op ${stop} stoppen`, `kunnen jullie samen stoppen als jij ${stop} bent`)}, met ${geld(u.verschil)} speling.</p>`
      : `<p class="status warn"><span aria-hidden="true">!</span> Op deze koers ${w(`kom je op ${stop}`, 'komen jullie samen')} ${geld(tekort)} tekort.</p>`;

    const vroeg = u.vroegste == null
      ? `Vóór ${F.MAX_LEEFTIJD} lukt het niet met deze inleg.`
      : u.vroegste <= c.leeftijd ? 'Nu al.' : w(`Op ${u.vroegste} jaar.`, `Als jij ${u.vroegste} bent.`);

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
    const vl = u.verlof.filter(x => x.uren > 0);
    const uitDienst = een(Math.min(...u.verlof.map(x => x.uitDienst)));
    const alles = een(Math.max(...u.verlof.map(x => x.uitDienst)));
    const weken = x => getal.format(Math.round(x.uren / (x.wie === 2 ? c.urenPerWeek2 : c.urenPerWeek)));
    const wieTekst = x => (x.wie === 1 ? (c.partner ? 'Jij hebt' : 'Je hebt') : 'Je partner heeft') +
      ` dan ${getal.format(Math.round(x.uren))} uur IKB-spaarverlof${x.uren >= x.max - 0.5 ? ' (het maximum)' : ''}: ${weken(x)} weken met behoud van salaris.`;
    let verlofTekst = '';
    if (vl.length) {
      verlofTekst = `<p class="verlof">${vl.map(wieTekst).join(' ')} ` + (c.partner
        ? `Zolang een van jullie met verlof is, dekt dat salaris de helft van de uitgaven. Vanaf je ${getal.format(alles)}e betaalt het vermogen alles.</p>`
        : `Je stopt op ${stop} met werken, maar je vermogen hoeft pas vanaf ${getal.format(alles)} jaar te betalen.</p>`);
    }
    // Meetlat: het verwachte vermogen tegen wat nodig is. Het gat ertussen is het tekort, of wat erboven uitsteekt de speling.
    const schaal = Math.max(u.nodig, u.verwacht, 1);
    const pVerwacht = Number.isFinite(u.verwacht) ? Math.max(0, u.verwacht) / schaal * 100 : 0;
    const pNodig = Number.isFinite(u.nodig) ? u.nodig / schaal * 100 : 100;
    const meetlat = Number.isFinite(u.nodig) ? `
        <div class="meetlat ${u.haalbaar ? 'good' : 'warn'}" role="img" aria-label="Verwacht ${geld(u.verwacht)}, nodig ${geld(u.nodig)}: ${u.haalbaar ? 'speling' : 'tekort'} ${geld(Math.abs(u.verschil))}">
          <div class="ml-baan">
            <span class="ml-verwacht" style="width:${Math.min(pVerwacht, pNodig)}%"></span>
            <span class="ml-gat" style="left:${Math.min(pVerwacht, pNodig)}%;width:${Math.abs(pNodig - pVerwacht)}%"></span>
            <span class="ml-nodig" style="left:${pNodig}%"></span>
          </div>
          <div class="ml-namen">
            <span>${w(`Verwacht op je ${stop}e`, 'Jullie verwachte vermogen dan')} <b>${geld(u.verwacht)}</b></span>
            <span class="ml-gat-naam">${u.haalbaar ? 'Speling' : 'Tekort'} <b>${geld(Math.abs(u.verschil))}</b></span>
          </div>
        </div>` : '';
    const partnerTekst = c.partner
      ? `<p class="hero-sub">Jullie stoppen tegelijk: jij bent dan ${stop}, je partner ${stop + c.verschil2}.</p>` : '';

    document.getElementById('uitkomst').innerHTML = `
      ${afdrukKop(u)}
      <section class="card hero">
        <p class="hero-label">${w(`Nodig op je ${stop}e`, 'Samen nodig als jullie stoppen')}</p>
        <p class="hero-num">${geld(u.nodig)}</p>
        ${meetlat || `<p class="hero-sub">${w(`Verwacht op je ${stop}e`, 'Jullie verwachte vermogen dan')}: <strong>${geld(u.verwacht)}</strong></p>`}
        ${partnerTekst}
        ${status}
        ${verlofTekst}
      </section>

      <div class="tiles">
        <section class="card tile">
          <p class="tile-label">${w(`Nodige inleg om op ${stop} te stoppen`, 'Samen in te leggen om dan te stoppen')}</p>
          <p class="tile-num">${Number.isFinite(u.nodigeInleg) ? geld(u.nodigeInleg) + '<small> /mnd</small>' : 'niet haalbaar'}</p>
          <p class="tile-sub">Nu ${geld(c.inleg)} per maand</p>
        </section>
        <section class="card tile">
          <p class="tile-label">${w('Vroegst mogelijke stopleeftijd', 'Vroegst samen stoppen')}</p>
          <p class="tile-num">${vroeg}</p>
          <p class="tile-sub">${w('Met je huidige inleg', 'Met jullie huidige inleg')}</p>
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
          <div><dt><i class="sw sw-a"></i>Overbrugging ${getal.format(Math.min(uitDienst, grens))}–${getal.format(grens)}: ${c.partner ? 'jullie leven van jullie' : 'je leeft van je'} vermogen</dt><dd>${geld(ob.overbrugging)}</dd></div>
          <div><dt><i class="sw sw-b"></i>Aanvulling vanaf ${getal.format(grens)}: het deel dat AOW en pensioen${c.partner ? ' van jullie samen' : ''} niet dekken</dt><dd>${geld(ob.aanvulling)}</dd></div>
          ${ob.eenmalig > 0 ? `<div><dt>Eenmalig bedrag op je ${Math.round(c.eenmaligLeeftijd)}e: telt nu mee voor</dt><dd>−${geld(ob.eenmalig)}</dd></div>` : ''}
          <div class="sub"><dt>${ob.eenmalig > 0 ? 'Box 3-belasting, en genoeg om rond te komen tot het bedrag binnenkomt' : 'Box 3-belasting komt hier nog bij'}</dt><dd>${geld(u.nodig - obTot + ob.eenmalig)}</dd></div>
        </dl>
        ${samenTekst}
        <p class="note">Ter vergelijking: met de klassieke ${getal.format(c.opnamePct)}%-regel, zonder AOW en pensioen en voor altijd, zou${w(' je', 'den jullie')} ${geld(u.vuistregel)} nodig hebben.</p>
      </section>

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
      </section>
      ${afdrukBijlage(u)}`;

    tekenGrafiek(u);
    tekenLevenslijn(u);

    // Vaste balk op smalle schermen, zodat je bij het schuiven de uitkomst blijft zien.
    const balk = document.getElementById('balk');
    if (balk) balk.innerHTML =
      `<span><small>Nodig op ${stop}</small>${kort(u.nodig)}</span>` +
      `<span><small>Verwacht</small>${kort(u.verwacht)}</span>` +
      `<span class="${u.haalbaar ? 'good' : 'warn'}"><small>${u.haalbaar ? 'Speling' : 'Tekort'}</small>${kort(Math.abs(u.verschil))}</span>`;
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
        `<td>${Number.isFinite(m) ? geld(m) : '–'}</td><td class="${ok ? 'good' : 'warn'}"><span class="pil">${ok ? '✓ haalbaar' : '✗ tekort'}</span></td></tr>`;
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
    const W = Math.max(300, box.clientWidth || 600), H = 280;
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
