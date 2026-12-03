# PWA Improvement Program · Fase 5 Energieverbruik

De fysieke acceptatie van de Vaste Lasten-pilot is uitgesteld. Deze conceptbranch begint bij de zelfstandige controles van de Energieverbruik-import. De Core-pin blijft voor dit werkpakket op 1.4.0. De Core-upgrade blijft gekoppeld aan de pilotacceptatie.

| Werkpakket | Uitvoering en bewijs |
|---|---|
| WP5.3 | De bestaande analyse-, tarief- en tijdmodules blijven in gebruik. De volledige Node-suite controleert de bestaande rekenregels. |
| WP5.4 | Het importgedrag voor geldige HomeWizard-metingen blijft intact. De regressie controleert een geldige schrikkeldag en het bestaande signaal voor ontbrekende uren. W33 blijft open voor representatieve dagbestanden. |
| WP5.5 | De HomeWizard-import wijst onmogelijke kalenderdagen, uren en minuten af vóór aggregatie en telt de regels mee in het bestaande importrapport. Een synthetisch bestand met drie ongeldige regels houdt hetzelfde geldige dagtotaal. Lege CSV-regels beïnvloeden de getoonde regelnummers niet. Bij een bestand zonder geldige metingen toont Invoer hoeveel regels zijn afgewezen en noemt enkele regelnummers. De lokale Chromium-proef controleert beide paden. Overige datakwaliteitscases blijven open. |
| WP5.15 | In Historie → Controle onderscheidt het importlogboek bestaande meetgegevens van imports waarvoor een rapport is vastgelegd. Een ontbrekend rapport toont geen aantallen of controlestatus. Bestaande herstelopties blijven beschikbaar als de import herstelgegevens heeft. |
| WP5.13 | Controlemeldingen tonen de ernst in tekst en de bron van de betrokken meetwaarde. Na openen van de datum gaat de toetsenbordfocus naar het dagdetail. De mobiele browserproef controleert een HomeWizard-afwijking en het tikvlak op 320 CSS-px. |
