# PWA Improvement Program · Fase 5 Energieverbruik

De fysieke acceptatie van de Vaste Lasten-pilot is uitgesteld. Deze conceptbranch begint bij de zelfstandige controles van de Energieverbruik-import. De Core-pin blijft voor dit werkpakket op 1.4.0. De Core-upgrade blijft gekoppeld aan de pilotacceptatie.

| Werkpakket | Uitvoering en bewijs |
|---|---|
| WP5.3 | De bestaande analyse-, tarief- en tijdmodules blijven in gebruik. De volledige Node-suite controleert de bestaande rekenregels. |
| WP5.4 | Het importgedrag voor geldige HomeWizard-metingen blijft intact. De regressie controleert een geldige schrikkeldag en het bestaande signaal voor ontbrekende uren. W33 blijft open voor representatieve dagbestanden. |
| WP5.5 | De HomeWizard-import wijst onmogelijke kalenderdagen, uren en minuten af vóór aggregatie en telt de regels mee in het bestaande importrapport. Een synthetisch bestand met drie ongeldige regels houdt hetzelfde geldige dagtotaal. Lege CSV-regels beïnvloeden de getoonde regelnummers niet. Bij een bestand zonder geldige metingen toont Invoer hoeveel regels zijn afgewezen en noemt enkele regelnummers. De lokale Chromium-proef controleert beide paden. Overige datakwaliteitscases blijven open. |
| WP5.15 | In Historie → Controle onderscheidt het importlogboek bestaande meetgegevens van imports waarvoor een rapport is vastgelegd. Een ontbrekend rapport toont geen aantallen of controlestatus. Bestaande herstelopties blijven beschikbaar als de import herstelgegevens heeft. |
| WP5.13 | Controlemeldingen tonen de ernst in tekst en de bron van de betrokken meetwaarde. Na openen van de datum gaat de toetsenbordfocus naar het dagdetail. De mobiele browserproef controleert een HomeWizard-afwijking en het tikvlak op 320 CSS-px. |
| WP5.17 | Nulmeting voor HomeWizard-import, opbouw van analysegegevens, maandaggregatie en periodestappen in Overzicht. Zie de meetopstelling hieronder. |
| WP5.9–5.11 | Referentie met synthetische contractwissel, ontbrekende meetdag en dag zonder contract. Overzicht vermeldt de dekking van de getoonde periode en verklaart een ontbrekend kostentotaal. Tariefregels zijn behouden. W21, W36 en W37 blijven open voor vergelijking met representatieve contractdocumenten en afrekeningen. |

## Prestatiemeting (WP5.17)

Voer `node tools/meet-prestaties.mjs` uit vanuit de repository. Op 3 december 2026 gemeten met Node 24.22.3 op Linux x64. De appbestanden zijn gemeten op commit `9146bbfeac51fca49d8a8432806ccd6ee3bb0bb4`. Elk resultaat is de mediaan van vijf metingen na één opwarmronde. De invoer bestaat uit synthetische kwartierstanden met 6 kWh afname per volledige dag. Elke meting controleert het aantal volledige dagen en het verwachte totaal.

| Meetstap | 365 dagen, 35.041 gegevensregels | 1.826 dagen, 175.297 gegevensregels |
|---|---:|---:|
| CSV lezen en omzetten naar dagwaarden | 126,7 ms | 571,1 ms |
| Dagwaarden en importrapport verwerken | 3,8 ms | 41,5 ms |
| Analysegegevens opbouwen | 0,9 ms | 2,9 ms |
| Maandreeks berekenen | 1,1 ms | 5,1 ms |

In een afzonderlijke Chromium-proef (151.0.7922.34, 390 × 844 CSS-px, lokale kluis) duurde de invoer van 175.297 regels tot het getoonde importrapport ongeveer 2,0 seconden. Dat omvat Playwright-aansturing en lokale opslag. Bij tien periodestappen terug in Overzicht, afgewisseld met een stap naar voren, duurde de verwerking en opbouw van de DOM mediaan 4,9 ms en maximaal 5,1 ms. Deze meting sluit browserpaint uit. Externe netwerkverzoeken waren geblokkeerd. Waarden op fysieke apparaten en productiegegevens zijn buiten de meetreeks gehouden.
