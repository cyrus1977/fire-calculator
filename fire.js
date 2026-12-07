// Rekenkern van de FIRE-calculator. Geen DOM: werkt in de browser (window.FIRE) en in Node (require).
// Alle bedragen zijn in euro's van nu: de berekening gebruikt het reële rendement (na inflatie).
(function (root) {
  'use strict';

  const DEFAULTS = {
    leeftijd: 48,         // huidige leeftijd
    stopleeftijd: 55,     // gewenste leeftijd om te stoppen met werken
    eindleeftijd: 95,     // tot wanneer het geld moet reiken
    vermogen: 150000,     // huidig belegd/spaar vermogen
    inleg: 1500,          // inleg per maand tot je stopt
    uitgaven: 3000,       // netto uitgaven per maand na het stoppen
    rendement: 6,         // verwacht rendement per jaar, in %
    inflatie: 2.5,        // inflatie per jaar, in %
    kosten: 0.3,          // fonds- en beleggingskosten per jaar, in % van vermogen
    box3: 2.16,           // box 3-heffing als % van het vermogen boven de vrijstelling
    vrijstelling: 57684,  // heffingsvrij vermogen box 3 (verdubbelt met fiscaal partner)
    aowLeeftijd: 68,      // verwachte AOW-leeftijd
    aow: 1100,            // netto AOW per maand
    pensioenLeeftijd: 68, // ingangsleeftijd werkgeverspensioen
    pensioen: 800,        // netto pensioen per maand
    opnamePct: 4,         // opnamepercentage voor de klassieke vuistregel
    ikbSaldo: 300,        // IKB-spaarverlof dat je nu al hebt, in uren
    ikbPerJaar: 94,       // uren die er elk jaar bij komen (64 + 30 extra voor geboren 1973-1977)
    urenPerWeek: 36       // contracturen per week
  };

  const SPAARVERLOF_MAX = 3600; // maximum IKB-spaarverlof bij 36 uur per week (CAO Rijk), naar rato bij deeltijd

  const MAX_LEEFTIJD = 80;

  function reeelRendement(p) {
    return (1 + p.rendement / 100 - p.kosten / 100) / (1 + p.inflatie / 100) - 1;
  }

  // Deel van het jaar [a, a+1) waarin een uitkering vanaf `start` al loopt (0..1).
  function deelJaar(a, start) {
    return Math.min(1, Math.max(0, a + 1 - start));
  }

  // Netto inkomen (AOW + pensioen) per jaar op leeftijd a.
  function inkomen(p, a) {
    return 12 * (p.aow * deelJaar(a, p.aowLeeftijd) + p.pensioen * deelJaar(a, p.pensioenLeeftijd));
  }

  // Wat je in het jaar op leeftijd a uit je vermogen moet halen.
  function opname(p, a) {
    return Math.max(0, 12 * p.uitgaven - inkomen(p, a));
  }

  // IKB-spaarverlof (CAO Rijk). Je neemt het op vanaf je stopleeftijd: je salaris loopt dan door,
  // dus pas na het verlof begint je vermogen te betalen. Tijdens het verlof leg je niets meer in.
  function maxSpaarUren(p) {
    return SPAARVERLOF_MAX * p.urenPerWeek / 36;
  }
  function spaarUren(p, stop) {
    const opgebouwd = p.ikbSaldo + Math.max(0, stop - p.leeftijd) * p.ikbPerJaar;
    return Math.max(0, Math.min(maxSpaarUren(p), opgebouwd));
  }
  // Lengte van het spaarverlof in jaren (52 weken van `urenPerWeek` uur).
  function verlofJaren(p, stop) {
    return p.urenPerWeek > 0 ? spaarUren(p, stop) / (p.urenPerWeek * 52) : 0;
  }
  // Opname uit je vermogen in het jaar op leeftijd a, als je op `stop` met verlof gaat.
  function opnameNa(p, stop, a) {
    const inVerlof = Math.min(1, Math.max(0, stop + verlofJaren(p, stop) - a));
    return opname(p, a) * (1 - inVerlof);
  }

  function belasting(p, v) {
    return (p.box3 / 100) * Math.max(0, v - p.vrijstelling);
  }

  // Eén jaar sparen: belasting over het vermogen aan het begin, inleg verspreid over het jaar.
  function jaarSparen(p, v, inleg, r) {
    return (v - belasting(p, v)) * (1 + r) + 12 * inleg * (1 + r / 2);
  }

  // Eén jaar opnemen: opname en belasting aan het begin van het jaar, daarna rendement.
  function jaarOpnemen(p, v, a, r, stop) {
    return (v - opnameNa(p, stop, a) - belasting(p, Math.max(0, v))) * (1 + r);
  }

  // Vermogen op de stopleeftijd als je tot dan blijft inleggen.
  function vermogenBijStop(p, stop, inleg) {
    const r = reeelRendement(p);
    let v = p.vermogen;
    for (let a = p.leeftijd; a < stop; a++) v = jaarSparen(p, v, inleg == null ? p.inleg : inleg, r);
    return v;
  }

  // Wat er op de eindleeftijd over is als je met kapitaal k stopt op `stop` (kan negatief zijn).
  function restBijEinde(p, stop, k) {
    const r = reeelRendement(p);
    let v = k;
    for (let a = stop; a < p.eindleeftijd; a++) v = jaarOpnemen(p, v, a, r, stop);
    return v;
  }

  // Zoekt met bisectie de kleinste x in [lo, hi] waarvoor ok(x) waar is (ok is monotoon).
  function bisect(ok, lo, hi) {
    if (ok(lo)) return lo;
    if (!ok(hi)) return Infinity;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (ok(mid)) hi = mid; else lo = mid;
    }
    return hi;
  }

  // Benodigd vermogen op de stopleeftijd zodat het geld precies tot de eindleeftijd reikt.
  function nodigBijStop(p, stop) {
    return bisect(k => restBijEinde(p, stop, k) >= 0, 0, 1e9);
  }

  // Inleg per maand die nodig is om op `stop` het benodigde vermogen te hebben.
  function nodigeInleg(p, stop) {
    const doel = nodigBijStop(p, stop);
    if (stop <= p.leeftijd) return p.vermogen >= doel ? 0 : Infinity;
    return bisect(m => vermogenBijStop(p, stop, m) >= doel, 0, 1e6);
  }

  function haalbaar(p, stop) {
    return vermogenBijStop(p, stop) >= nodigBijStop(p, stop);
  }

  // Vroegste hele leeftijd waarop je kunt stoppen (null als dat vóór MAX_LEEFTIJD niet lukt).
  function vroegsteStop(p) {
    for (let s = p.leeftijd; s <= MAX_LEEFTIJD; s++) if (haalbaar(p, s)) return s;
    return null;
  }

  // Vermogen per leeftijd, van nu tot de eindleeftijd, bij een gegeven inleg.
  // Ook bij een tekort loopt de lijn niet onder nul; `op` is de leeftijd waarop het geld op is.
  function verloop(p, stop, inleg) {
    const r = reeelRendement(p);
    const punten = [];
    let v = p.vermogen, op = null;
    for (let a = p.leeftijd; a <= p.eindleeftijd; a++) {
      punten.push({ leeftijd: a, vermogen: Math.max(0, v) });
      if (a === p.eindleeftijd) break;
      if (a < stop) v = jaarSparen(p, v, inleg == null ? p.inleg : inleg, r);
      else {
        if (v <= 0 && opnameNa(p, stop, a) > 0) { if (op == null) op = a; v = 0; continue; }
        v = jaarOpnemen(p, v, a, r, stop);
        if (v < 0 && op == null) op = a + 1;
      }
    }
    return { punten, op };
  }

  // Splitst het benodigde vermogen in overbrugging (na het verlof tot AOW/pensioen) en aanvulling daarna,
  // als contante waarde op de stopleeftijd. Zonder belasting, alleen ter indicatie van de verhouding.
  function opbouw(p, stop) {
    const r = reeelRendement(p);
    const grens = Math.min(p.aowLeeftijd, p.pensioenLeeftijd);
    let tot = 0, na = 0;
    for (let a = stop; a < p.eindleeftijd; a++) {
      const cw = opnameNa(p, stop, a) / Math.pow(1 + r, a - stop);
      if (a + 1 <= grens) tot += cw; else na += cw;
    }
    return { overbrugging: tot, aanvulling: na };
  }

  function vuistregel(p) {
    return (12 * p.uitgaven) / (p.opnamePct / 100);
  }

  function bereken(p) {
    const stop = p.stopleeftijd;
    const nodig = nodigBijStop(p, stop);
    const verwacht = vermogenBijStop(p, stop);
    return {
      reeel: reeelRendement(p),
      nodig,
      verwacht,
      verschil: verwacht - nodig,
      haalbaar: verwacht >= nodig,
      nodigeInleg: nodigeInleg(p, stop),
      vroegste: vroegsteStop(p),
      opbouw: opbouw(p, stop),
      verlof: { uren: spaarUren(p, stop), max: maxSpaarUren(p), jaren: verlofJaren(p, stop), uitDienst: stop + verlofJaren(p, stop) },
      vuistregel: vuistregel(p),
      pad: verloop(p, stop),
      padNodig: verloop(p, stop, nodigeInleg(p, stop))
    };
  }

  const FIRE = {
    DEFAULTS, MAX_LEEFTIJD, SPAARVERLOF_MAX, reeelRendement, inkomen, opname, opnameNa, belasting,
    maxSpaarUren, spaarUren, verlofJaren,
    vermogenBijStop, restBijEinde, nodigBijStop, nodigeInleg, haalbaar, vroegsteStop,
    verloop, opbouw, vuistregel, bereken
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = FIRE;
  else root.FIRE = FIRE;
})(this);
