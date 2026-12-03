# PWA Improvement Program · Fase 5 Energieverbruik

## Stand en afhankelijkheden · 3 december 2026

Broncontrole op `8d2f227fb05b298599ab2d4829dc7718b5229972` (tree `ea895030a463bba74bbc80d42ae6e3601954d5bc`). Concept-PR [#24](https://github.com/Gertjun/Energieverbruik/pull/24), branch `feature/pwa-improvement-phase-5`, doelbranch `main`. [GitHub Actions #91](https://github.com/Gertjun/Energieverbruik/actions/runs/47057632136) is op exact deze HEAD geslaagd: Unit tests, Core-pin, precache en Playwright E2E. Het eerder geregistreerde lokale bewijs is 129 Node-tests; dat is geen nieuwe lokale testrun.

Uitgangspunt: [geaccepteerd masterplan](https://github.com/Gertjun/PWA-Core/blob/8a976bc492ba54e4d3dc6f15b25905e35d8711b1/docs/improvement-program/MASTER-PLAN.md), [werkpakketmatrix](https://github.com/Gertjun/PWA-Core/blob/8a976bc492ba54e4d3dc6f15b25905e35d8711b1/docs/improvement-program/WERKPAKKETTEN.md) en [acceptatiecriteria](https://github.com/Gertjun/PWA-Core/blob/8a976bc492ba54e4d3dc6f15b25905e35d8711b1/docs/improvement-program/ACCEPTATIE-EN-RISICOS.md).
Core v1.6.0 is gepubliceerd en de Template-demo is op de officiële pin technisch getoetst. De Vaste Lasten-pilot [#50](https://github.com/Gertjun/vaste-lasten/pull/50) staat open, HEAD `91f2559f12f27ca8fd735c6b7c7a74d1f9f87811`. De fysieke acceptatie blijft uitgesteld. Energieverbruik blijft op Core v1.4.0, commit `208062143441b96c2587dfef311ea0843618b87c`. WP5.1–5.2 en adoptie van gedeelde UI-helpers volgen de pilotpoort; geen kopie of wijziging van Core-bestanden.

## Geactualiseerde werkpakketstatus – na CI #99

[Actions #99](https://github.com/Gertjun/Energieverbruik/actions/runs/47066963330), HEAD `2989af7c8a2db7efabb3ccc59191ad16a4204a3e`: 148/148 Node, 13/13 Playwright, pin/precache groen. De eenmalige uitzondering is vervangen door de tijdelijke CI-afspraak van 3 december 2026 (PR #24); reguliere lokale testpoort hervatten zodra Git-DNS is hersteld. Onderstaande stand gaat vóór de historische inventarisatie.

| WP | Stand en resterende poort |
|---|---|
| 5.1 Core | Geblokkeerd op pilot; officiële v1.6.0-pin niet wijzigen vóór poort. |
| 5.2 Sync | Bestaande contracttests groen; gedeeld syncdetail, mutatietijd, offline/herstel met nieuwe Core na pilot. |
| 5.3 Rekenkern | 148 tests groen op #97; eindregressie op definitieve pin nodig. |
| 5.4 Meterstanden | Synthetische importregressie groen; representatief dagbestand W33 fysiek open. |
| 5.5 Datakwaliteit | Afwijzingen, bronprioriteit, regelnummers, onvolledig rapport getoetst; W27/W33/W34 praktijk. |
| 5.6 Mobiel | W41 #95; Overzicht/Analyse op 320/390/768/1440, focus/tikvlakken. Invoer/Controle deels #91. W43 herstel en Historie-route groen; W44 mobiele Historie, Instellingen en thema's in CI; fysieke zoom en schermlezer open. |
| 5.7 Privacy | Pilotafhankelijk; geen app-eigen duplicatie; plan hieronder behouden. |
| 5.8 Grafieken | W40 #94 zes renderers en toetsenbord; vergroting/privacymodus na pin; fysieke controle open. |
| 5.9 Perioden | Jaargrens en dagselectie regressie; W44 tijdnavigatie over jaargrens in CI; W9/W18 fysiek. |
| 5.10 Verbruik/kosten | Dekking, contractwissel en termijnkaart W41 getoetst; W21/W37 praktijk. |
| 5.11 Tarieven | Synthetische contractwissel; historische tarieven W36/W37 praktijk. |
| 5.12 Prognoses | W39 #93/#94 rekenkern en jaarprognose-UI; gasprognose-UI W43 #99 groen; W19/W31 praktijk. |
| 5.13 Signalen | #91 bron/ernst en focus naar dagdetail; fysiek open. |
| 5.14 Scenario's | W42 #97 tien nieuwe unit-referenties en batterij-UI; dynamisch/warmtepomp-UI W43 #99 groen. Klokwisselbeperking blijft. Importopslag bewaart niet alle herkomst van geschatte uurverdelingen; bestaande schema ongewijzigd, geen claim op detectie van alle historische meetgaten. |
| 5.15 Rapportage | Legacyrapport en afwijzingen getest; W43 #99 terugdraaien/herimport en offline ontgrendeling in lokale kluis groen; praktijk W27/W34. |
| 5.16 Overzicht | W41 #95 drie desktopindelingen, grafiek/lijst, ontbrekend saldo; fysieke acceptatie open. |
| 5.17 Prestaties | Nulmeting hieronder; W44 herhaling bestaande Node-benchmark in huidige CI, finale pin en browser/fysieke meting nog open. |
| 5.18 Acceptatie | W43 #99 aanvullende onafhankelijke regressies groen; T0–T4 herhalen op definitieve pin, T5 fysiek, T6 alleen met toestemming. |

W43 bevat vier aanvullende browserproeven (dynamisch, warmtepomp, gasprognose en lokale import/ongedaan maken/herimport/offline lock-unlock). Uitsluitend synthetische gegevens; de offlineproef betreft een reeds geladen pagina, geen offline koude start of externe synchronisatie. Geen Core-, schema-, opslag-, pin- of SyncData-wijziging. De vier proeven zijn in #99 geslaagd in Chromium. CI blijft primaire technische poort. Geen integrale faseacceptatie.

## Historische inventarisatie (nulmeting, niet de actuele status)

Onderstaande broninventarisatie is geen acceptatieverklaring. «Bestaand» betekent hergebruiken, niet opnieuw bouwen; «technisch bewijs aanwezig» betekent alleen de beschreven scope. Open W-nummers blijven in ROADMAP.md de takenbron.

| WP | Reeds aanwezig / bewijs | Resterend werk en poort |
|---|---|---|
| WP5.1 Core | Core-pin 1.4.0 en precache groen op #91. | Wacht op pilot; officiële pin, compatibiliteit en regressie. |
| WP5.2 Sync | Core-shell, vaste IDs, bestaande merge-, vault- en synccontracttests. | Na WP5.1 gedeeld syncdetail, mutatietijd, validator, offline/herstel; geen wijziging van opslagpaden, schema of passkeys. |
| WP5.3 Rekenkern | Domeinmodules analyse, tarief, tijd en controle; bestaande Node-regressie. | Behouden; eindregressie op gewijzigde app, geen generieke herbouw. |
| WP5.4 Meterstanden | HomeWizard geldige schrikkeldag, uurhiaten en dagtotalen getoetst; overige importmodules behouden. | W33 representatief dagbestand; W1/W2 blijven lokale uitbreidingen. |
| WP5.5 Datakwaliteit | Ongeldige kalenderdagen, uren/minuten vóór aggregatie; fysieke CSV-regelnummers na lege regels; volledig afgewezen bestand geeft aantal en voorbeeldregels. Lege gasmetingen blijven buiten de afwijzingen. | Overige grensgevallen en W27/W33/W34; synthetische regressie behouden. |
| WP5.6 Mobiel | Bestaande responsieve kaarten, tabelwikkels, inklapbare Analyse-keuze (D47), meerdere Overzicht-indelingen; één ontgrendelde controleproef op 320 CSS-px met 44-px-tikvlak. | W38: kerntaken Invoer, Overzicht, Historie, Analyse en Instellingen op 320/390 px, tablet en desktop, 200% en focus; geen afgesneden kernactie. W9/W12/W15/W19/W22–W25 fysiek open. |
| WP5.7 Privacy | App-rendering in `js/app.js`; apparaatgebonden thema/weergave in `thema.js` en `scherm-instellingen.js`. Geen app-specifieke privacystand gevonden in deze routes. | Gebruik Core-contract na WP5.1; onafhankelijk ontwerp en synthetische testgevallen nu. Verberg huishoudcijfers, grafieken, tooltips, ARIA, formulieren en exportbediening; navigatie en vergrendelen blijven beschikbaar, voorkeur lokaal. Geen privacyclaim over opslag, screenshots of encryptie. |
| WP5.8 Grafieken | Eigen SVG-renderer `grafiek.js`: staven, stapels, zon, heatmap, punten en jaarlijnen; pointer-/klikbediening en live detailtekst. | W40: gelijkwaardige toetsenbordbediening met zichtbare focus; één logisch tabstop per grafiek, toetsen voor datapunten en nullwaarden, geen honderden tabstops bij heatmap; vergrotingsdialoog en privacy via Core na pinupgrade. W13/W20/W23/W38 fysiek/visueel open. |
| WP5.9 Perioden | Dag/week/maand/jaar, periodepijlen, uitgesloten perioden; synthetische jaargrens en meetdekking. | W9/W18 fysiek; volledige regressie van tijdnavigatie. |
| WP5.10 Verbruik/kosten | Bronprioriteit en contractwisselreferentie; opmerking zonder meetwaarde telt niet mee; ontbrekend contract verklaard in Overzicht. | W21/W37 praktijkvergelijking; geen rekenregel wijzigen zonder referentietest. |
| WP5.11 Tarieven | `tarief.js` contractgeldigheid en tijdvakken; synthetische jaargrens/contractwissel. | W36/W37 historische tarieven en jaarafrekening. |
| WP5.12 Prognoses | Jaarprognose en gasprognose, herkomst/geschatte waarden, temperatuurbandbreedte en uitleg. Broncontrole toont concrete onvolledigheidsrisico's (W39, hieronder). | Eerst onafhankelijke herstel-/regressiestap: synthetische ontbrekende contracten, geen gas/stroomreferentie, ontbrekende temperatuur, werkelijk nul, volledig gedekte prognose; W19/W31 blijven praktijkcontrole. |
| WP5.13 Signalen | Ernst en bron in tekst, datumdoorklik en toetsenbordfocus naar dagdetail op 320 CSS-px. | Regressie behouden; fysiek schermlezen en navigatie in WP5.18. |
| WP5.14 Scenario's | `analyse-watals.js` en `analyse-watals-soorten.js`: batterij, dynamisch contract, warmtepomp en overige scenario's. Uitleg van aannames; zes bestaande tests van hulpfuncties/afwijkingen. | Karakteriseer batterij (nulcapaciteit, rendement, gaten, vermogensgrens), dynamisch (ontbrekende uurprijs, negatieve prijs, ontbrekend contract) en warmtepomp (ontbrekende temperatuur/fit), inclusief gedekte dagen en geen misleidend volledig totaal. W3–W5 niet bouwen binnen dit programma. |
| WP5.15 Rapportage | Historie → Controle onderscheidt ontbrekend rapport van bestaande meetgegevens; geen verzonnen aantallen/status; behoud beschikbare herstelopties. | W27/W34 historische praktijkcontrole; ongedaan maken en opnieuw importeren in eindregressie. |
| WP5.16 Overzicht | Bestaande kaarten, grafiek/lijst, perioden en desktopindeling (D44/D45); meetdekking en contractwaarschuwing aanwezig. | Harmoniseer met WP5.6–5.8 zonder kaarten te dupliceren; bron/eenheid/nul versus ontbrekend, lege status en mobiel/desktop. |
| WP5.17 Prestaties | Synthetische 175.297-regels-import, Node en Chromium-nulmeting; periodestap met DOM-opbouw (zie hieronder). | Herhaal bij finale implementatie/pin; fysieke meting blijft open. |
| WP5.18 Acceptatie | #91 Unit tests/Playwright/pin/precache groen; startup, ontgrendelde HomeWizard-invoer en controle, legacyrapport en meetdekking. | T0–T4 op exacte eind-HEAD; ontgrendelde routes voor privacy, grafiek, prognoses, scenario's, offline/herstel. T5 iPhone/iPad Safari + PWA, Windows Chrome/Edge, passkeys/terugval door opdrachtgever. Geen T6/merge/publicatie zonder apart akkoord. |

## Gerichte bronbevindingen en volgende technische bundel

- **W39 (WP5.12):** `jaarPrognose` in `analyse.js` geeft in `gemRecent` bij afwezigheid van waarnemingen 0 terug. `kostenDag` in `tarief.js` geeft bij ontbrekend contract een nulresultaat met `contract: false`; de jaarprognose telt `kosten.totaal` op zonder die vlag te verwerken. `analyse-soorten.js` toont kosten en eventueel verwacht saldo als volledig jaartotaal. Dit kan onbekend als nul presenteren. `gasPrognose` in `analyse-gasprognose.js` markeert dagen zonder temperatuur/gas als onbekend, maar toont de som van bekende en geschatte dagen als verwachting voor de gehele periode; `kostenCompleet` kan waar blijven omdat onbekende dagen geen prijscontrole krijgen. Dit zijn bevindingen uit broncontrole, nog geen uitgevoerde regressies. Maak dekking expliciet per grootheid, behoud geldige echte nulwaarden en onderdruk onvolledige volledige prognoses/kosten/saldi; behoud dagdetail en bestaande rekenformules voor volledige gevallen.
- **W40 (WP5.8):** `grafiek.js` koppelt detailweergave aan `pointerenter`, `pointermove` en `click`, zonder overeenkomstige toetsenbordroute. Bestaande renderer behouden. Test focus, pijltjes, grenzen en ontbrekende waarden in ontgrendelde browserroute. Core v1.6.0 biedt `chartCard` met vergroting en privacymodus; niet kopiëren naar de oude pin.
- WP5.14: verifieer de bekende scenarioformules met kleine handmatig berekenbare fixtures. Niet automatisch concluderen dat de uitkomsten fout zijn vóór uitvoering.
- Volgorde: W39 en W40 (onafhankelijke app-logica), daarna gezamenlijke mobiele/Overzicht- en scenarioregressie; gedeelde privacy-/grafiekhelpers en sync na pilotpoort. Fysieke acceptatie blijft open.

## Beperkingen van deze inventarisatie

De lokale uitvoeromgeving kon GitHub niet via Git bereiken (DNS-resolutie van github.com faalde). De GitHub-connector kon de broncode, branch, PR en CI wel lezen. Er is in deze inventarisatie geen nieuwe appcode geschreven of lokaal getest. De ontwikkelafspraken vereisen groene lokale tests vóór een codepush; daarom bevat deze stap uitsluitend documentatie en nieuwe W-nummers. #91 is alleen bewijs voor de broncommit hierboven, niet voor een latere HEAD. Geen SyncData benaderd, geen productiegegevens gebruikt en geen kern-, kluis-, schema-, export-, import- of synchronisatiebestanden gewijzigd.

## Prestatiemeting (WP5.17)

Voer `node tools/meet-prestaties.mjs` uit vanuit de repository. Op 3 december 2026 gemeten met Node 24.22.3 op Linux x64. De appbestanden zijn gemeten op commit `9146bbfeac51fca49d8a8432806ccd6ee3bb0bb4`. Elk resultaat is de mediaan van vijf metingen na één opwarmronde. De invoer bestaat uit synthetische kwartierstanden met 6 kWh afname per volledige dag. Elke meting controleert het aantal volledige dagen en het verwachte totaal.

| Meetstap | 365 dagen, 35.041 gegevensregels | 1.826 dagen, 175.297 gegevensregels |
|---|---:|---:|
| CSV lezen en omzetten naar dagwaarden | 126,7 ms | 571,1 ms |
| Dagwaarden en importrapport verwerken | 3,8 ms | 41,5 ms |
| Analysegegevens opbouwen | 0,9 ms | 2,9 ms |
| Maandreeks berekenen | 1,1 ms | 5,1 ms |

In een afzonderlijke Chromium-proef (151.0.7922.34, 390 × 844 CSS-px, lokale kluis) duurde de invoer van 175.297 regels tot het getoonde importrapport ongeveer 2,0 seconden. Dat omvat Playwright-aansturing en lokale opslag. Bij tien periodestappen terug in Overzicht, afgewisseld met een stap naar voren, duurde de verwerking en opbouw van de DOM mediaan 4,9 ms en maximaal 5,1 ms. Deze meting sluit browserpaint uit. Externe netwerkverzoeken waren geblokkeerd. Waarden op fysieke apparaten en productiegegevens zijn buiten de meetreeks gehouden.

## Historisch bewijs – voorbereiding W39 (vóór branchupdate)

Jaarprognose registreert ontbrekende dagwaarden per grootheid en ontbrekende contractdagen per maand en jaar. Ontbrekende referenties worden niet als nul geschat; alleen volledig gedekte totalen, kosten, grafieken en verwacht saldo worden getoond. Ook Terugleverschaal respecteert ontbrekende dekking. Gasprognose behoudt bekende dagdetails, maar onderdrukt het volledige totaal, band en kosten bij hiaten; geschatte verstreken dagen tellen niet dubbel in de band. Zes gerichte synthetische rekenproeven zijn geslaagd in een geïsoleerde JavaScript-runtime op de gewijzigde bronmodules. Dit is geen Node-suite of Playwright-uitvoering. De volledige lokale tests, pin/precache, browserproeven en onafhankelijke CI op deze kandidaat blijven open. Geen branchupdate zolang de lokale verplichte regressies niet mogelijk zijn.

## W39 CI en voorbereide W40-kandidaat

W39 staat op `6bb89ac677a1c0b518fa379b3cd883e5fa99a7c1` na eenmalig akkoord op afwijking van de lokale testpoort. Actions #93: 135/135 Node, 4/4 Playwright, pin/precache groen. W39-gerichte UI-regressie toegevoegd in deze W40-kandidaat. W40: zes bestaande SVG-renderers delen selectie met één tabstop per grafiek, pijlen/Home/End, zichtbare focus, geen toetsval; heatmap per uur/rij inclusief lege rij; lijnen houden kruisdraad. Drie gerichte navigatietests geslaagd in geïsoleerde JS-runtime, browserregressies voorbereid maar niet uitgevoerd. De lokale DNS-blokkade blijft. Geen branchupdate zonder groene lokale suite of expliciet nieuw akkoord. Vergroting/privacymodus blijven gekoppeld aan de latere Core-pin en fysieke acceptatie.

Aanvullend: drie navigatieproeven inclusief behoud van de uurkolom bij de boven-/ondergrens en zes renderer-/selectieproeven met een minimale DOM-testdouble geslaagd. Dit is geen echte browser of schermlezer.

## W40 CI en WP5.6/WP5.16 mobiele/Overzicht-bundel

Actions #94 op `5c97b0a1546f0e130fd2e53716348a6dd9e9edf9`: 138/138 Node, 6/6 Playwright, pin/precache groen; nieuwe grafiek- en jaarprognose-UI-regressies geslaagd. Tijdelijke CI-testafspraak vastgelegd bij PR #24 (akkoord 3 december 2026). W41: app-specifieke reflow en 44-px-tikvlakken, focusherstel voor expliciet gemarkeerde bediening na render, lege grootheden en ontbrekende termijnkostendekking zichtbaar. Bestaande desktopindelingen, voorkeurssleutels en Core-pin behouden. Nieuwe ontgrendelde browserregressie op 320/390/768/1440 CSS-px, periodeselectie, grafiek/lijst en desktopindeling, focus Analyse en ontbrekend saldo; nog niet uitgevoerd vóór CI. Fysieke zoom 200%, thema's, schermlezer, overige schermen en pilot blijven open.

## W41 CI en W42 scenarioanalyses

Actions #95 op `e5faa485d5c54e22c02f743a21f5f43c3adae6d9`: 138/138 Node, 8/8 Playwright en pin/precache groen. W42: batterij fysieke uurdekking apart van financiële dekking per regeling; nulcapaciteit, rendement, vermogen, hiaten en equivalente cycli; dynamisch uitsluitend complete uurwaarden en prijzen, klokwisseldagen uitgesloten wegens bestaande 24-uurs-cache; warmtepomp warmte/stroom-verhouding voor ruimteverwarming, dekking per ontbrekende bron. Deelresultaten expliciet als bruikbare dagen; geen jaarraming of terugverdientijd bij minder dan een volledig gedekt jaar. Dit is een conservatieve keuze, geen nieuwe tarief- of hardwaremodellering. Tien nieuwe synthetische rekenproeven plus zes bestaande in geïsoleerde JS-runtime op echte rekenmodules geslaagd. Volledige Node-/browserregressie en pin/precache via CI conform tijdelijk akkoord; fysieke acceptatie blijft open.

Aanvullende Playwright-regressie voorbereid: één bruikbare batterij-dag uit twee, zonder contract; fysieke energie-uitkomst behouden, geldbedragen en terugverdientijd niet beschikbaar. Nog niet uitgevoerd vóór CI.

Actions #96 op `ff1e74dd948bc1bad9a7c9176d2f51e6e23ffbf1`: 148/148 Node, pin/precache groen; Playwright 8/9. Batterijregressie faalde op een ambigue locator `Vanaf 2027` (twee KPI's, beide waarde –). De vier KPI-selectors zijn aangescherpt tot exacte titels; assertions en productcode ongewijzigd. Volledige CI opnieuw vereist.

Actions #98 op `b4d2066f5c688fc4784d4e2b2f6ed1057aa88b5f`: 148/148 Node, pin/precache groen, Playwright 12/13. Dynamisch, warmtepomp en gasprognose geslaagd. Herstelproef strandde na offline ontgrendeling op ambigue tekstlocator Overzicht (paginatitel én navigatieknop), vóór laatste meetwaardeassertion. Alle navigatieklikken in de herstelproef gebruiken nu exacte knoprol en naam. Productcode, testdata en verwachte uitkomsten ongewijzigd; offline gegevensbehoud nog niet bewezen. Volledige CI opnieuw vereist.

## W44 – laatste onafhankelijke mobiele/periodencontrole

Historie: maandselectie binnen gegevensbereik na herstel, focusbare tabelregio, Enter/Spatie voor dagdetail met focus op titel, focus terug bij sluiten, 44-px bediening en beperkte reflow voor app-instellingen. W44-browserproef op 320 CSS-px met vier dagtotalen over jaargrens (96 kWh), periodegrenzen, Historie en instellingen Tarieven/Gegevens/Weergave; geen wijziging van gebruikersgegevens buiten synthetische kluis. Bestaande benchmark `tools/meet-prestaties.mjs` wordt binnen dezelfde CI alleen op deze conceptbranch uitgevoerd, geen tijdsdrempel op gedeelde runner. Geen extra workflow. Syntaxcontrole geslaagd, CI nog vereist. Fysieke zoom, contrast, schermlezer, koude offline start, Core-upgrade, sync en privacy blijven open. Geen integrale faseacceptatie.

## WP5.17 – vergelijkende CI-proef

Exacte oorspronkelijke main e53c26b3b31afe9b8839636f88f6f8a61bd70283 (rechtstreeks PR-base/main geverifieerd) versus fase-5-kandidaat. Node: bestaande benchmark uitgebreid naar vijf afwisselende paren per dataset na opwarming, 365/1826 dagen, 35.041/175.297 regels, dezelfde runner; exacte digest van relevante dag-/uurwaarden, bron, periodes en maandtotalen, bekende 6 kWh/dag. Browser: echte lokale versleutelde kluis, Chromium desktop en WebKit telefoonemulatie, vijf paren per dataset/profiel, startup, kluisaanmaak, import, tien periodestappen na drie opwarmrondes, 6,0 kWh per dag, DOM en requestpaden; ruwe samples, min/mediaan/max, >10%-review en extra requests. Serviceworkers geblokkeerd en externe requests afgewezen, geen fysieke/native of offline-updateproef. Browserconfig apart na volledige bestaande suite. Historisch #100 148/148 + 14/14 blijft bewijs op vorige head. Geen productwijziging, Core-upgrade of schemawijziging. Geen WP5.17-acceptatie voor resultaten en beoordeling. Lokaal: node tools/meet-prestaties.mjs <exacte-baseline-checkout>.

## CI #101 – vergelijkende prestatiebevinding en optimalisatie

[CI #101](https://github.com/Gertjun/Energieverbruik/actions/runs/47113078369) exact 6c31be06c4b03adb24e04044c3b5240341a0605d, tree 3438f2a8986abfd83ba7fd3dca62e34d10418a8d: 148/148 Node, 14/14 bestaande browserproeven, 4/4 vergelijkende browserproeven, pin/precache groen; geen skips/failures. 20 Node- en 40 browsersamples, relevante dag-/uur-/maandwaarden exact gelijk (SHA256 2737e1744b8313f9d2db11bb414109de17c04a75651f6d549625f9c4d1b7558d en 3e7bacaf22916f65afa8cc7797ea4361b29be56b3cac314bb41e44d3312d1e71). Node CSV 99,82→149,49 ms (365 dagen), 529,34→805,92 (1826 dagen); importverwerking 4,71→4,60 / 40,06→38,18; overige medianen binnen grens. Browser import desktop 321,42→369,25 en 1387,43→1585,89; telefoon 390,07→427,06 en 1195,57→1344,10. Requests desktop 54/54, telefoon 55/55, extern 2/2; DOM dagoverzicht 338→231 / 383→276 desktop, 314→217 / 359→262 telefoon. Review CSV en UI-import. Bronvergelijking: sinds datakwaliteitsverbetering valideert geldigeTijd elke regel via addDays(datum,0), inclusief Date-constructie, formattering en terugvergelijking. Waarschijnlijke oorzaak, nog te bevestigen met herhaalde CI. Optimalisatie: per import uitsluitend laatst gecontroleerde kalenderdatum en booleaanse uitkomst hergebruiken; geen globale of onbegrensde cache. Iedere regel behoudt exact dezelfde syntactische uur/minuutcontrole; ook ongeldige datum en terugkeer naar eerder bezochte datum blijven afgewezen. Twee regressies voor ongesorteerde/duplicaatregels, fysieke afwijzingsnummers, geldige schrikkeldag, ongeldige eeuwschrikkeldag en onafhankelijke imports. Bestaande import- en rekensemantiek, schema, Core, bronprioriteit en rapportage behouden. Volledige CI inclusief vaste vergelijkende benchmark opnieuw vereist; geen prestatieacceptatie vóór bewijs. Geen merge/publicatie.

## Technische pilotpoort – officiële Core-adoptie

Opdrachtgever heeft 3 december 2026 ingestemd met technische pilotpoort en praktijkgebruik na publicatie. Core 1.6.0 officiële release 3cddf39ff1e145e9b6134449ab55f199d6a1c259. Distributie overgenomen uit onafhankelijk gevalideerde Template #37 (a274fee5985642b944708761f21dc1fa78557220); 6 gewijzigde vendorbestanden, 15 onveranderd, manifest en lock exact. App/cache 1.47.0 ontwikkelkandidaat, schema5 en bestaande prefix/pad/instellingen ongewijzigd. Syncdetails opt-in, mutatietijd uitsluitend hoogste vastgelegde updatedAt uit acht domeincollecties en locatie-instellingen inclusief tombstones, onbekend blijft onbekend; geen administratieve synctijden. Worker controleert scope vóór cachelookup/navigatie; pin en manifest ook precache. Twee unitproeven. WP5.1/2 nog niet tellen vóór actuele CI, validator, negatieve herstel- en syncproeven; WP5.7/8/17/18 open. Geen fysieke PASS, merge of publicatie. #102 op vorige head blijft historische bewijsbasis.
## CI #103 en EA-06 appvalidator

[CI #103](https://github.com/Gertjun/Energieverbruik/actions/runs/47122598853) onafhankelijk groen op c72901d65258bcb3a4824da77a174adc43929e23, tree 09b32ebf364d8ba042f40c00eb8435e0f7ff2037: 152/152 Node, 14/14 functionele browser, 4/4 vergelijkende browser, pin/precache (21 Core, 62 entries), geen fail/skip. Beide meetwaardedigests gelijk; 175297 regels CSV 375,80→389,74ms (+3,71%); klein analyse 1,108→1,264ms (+14,1%) en telefoonimport 272,70→300,40ms (+10,16%) review, geen extra requests. WP5.1 technisch onderbouwd op exacte head. WP5.2 vervolg: opt-in structurele energievalidator voor basiscollecties dagen/contracten, overige bekende collecties en records/IDs, kalender-/uurvorm en typen; oude schema's en minimale tombstones blijven ondersteund. Verdachte numerieke meetwaarden (incl. negatief) niet blokkeren; bestaande controle-engine blijft leidend. Geen volledige semantische validatie van alle historische subvelden; echte bestaande kluizen niet ingezien. Core toekomstige schema-gate behouden. Nieuwe tests op oude synthetische versleutelde kluis, verkeerd wachtwoord, verkeerde app, setData/restore, bytebehoud en recovery, gemockte offline/remote/sync en browserdialoog. Nieuwe precache-entry. Geen wijziging schema, opslagprefix, rekenregels of Core. WP5.2 telt pas na nieuw bewijs. T5 uitgesteld conform akkoord, geen merge/publicatie.
