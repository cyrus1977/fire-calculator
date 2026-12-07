# FIRE-calculator

Een webpagina om mee te spelen met FIRE (*Financial Independence, Retire Early*): hoeveel vermogen heb je nodig om eerder te stoppen met werken, en lukt dat met wat je nu opzij zet?

**[Open de calculator](https://cyrus1977.github.io/fire-calculator/)**

De calculator rekent met de Nederlandse situatie: AOW, werkgeverspensioen, box 3 en het IKB-spaarverlof van de CAO Rijk. Je kunt alleen rekenen of samen met een partner; jullie stoppen dan tegelijk.

Alles draait in je browser. Je ingevulde bedragen worden alleen in je eigen browser bewaard. Met **Opslaan als bestand** bewaar je je invoer als `.json`-bestand (op iPhone en iPad via het deelmenu, bijvoorbeeld **Bewaar in Bestanden**); met **Bestand inlezen** ga je later verder waar je was. Met **PDF maken** krijg je een verslag met al je uitgangspunten, de uitkomst, de grafiek en de tabellen: kies in het afdrukvenster *Bewaar als PDF* (op iPhone en iPad: deel-knop → *Bewaar in Bestanden*).

## Gebruiken

Open `index.html` in je browser, of start een lokale server:

```bash
python3 -m http.server 8766
```

en ga naar <http://localhost:8766>. De rekentests staan in `tests.html`.

## Wat je ziet

De uitkomst staat in drie tabbladen:

- **Overzicht**: tegels per levensfase. Bovenaan wat je op je stopleeftijd nodig hebt, of je dat haalt en wanneer je op z'n vroegst kunt stoppen. Daaronder werken, spaarverlof, leven van je vermogen en AOW en pensioen, met een donut die laat zien hoe je uitgaven straks gedekt worden. In elke tegel staat een schuif voor de invoer die er het meest toe doet; die beweegt mee met de invoer links.
- **Door de jaren**: een grafiek van je vermogen, en tabellen voor eerder of later stoppen en een lager of hoger rendement.
- **Opbouw en uitleg**: waar het geld voor nodig is (overbrugging, aanvulling, box 3) en hoe er gerekend wordt.

## Hoe er gerekend wordt

- Alle bedragen zijn in euro's van nu. De calculator rekent met het reële rendement: `(1 + rendement − kosten) / (1 + inflatie) − 1`.
- Per jaar: tijdens het sparen eerst box 3 over het vermogen, dan rendement, plus de inleg (gemiddeld een half jaar rendement). Na het stoppen gaan aan het begin van elk jaar de opname (uitgaven min AOW en pensioen) en box 3 eraf, daarna rendement.
- Box 3 is een vast percentage van het vermogen boven de vrijstelling (standaard 36% × 6% = 2,16%).
- Het benodigde vermogen wordt gezocht met bisectie: het kleinste bedrag waarbij er op de eindleeftijd niets tekort is.
- Je vult je geboortejaar en -maand in; de app rekent je leeftijd uit en stelt daarmee de IKB-uren (94 voor 1973 t/m 1977, anders 64) en een geschatte AOW-leeftijd voor.
- Met een partner: uitgaven, vermogen en inleg zijn van het huishouden, AOW en pensioen tellen voor jullie allebei (elk vanaf de eigen leeftijd), de box 3-vrijstelling telt dubbel en het geld moet reiken tot de jongste de eindleeftijd haalt.
- IKB-spaarverlof: je saldo plus de uren die je elk jaar spaart (94 IKB-uren voor wie in 1973 t/m 1977 geboren is, plus eventuele compensatie- of overwerkuren), tot maximaal 3.600 uur bij 36 uur per week (naar rato bij deeltijd). Het verlof begint op je stopleeftijd; zolang het duurt loopt je salaris door, dus haal je niets uit je vermogen en leg je niets in. Met een partner dekt ieder salaris de helft van de uitgaven.
- Pensioen: vul je netto pensioen per maand zelf in, of gebruik de rekenhulp met het opgebouwde en het te bereiken pensioen van mijnpensioenoverzicht.nl (bruto per jaar). De app laat de opbouw dan rechtlijnig doorlopen tot je stopleeftijd (naar rato van de jaren tot je AOW-leeftijd) en haalt er een instelbaar percentage belasting af (standaard 25%).
- Een eenmalig bedrag later (erfenis, schenking, bonus; netto, in euro's van nu) komt aan het begin van het jaar op de opgegeven leeftijd bij het vermogen. Komt het na het stoppen, dan verlaagt het wat je bij het stoppen nodig hebt, maar het vermogen moet het tot dan zelf redden: er wordt niet vooruit geleend.
- Het rendement is elk jaar gelijk; volgordeprisico (een slechte beurs vlak na het stoppen) zit er niet in.

> Dit is een rekenmodel, geen financieel advies.

## Bestanden

- `index.html`, `styles.css`: de pagina.
- `fire.js`: de rekenkern, zonder DOM.
- `app.js`: invoer, uitkomst, grafiek en tabellen.
- `tests.html`: tests voor de rekenkern.
