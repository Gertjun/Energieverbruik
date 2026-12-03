# Energieverbruik

Installeerbare web-app (PWA) om dagelijks het verbruik en de kosten van stroom en gas bij te houden.
Vervangt het Excel-bestand *Gasverbruik.xlsx*. Gebouwd op PWA-Core (`Gertjun/PWA-Core`).

**App:** https://gertjun.github.io/Energieverbruik/

## Waar vind je wat

Elk onderwerp staat op één plek.

| | Vraag | Bestand |
| --- | --- | --- |
| Heden | Waar staan we nu, wat doet de app? | dit bestand, `README.md` |
| Heden | Hoe zit de app in elkaar (opbouw, datamodel, conventies, stijl)? | [`ARCHITECTUUR.md`](ARCHITECTUUR.md) |
| Toekomst | Wat moet of kan er nog gebeuren? | [`ROADMAP.md`](ROADMAP.md) |
| Verleden | Wat is er per versie veranderd? | [`CHANGELOG.md`](CHANGELOG.md) |
| Verleden | Waarom is iets zo gekozen? | [`DECISIONS.md`](DECISIONS.md) |

Werkafspraken voor Claude: [`CLAUDE.md`](CLAUDE.md).

## Stand

Bijgewerkt: 3 december 2026 · versie 1.46.0 · PWA-Core v1.4.0. Fase 5 van het PWA Improvement Program loopt in [concept-PR #24](https://github.com/Gertjun/Energieverbruik/pull/24). Geen nieuwe versie of merge.

- [Fase-5-inventarisatie](docs/PWA-FASE-5.md): status van alle 18 werkpakketten, bronbevindingen, afhankelijkheden en synthetisch testbewijs.
- Op commit `918fe5175899bc9f9acc937c352683da2a2a2af8` slaagde [CI #100](https://github.com/Gertjun/Energieverbruik/actions/runs/47067810251): 148/148 Node, 14/14 Playwright, pin/precache en synthetische prestatiemeting. W39–W44 technisch onderbouwd binnen geteste scope; vergelijkende prestatiemeting en CSV-optimalisatie onafhankelijk groen op #102 (150/150 Node, 14/14 functionele en 4/4 vergelijkende browserproeven). Na akkoord op technische pilotpoort: ontwikkelkandidaat 1.47.0 met Core 1.6.0, syncdetails en mutatietijd; CI #103 groen (152/152 Node, 14/14 functionele en 4/4 vergelijkende browserproeven). Structurele appvalidator en herstel-/syncproeven groen op #104 (157/157 Node, 15/15 functionele en 4/4 vergelijkende browserproeven). Revisiecache aangepast wegens prestatieafwijking; nieuw bewijs vereist. Praktijkgebruik na publicatie, geen acceptatie/merge.
- Core-upgrade, sync-adoptie en fysieke acceptaties blijven open in afwachting van de pilot. Geen appcode gewijzigd in de inventarisatiestap.
- SolarEdge-automatisering wacht op de API-sleutel (W7/W8). De bestaande UI-audit (W38) blijft open.
- Afwijkingen van de gedeelde kern: geen (zie ARCHITECTUUR.md).

## Wat de app doet

- **Eén knop voor alle bestanden** (Invoer → Bestanden inlezen): de app herkent zelf Vattenfall, HomeWizard,
  SolarEdge of de oude Excel. Voorrang bij verschillen: Vattenfall > HomeWizard > Excel > handmatig.
- **Invoer** via de CSV-download van Mijn Vattenfall (stroom per kwartier, gas per uur, of per dag) of de
  CSV-export van de HomeWizard Energy-app (P1-meter, per kwartier). Vattenfall gaat voor.
  Handmatig een dag invullen of een opmerking toevoegen kan ook.
- **Zonne-opbrengst** per dag of per maand uit een SolarEdge-export (monitoringportaal, CSV), of per maand handmatig.
  Met dagwaarden ook zelfvoorzienendheid per dag en week.
- **Eenmalige import** van het oude Excel-bestand (dagverbruik, opmerkingen, temperaturen, termijnbedragen, zonne-opbrengst).
- **Kosten per dag** volgens het Vattenfall-contract met 6 tijdvakken, inclusief vaste kosten,
  energiebelasting, saldering tot 1-1-2027 en de terugleverregeling daarna. Tarieven zijn per contract
  met geldigheidsperiode in te stellen.
- **Overzicht**: kerncijfers en grafieken per dag, week, maand en jaar, steeds vergeleken met vorig jaar, met pijltjes om terug in de tijd te bladeren;
  gas per graaddag; zelfvoorzienendheid van de zonnepanelen; termijnbedragen tegenover de werkelijke kosten.
  Op de laptop kies je rechtsboven de indeling: één kolom, naast elkaar, grafiek en lijst, of alles tegelijk.
- **Historie**: tabel per dag, per maand te bladeren, met ontbrekende dagen gemarkeerd.
  Daarnaast *Maanden* (totalen om naast de Excel te leggen) en *Controle* (verdachte waarden,
  ontbrekende dagen, steekproef, vergelijking met de jaarafrekening en alle imports).
- **Analyse**: zelf grafieken en tabellen samenstellen (verbruik, sluipverbruik, piekvermogen, kosten, weer; per
  dag/week/maand/jaar, per dag van de week, per uur of tijdvak; totaal of gemiddeld per dag), vergelijken met vorig
  jaar, een andere periode of een tweede grootheid. Daarnaast kant-en-klare analyses: heatmap (uur × datum), wat als
  de saldering stopt, eigen verbruik in de zonuren, stooklijn, gas weer-gecorrigeerd, opgeteld verloop door het jaar,
  jaarprognose, top-10, opvallende dagen, goedkopere uren, terugleverschaal, zon tegen instraling, thuisbatterij,
  dynamisch contract, warmtepomp, CO₂-uitstoot en vergelijken met een gemiddeld huishouden (in groepen).
  Niet-representatieve perioden zijn uit te sluiten. Als favoriet bewaren, CSV downloaden.
- **Instellingen** op één plek: Tarieven, Gegevens (export, temperatuurlocatie, back-up) en App en sync
  (met kleurthema en licht/donker per apparaat).
- **Importcontrole**: na elke import een rapport; elke import (de laatste 10) is ongedaan te maken.
- **Temperaturen** worden automatisch opgehaald bij Open-Meteo (gratis, geen account).
- **Export** als CSV (opent in Excel) of JSON.

## Gegevens en privacy

Alle gegevens staan versleuteld op het apparaat en synchroniseren als één versleuteld bestand naar de
private repo `gertjun/SyncData` (pad `energieverbruik/vault.json`). Deze code-repo bevat geen gegevens.

De zonne-opbrengst kan automatisch komen via een GitHub Action in SyncData; de API-sleutel staat alleen als
geheim in SyncData, nooit in deze publieke repo. Hoe dat werkt staat in `ARCHITECTUUR.md`.
