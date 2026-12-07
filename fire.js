// Rekenkern van de FIRE-calculator. Geen DOM: werkt in de browser (window.FIRE) en in Node (require).
// Alle bedragen zijn in euro's van nu: de berekening gebruikt het reële rendement (na inflatie).
(function (root) {
  'use strict';

  // Invoer zoals de gebruiker die opgeeft. De leeftijden rekent `opDatum` hieruit uit.
  const DEFAULTS = {
    geboortejaar: 1978,
    geboortemaand: 6,     // 1-12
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
    aowLeeftijd: 68,      // verwachte AOW-leeftijd (schatting voor 1978)
    aow: 1550,            // netto AOW per maand (alleenstaand; samenwonend ± 1100 per persoon)
    pensioenLeeftijd: 68, // ingangsleeftijd werkgeverspensioen
    // Rekenhulp met de bedragen van mijnpensioenoverzicht.nl (bruto per jaar). Zijn ze ingevuld, dan schat de app
    // het netto pensioen per maand bij de stopleeftijd en negeert hij `pensioen`.
    pensioenOpgebouwd: 0,  // opgebouwd tot nu
    pensioenTeBereiken: 0, // te bereiken als je doorwerkt tot je AOW-leeftijd
    pensioenBelasting: 25, // belasting en premies over het pensioen, in %
    pensioen: 800,        // netto pensioen per maand
    opnamePct: 4,         // opnamepercentage voor de klassieke vuistregel
    ikbSaldo: 300,        // IKB-spaarverlof dat je nu al hebt, in uren
    ikbPerJaar: 64,       // IKB-uren die er elk jaar bij komen (94 voor wie in 1973-1977 geboren is)
    ikbExtra: 0,          // compensatie- en overwerkuren die je elk jaar aan je spaarverlof toevoegt
    urenPerWeek: 36,      // contracturen per week
    eenmalig: 0,          // eenmalig bedrag later (erfenis, schenking, bonus), netto in euro's van nu; 0 = geen
    eenmaligLeeftijd: 60, // jouw leeftijd als je het eenmalige bedrag krijgt
    // Partner (1 = ja). Jullie stoppen tegelijk: op jouw stopleeftijd.
    partner: 0,
    geboortejaar2: 1978,
    geboortemaand2: 6,
    aow2: 1100,
    aowLeeftijd2: 68,
    pensioen2: 0,         // 0 = geen pensioen
    pensioenLeeftijd2: 68,
    pensioenOpgebouwd2: 0,
    pensioenTeBereiken2: 0,
    ikbSaldo2: 0,
    ikbPerJaar2: 0,       // 0 = geen IKB (werkt niet bij het Rijk)
    ikbExtra2: 0,
    urenPerWeek2: 36
  };

  // Vult de afgeleide waarden in: `leeftijd` (jouw leeftijd in hele jaren op de gegeven datum) en
  // `verschil2` (leeftijd partner min jouw leeftijd, in hele jaren). Alle andere functies rekenen met jouw leeftijd.
  function opDatum(p, jaar, maand) {
    // Ben je deze maand jarig, dan telt de verjaardag nog niet: liever een maand te jong dan te oud.
    const lft = (gj, gm) => jaar - gj - (maand <= gm ? 1 : 0);
    const leeftijd = lft(p.geboortejaar, p.geboortemaand);
    const verschil2 = lft(p.geboortejaar2, p.geboortemaand2) - leeftijd;
    return { ...p, leeftijd, verschil2: p.partner ? verschil2 : 0 };
  }

  // IKB-uren per jaar volgens de CAO Rijk: 64, plus 30 voor wie in 1973 t/m 1977 geboren is (tot de AOW).
  function ikbUrenVoor(geboortejaar) {
    return geboortejaar >= 1973 && geboortejaar <= 1977 ? 94 : 64;
  }

  // AOW-leeftijd. Vastgesteld tot en met 2032: 67 jaar, en 67 jaar en 3 maanden voor wie van oktober 1960
  // tot en met september 1965 geboren is. Daarna een ruwe schatting: hij stijgt met de levensverwachting,
  // ongeveer 3 maanden per 4 geboortejaren. Per geboortejaar, dus rond de grensmaanden niet op de maand nauwkeurig.
  const AOW_VAST_TOT = 1965;
  function aowSchatting(geboortejaar) {
    if (geboortejaar <= 1960) return 67;
    if (geboortejaar <= AOW_VAST_TOT) return 67.25;
    return Math.min(70, Math.round((67.25 + (geboortejaar - AOW_VAST_TOT) / 16) * 4) / 4);
  }

  // Leeftijd (in jouw jaren) tot wanneer het geld moet reiken: tot de jongste van jullie de eindleeftijd haalt.
  function horizon(p) {
    return p.eindleeftijd + Math.ceil(Math.max(0, -(p.verschil2 || 0)));
  }

  const SPAARVERLOF_MAX = 3600; // maximum IKB-spaarverlof bij 36 uur per week (CAO Rijk), naar rato bij deeltijd

  const MAX_LEEFTIJD = 80;

  function reeelRendement(p) {
    return (1 + p.rendement / 100 - p.kosten / 100) / (1 + p.inflatie / 100) - 1;
  }

  // Deel van het jaar [a, a+1) waarin een uitkering vanaf `start` al loopt (0..1).
  function deelJaar(a, start) {
    return Math.min(1, Math.max(0, a + 1 - start));
  }

  // Pensioen volgens mijnpensioenoverzicht.nl: de opbouw tot de AOW-leeftijd loopt rechtlijnig van "opgebouwd"
  // naar "te bereiken" en stopt bij de stopleeftijd. Geeft netto per maand, of null als de rekenhulp niet gebruikt wordt.
  function pensioenSchatting(p, stop, wie) {
    const [opg, doel, aowL, nu] = wie === 2
      ? [p.pensioenOpgebouwd2, p.pensioenTeBereiken2, p.aowLeeftijd2, p.leeftijd + (p.verschil2 || 0)]
      : [p.pensioenOpgebouwd, p.pensioenTeBereiken, p.aowLeeftijd, p.leeftijd];
    if (!(opg > 0) && !(doel > 0)) return null;
    const totaal = Math.max(opg || 0, doel || 0);
    const deel = aowL > nu ? Math.min(1, Math.max(0, (stop - p.leeftijd) / (aowL - nu))) : 1;
    const bruto = (opg || 0) + (totaal - (opg || 0)) * deel;
    return bruto * (1 - (p.pensioenBelasting || 0) / 100) / 12;
  }

  // De invoer met het pensioen dat bij stoppen op `stop` hoort (alleen anders als de rekenhulp gebruikt wordt).
  function metPensioen(p, stop) {
    if (p._pensioenBij === stop) return p;
    const een = pensioenSchatting(p, stop, 1), twee = p.partner ? pensioenSchatting(p, stop, 2) : null;
    if (een == null && twee == null) return p;
    const q = { ...p, _pensioenBij: stop };
    if (een != null) q.pensioen = een;
    if (twee != null) q.pensioen2 = twee;
    return q;
  }

  // Netto inkomen (AOW + pensioen, van jullie allebei) per jaar, als jij a jaar bent.
  function inkomen(p, a) {
    let maand = p.aow * deelJaar(a, p.aowLeeftijd) + p.pensioen * deelJaar(a, p.pensioenLeeftijd);
    if (p.partner) {
      const b = a + (p.verschil2 || 0);
      maand += p.aow2 * deelJaar(b, p.aowLeeftijd2) + p.pensioen2 * deelJaar(b, p.pensioenLeeftijd2);
    }
    return 12 * maand;
  }

  // Wat je in het jaar op leeftijd a uit je vermogen moet halen.
  function opname(p, a) {
    return Math.max(0, 12 * p.uitgaven - inkomen(p, a));
  }

  // IKB-spaarverlof (CAO Rijk). Je neemt het op vanaf je stopleeftijd: je salaris loopt dan door,
  // dus pas na het verlof begint je vermogen te betalen. Tijdens het verlof leg je niets meer in.
  // `wie` is 1 (jij) of 2 (partner). Met een partner draagt ieder salaris de helft van de uitgaven.
  function ikb(p, wie) {
    return wie === 2
      ? { saldo: p.ikbSaldo2, perJaar: p.ikbPerJaar2 + (p.ikbExtra2 || 0), uren: p.urenPerWeek2 }
      : { saldo: p.ikbSaldo, perJaar: p.ikbPerJaar + (p.ikbExtra || 0), uren: p.urenPerWeek };
  }
  function maxSpaarUren(p, wie) {
    return SPAARVERLOF_MAX * ikb(p, wie).uren / 36;
  }
  function spaarUren(p, stop, wie) {
    const k = ikb(p, wie);
    const opgebouwd = k.saldo + Math.max(0, stop - p.leeftijd) * k.perJaar;
    return Math.max(0, Math.min(maxSpaarUren(p, wie), opgebouwd));
  }
  // Lengte van het spaarverlof in jaren (52 weken van de contracturen per week).
  function verlofJaren(p, stop, wie) {
    const uren = ikb(p, wie).uren;
    return uren > 0 ? spaarUren(p, stop, wie) / (uren * 52) : 0;
  }
  // Opname uit het vermogen in het jaar waarin jij a bent, als jullie op `stop` met verlof gaan.
  function opnameNa(p, stop, a) {
    p = metPensioen(p, stop);
    const deel = wie => Math.min(1, Math.max(0, stop + verlofJaren(p, stop, wie) - a));
    const gedekt = p.partner ? (deel(1) + deel(2)) / 2 : deel(1);
    return opname(p, a) * (1 - gedekt);
  }

  // Eenmalig bedrag dat aan het begin van het jaar op leeftijd a binnenkomt. Een leeftijd die al voorbij is,
  // telt als nu (begin van dit jaar).
  function eenmaligOp(p, a) {
    if (!(p.eenmalig > 0)) return 0;
    return Math.max(p.leeftijd, Math.round(p.eenmaligLeeftijd)) === a ? p.eenmalig : 0;
  }

  function belasting(p, v) {
    return (p.box3 / 100) * Math.max(0, v - p.vrijstelling * (p.partner ? 2 : 1));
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
    for (let a = p.leeftijd; a < stop; a++) v = jaarSparen(p, v + eenmaligOp(p, a), inleg == null ? p.inleg : inleg, r);
    return v + (stop >= p.leeftijd ? eenmaligOp(p, stop) : 0); // een bedrag precies op de stopleeftijd telt nog mee
  }

  // Wat er op de eindleeftijd over is als je met kapitaal k stopt op `stop` (kan negatief zijn).
  // Een eenmalig bedrag na de stopleeftijd komt erbij; een bedrag op de stopleeftijd zit al in k.
  // Komt het geld onderweg tekort, dan telt dat als tekort, ook als een latere erfenis het zou aanvullen:
  // je kunt niet lenen op een erfenis die nog moet komen.
  function restBijEinde(p, stop, k) {
    p = metPensioen(p, stop);
    const r = reeelRendement(p);
    let v = k, laagste = Infinity;
    for (let a = stop, eind = horizon(p); a < eind; a++) {
      if (a > stop) v += eenmaligOp(p, a);
      v = jaarOpnemen(p, v, a, r, stop);
      laagste = Math.min(laagste, v);
    }
    return Math.min(v, laagste);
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
    if (stop <= p.leeftijd) return vermogenBijStop(p, stop, 0) >= doel ? 0 : Infinity;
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
    p = metPensioen(p, stop);
    const r = reeelRendement(p);
    const punten = [];
    let v = p.vermogen, op = null;
    const eind = horizon(p);
    for (let a = p.leeftijd; a <= eind; a++) {
      v += eenmaligOp(p, a);
      punten.push({ leeftijd: a, vermogen: Math.max(0, v) });
      if (a === eind) break;
      if (a < stop) v = jaarSparen(p, v, inleg == null ? p.inleg : inleg, r);
      else {
        if (v <= 0 && opnameNa(p, stop, a) > 0) { if (op == null) op = a; v = 0; continue; }
        v = jaarOpnemen(p, v, a, r, stop);
        if (v < 0 && op == null) op = a + 1;
      }
    }
    return { punten, op };
  }

  // Jouw leeftijd waarop het eerste inkomen (AOW of pensioen, van jullie allebei) ingaat.
  function eersteInkomen(p) {
    const starts = [];
    if (p.aow > 0) starts.push(p.aowLeeftijd);
    if (p.pensioen > 0) starts.push(p.pensioenLeeftijd);
    if (p.partner) {
      if (p.aow2 > 0) starts.push(p.aowLeeftijd2 - p.verschil2);
      if (p.pensioen2 > 0) starts.push(p.pensioenLeeftijd2 - p.verschil2);
    }
    return starts.length ? Math.min(...starts) : horizon(p);
  }

  // Splitst het benodigde vermogen in overbrugging (na het verlof tot het eerste inkomen) en aanvulling daarna,
  // als contante waarde op de stopleeftijd. Zonder belasting, alleen ter indicatie van de verhouding.
  function opbouw(p, stop) {
    p = metPensioen(p, stop);
    const r = reeelRendement(p);
    const grens = eersteInkomen(p);
    let tot = 0, na = 0, eenmalig = 0;
    for (let a = stop, eind = horizon(p); a < eind; a++) {
      const cw = opnameNa(p, stop, a) / Math.pow(1 + r, a - stop);
      if (a + 1 <= grens) tot += cw; else na += cw;
      if (a > stop) eenmalig += eenmaligOp(p, a) / Math.pow(1 + r, a - stop);
    }
    return { overbrugging: tot, aanvulling: na, eenmalig };
  }

  function vuistregel(p) {
    return (12 * p.uitgaven) / (p.opnamePct / 100);
  }

  function bereken(p) {
    const stop = p.stopleeftijd;
    p = metPensioen(p, stop);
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
      verlof: [1, 2].filter(w => w === 1 || p.partner).map(w => ({
        wie: w, uren: spaarUren(p, stop, w), max: maxSpaarUren(p, w), jaren: verlofJaren(p, stop, w), uitDienst: stop + verlofJaren(p, stop, w)
      })),
      horizon: horizon(p),
      pensioen: p.pensioen,   // netto per maand, eventueel geschat met de rekenhulp
      pensioen2: p.pensioen2,
      eersteInkomen: eersteInkomen(p),
      vuistregel: vuistregel(p),
      pad: verloop(p, stop),
      padNodig: verloop(p, stop, nodigeInleg(p, stop))
    };
  }

  const FIRE = {
    DEFAULTS, MAX_LEEFTIJD, SPAARVERLOF_MAX, AOW_VAST_TOT, opDatum, ikbUrenVoor, aowSchatting, horizon, eersteInkomen,
    reeelRendement, eenmaligOp, pensioenSchatting, metPensioen, inkomen, opname, opnameNa, belasting, maxSpaarUren, spaarUren, verlofJaren,
    vermogenBijStop, restBijEinde, nodigBijStop, nodigeInleg, haalbaar, vroegsteStop,
    verloop, opbouw, vuistregel, bereken
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = FIRE;
  else root.FIRE = FIRE;
})(this);
