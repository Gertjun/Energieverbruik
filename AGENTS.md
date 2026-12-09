# Energieverbruik — ontwikkelinstructies

WP5-documentatiekandidaat; nog niet gemerged of formeel geaccepteerd. WP3/WP4 zijn uitsluitend aangewezen voor deze geautoriseerde governancevoorbereiding/review, niet voor automatische productie-inwerkingtreding. Lokale geaccepteerde besluiten en strengere normen blijven gelden.

## Bronnen en grenzen
- [N01–N22](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/INDEX.md), [workflow](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/WORKFLOW.md), [afwijkingen](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/EXCEPTIONS.md), [Template](https://github.com/Gertjun/PWA-Template/blob/87ee0708079bfc874ae05448eff2536af7ed35e9/AGENTS.md). Gebruik deze verwijzingen, niet een tweede algemene normbron. Preflight actuele main, branches/PR's, releases, issues, CI en lokale [README](README.md), [ROADMAP](ROADMAP.md), [DECISIONS](DECISIONS.md), [ARCHITECTUUR](ARCHITECTUUR.md), [CHANGELOG](CHANGELOG.md).
- Officiële [app-pin](pwa-core.lock.json) bepaalt het technische contract: v1.6.0 [CONTRACTS](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/CONTRACTS.md) (alle 29 criteria), [DECISIONS](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/DECISIONS.md), [PLATFORM-ACCEPTANCE](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/PLATFORM-ACCEPTANCE.md), [RELEASING](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/RELEASING.md). Bij wijziging pin opnieuw verifiëren. Geen lokale Core-fork, impliciete upgrade of nieuwe opt-in; D23–D25/N06/N17 feitelijk toetsen, niet afleiden uit pin/precache.
- Frameworkloos, modulair, offline-first; Nederlandse UI, Engelse technische namen. Communiceer kort en begrijpelijk, zonder onnodig vakjargon; geef zo nodig stapsgewijze gebruikersinstructies. Eerst voorstel en expliciet akkoord bij ontwerpvragen, bestaande gegevens/schema, generieke Core, afwijking of onomkeerbare actie. Geen echte data, tokens, kluizen of SyncData benaderen; geen gevoelige appdata buiten versleutelde opslag of in logs/code/tests/screenshots/artifacts. Behoud passkeys, terugval, herstel, multi-device en offlineacceptatie. Geen directe main-push, force-push of geschiedenis herschrijven; geen merge, release, tag, publicatie, instellingenwijziging, verwijdering of criteria-versoepeling zonder toepasselijke expliciete toestemming.
- GitHub leidend; IR08 externe Claude-kopieën open, geen extra toegangsrechten of externe synchronisatie zonder akkoord. Bij onbereikbare oude HTML/UX-richtlijnen, conflicterende bronnen of onbekende status: stop getroffen werk, meld beide refs. Lokale test-/releasevolgorde blijft gelden; doc-only geen versie/cachebump of onnodige runtime-CI waar bestaand beleid dit toestaat, geen bypass van latere PR-/acceptatiepoorten.

- **Core-eigendom en historische bronnen (WP5A-R05):** bestanden uit `core-manifest.json` (de officiële allowlist, waaronder `js/core/*` en `css/base.css`) niet lokaal wijzigen. Meld een generieke fix in Gertjun/PWA-Core; integratie alleen via afzonderlijk geautoriseerde officiële release/pin en PR. Externe Claude-projectkopieën zijn historische werkbronnen, geen aangetoonde actuele normbron of toegangsrecht; GitHub en de expliciet aangewezen bronnen zijn leidend. Ontbrekende toepasselijke HTML/UX-richtlijnen niet negeren of zelf vervangen: stop het getroffen werk, meld de ontbrekende bron en laat de eigenaar de actuele richtlijn aanwijzen. IR08 blijft open.

## Lokale domein- en acceptatiegrenzen
Behoud meet- en tariefhistorie, bronprioriteit, importafwijzingen/rapportage, W27/W33/W34/W36/W37, schema en oude records; geen afgeleide of verzonnen brongegevens. D1/D3 prestatiebeperkingen blijven specifiek. Lokale testpoort blijft; de historische tijdelijke DNS-afspraak is geen algemene vrijstelling.
Lees [lokale fasevalidatie](docs/PWA-FASE-5.md) met historische refs en beperkingen; geen nieuwe PASS afleiden. IMP T5, WP9.6/WP9.10 en toepasselijke uitzonderingen blijven zoals geaccepteerd; afzonderlijke deploymentcontrole en praktijkacceptatie.

## Behouden lokale werkafspraken
Onderstaande regels zijn uit de vorige CLAUDE-ingang overgebracht; de lokale testcommando's, releasevolgorde en bijzondere werkafspraken blijven behouden. Waar oude toolnamen, commando's, bronstatus of externe projectkopieën niet toepasbaar zijn, geldt de conflictstop hierboven; geen extra bevoegdheid. Gedeelde regels worden niet als tweede centrale norm uitgelegd.

## Begin van een sessie
1. Lees het blok **Stand** in `README.md`, `ARCHITECTUUR.md`, `ROADMAP.md` en `DECISIONS.md`, en van `CHANGELOG.md` alleen de bovenste versies. Lees niet de oude chats.
2. Lees daarna alleen de code die je voor de vraag nodig hebt (meestal `js/config.js`, `js/app.js` en de betrokken bestanden in `js/energie/`).
3. `git fetch origin main` en maak vanaf `main` een branch `claude/<korte-naam>`.

## Tijdens het werk


- **Vaste regels** (datamodel en grafstenen, gegevensversie, CSP en externe diensten, service worker, bestanden aanbieden, stijl): zie `ARCHITECTUUR.md`.
- Ideeën buiten de taak: voorstellen en op `ROADMAP.md` zetten met het volgende vrije W-nummer, niet ongevraagd bouwen.
- Nooit: force-pushen, de geschiedenis herschrijven, branches verwijderen, of iets doen met de data-repository (`gertjun/SyncData`) of tokens.

## Testen (vóór elke push, nooit iets pushen wat niet groen is)
```bash
npm install
npm run test:unit          # unit- en contracttests
npm run test:e2e           # Playwright: de app start zonder fouten
node tools/pin.mjs verify  # PWA-Core-kopie klopt met de pin
node tools/precache.mjs    # service worker bevat de kernbestanden
```
- Geen automatische test voor het onderdeel: open de app in een headless browser op telefoon- (390 × 844) en laptopformaat (1440 × 900), in licht en donker, en controleer dat hij start, dat de console geen fouten toont en dat de wijziging werkt.
- Raakt de wijziging gegevens of synchronisatie: test ook vergrendelen en ontgrendelen, synchroniseren tussen twee apparaten (ook een gelijktijdige wijziging), twee tabbladen tegelijk, en gegevens van de vorige versie laden.
- Groene tests zijn geen apparaattest: noem in de pull request wat Geert op zijn telefoon moet controleren.

## Pull request en akkoord
1. Push de branch (`git push -u origin claude/…`), open een pull request naar `main` en controleer dat de tests op GitHub groen zijn.
2. Meld Geert in gewone taal wat er verandert en wacht op zijn akkoord. Nooit mergen of een versie uitbrengen zonder dat akkoord.
3. Alleen documenten gewijzigd: geen nieuwe appversie, wel via een pull request.

## Versie voorbereiden (na expliciet akkoord)
- Versienummer `MAJOR.MINOR.PATCH`: MAJOR als Geert iets moet doen (alle apparaten bijwerken, opnieuw koppelen), MINOR voor een nieuwe functie, PATCH voor een verbetering of foutoplossing.
- Verhoog `version` in `js/config.js` en `VERSION` in `sw.js` gelijk. Nieuwe bestanden staan in `PRECACHE` in `sw.js`.
- Zet de versie bovenaan in `CHANGELOG.md`, in gewone taal en met de W-nummers die erin zijn gebouwd; haal die punten weg uit `ROADMAP.md`.
- Eén commit per versie met een korte Nederlandse boodschap die zegt wat er voor Geert verandert, bijvoorbeeld "Volglijst sorteren via kolomkoppen (3.17.0)".  Het eerste akkoord is uitsluitend toestemming om de versiecommit op de eigen branch voor te bereiden, geen acceptatie van die nieuwe head. Controleer daarna de definitieve commit/tree, versie/cache en alle bestaande verplichte lokale en GitHub-releasecontroles op die exacte kandidaat; geen oude, overgeslagen of ontbrekende uitslagen als bewijs. Bij gewijzigde head opnieuw de toepasselijke verplichte controles en acceptatie uitvoeren. Vraag pas na positieve technische beoordeling formele acceptatie van de exacte definitieve kandidaat en afzonderlijke expliciete toestemming voor merge én publicatie (ook bij automatische Pages-deployment). Main-vangnetten, deploymentcontrole en praktijkpoorten blijven gelden. Geen D85-uniformering.
- Na het mergen: meld wat er veranderd is, het nieuwe versienummer, nieuwe bestanden of mappen, en wat Geert op zijn telefoon kan controleren ("open de app, tik op 'update beschikbaar' en kijk of …").
- Gaat er na het mergen iets mis (ook rode tests op GitHub): meld het meteen, zet een `git revert` klaar als pull request en zoek daarna rustig de oorzaak.

## Einde van een sessie (altijd)
1. Overschrijf het blok **Stand** in `README.md` (datum, versie, wat is getest, bekende problemen). Geen sessielog: de geschiedenis staat in `CHANGELOG.md`.
2. `ROADMAP.md`: nieuwe taken en open vragen met een vast W-nummer, klare punten eruit.
3. `DECISIONS.md`: onderaan een nieuw besluit `D<n>` voor elke keuze die een volgende sessie moet kennen. Oude besluiten pas je niet aan; een nieuw besluit kan een oud vervangen ("vervangt D12").
4. `ARCHITECTUUR.md` bijwerken als opbouw, datamodel, conventies of stijl veranderen.
5. Neem bijgewerkte documenten op in de eigen branch en latere PR; externe projectkopieën alleen na afzonderlijk geautoriseerde IR08-afstemming (WP6/WP7).

## Migratietrace
[Oorspronkelijke CLAUDE.md](https://github.com/Gertjun/Energieverbruik/blob/a10c65d7336bea7bc1991982aff0c3cfdea33057/CLAUDE.md), exacte basis. Alle niet hieronder genoemde oorspronkelijke regels zijn tekstueel overgebracht naar de lokale sectie; oude bron blijft intact in Git. Geraakte regels (1-based):
- Regel 1: titel → AGENTS.
- Regel 3: oude tool-/portfolio-intro → centraal kader.
- Regel 11: taal/ontwerpstop → centraal kader.
- Regel 12: taal/ontwerpstop → centraal kader.
- Regel 49: externe projectkopie → IR08, overige sessieafronding behouden.
- Regel 13: gedeelde toestemming/Core-eigendom/veiligheidsgrens → centraal kader; strengere lokale regels blijven.
- Regel 14: gedeelde toestemming/Core-eigendom/veiligheidsgrens → centraal kader; strengere lokale regels blijven.
- Regel 40: WP5A-R01 — één versiecommit en lokale volgorde behouden; impliciete opvolgende merge vervangen door expliciete definitieve-headvalidatie, formele acceptatie en afzonderlijke merge-/publicatiepoort.
- Regel 36: kop verduidelijkt als releasevoorbereiding; regel 14 expliciet hersteld in bronkader (WP5A-R05).

## Actuele normreferentie — 9 december 2026

De eerdere kandidaatstatus, WP3/WP4-bronrefs en externe-kopiepassages hierboven zijn historische brontrace. WP5 is formeel geaccepteerd. De definitieve centrale governancenorm is [PWA-Core 6deafef6](https://github.com/Gertjun/PWA-Core/tree/6deafef6ffb1c30d7128018c91231f1fd9d675b1/docs/governance), tree `e088a617d583dc9827bd6c9fabbfe6715a0f07a3`; zie [normaanwijzing](https://github.com/Gertjun/PWA-Core/blob/766bcb39ad5fc405e6b6e2f6e10f3ea0d52472b0/docs/governance-program/PROGRAMMA-STATUS.md#definitieve-normaanwijzing--9-december-2026). Raadpleeg INDEX, WORKFLOW, EXCEPTIONS en de oorspronkelijke [HTML](https://github.com/Gertjun/PWA-Core/blob/6deafef6ffb1c30d7128018c91231f1fd9d675b1/docs/governance/sources/html-best-practices.md) en [UI/UX](https://github.com/Gertjun/PWA-Core/blob/6deafef6ffb1c30d7128018c91231f1fd9d675b1/docs/governance/sources/ui-ux-richtlijnen.md)-richtlijnen voor zover lokaal toepasselijk. IR08 externe documentatiekopieën afgehandeld: niet opnieuw synchroniseren; alle onderliggende eisen, bestaande lokale uitzonderingen en test-/releasepoorten blijven. Bij conflict stop geraakt werk en meld beide refs. Geen nieuwe norm of bevoegdheid. Dit is een documentatie-integratiekandidaat, niet gemerged of gepubliceerd; geen pin-, runtime- of workflowwijziging.
