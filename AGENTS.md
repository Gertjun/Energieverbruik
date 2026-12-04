# Energieverbruik — ontwikkelinstructies

WP5-documentatiekandidaat, niet formeel geaccepteerd of gemerged. Gebruik de aangewezen WP3/WP4-bronnen uitsluitend voor de geautoriseerde governancevoorbereiding/review; geen impliciete productie-inwerkingtreding. Bestaande geaccepteerde lokale besluiten, strengere regels en officiële app-pin blijven gelden.

## Centrale bronnen en harde grenzen
- [Normen N01–N22](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/INDEX.md), [workflow](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/WORKFLOW.md), [afwijkingen](https://github.com/Gertjun/PWA-Core/blob/4a420711543878e7d41659a43d876c12d4c52b9a/docs/governance/EXCEPTIONS.md); [WP4-Template-toepassing](https://github.com/Gertjun/PWA-Template/blob/87ee0708079bfc874ae05448eff2536af7ed35e9/AGENTS.md). Template is startbasis, geen vervanging van lokaal domeincontract.
- Lees de actuele [lock](pwa-core.lock.json); huidige officiële v1.6.0: [CONTRACTS](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/CONTRACTS.md) inclusief 29 criteria, [DECISIONS](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/DECISIONS.md), [PLATFORM-ACCEPTANCE](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/PLATFORM-ACCEPTANCE.md), [RELEASING](https://github.com/Gertjun/PWA-Core/blob/3cddf39ff1e145e9b6134449ab55f199d6a1c259/docs/RELEASING.md). Bij pinwijziging opnieuw exact contract verifiëren; geen automatische upgrade of nieuwe opt-in. D23–D25/N06/N17 feitelijk gebruik van gedeelde schil/navigatie en koppelflow aantonen, alle toepasselijke veiligheidsvoorwaarden behouden.
- Frameworkloos, modulair, offline-first; Nederlands in UI en begrijpelijke communicatie, Engels in technische namen. Eerst uitleg/voorstel en akkoord bij ontwerpvragen of bestaande data/schema/risico/afwijking. Bescherm app-identiteit, encryptie en gegevensintegriteit: geen gevoelige appdata buiten versleutelde opslag, geen gebruikersdata of tokens in logs, code, tests, screenshots of artifacts; synthetische fixtures. Behoud passkeys, terugval, herstel- en multi-device-/offlinepoorten. App-eigen technische details hieronder en in [ARCHITECTUUR](ARCHITECTUUR.md).
- Preflight actuele main, actieve branches/PR's, releases, issues, CI, [README](README.md), [ROADMAP](ROADMAP.md), [DECISIONS](DECISIONS.md), [CHANGELOG](CHANGELOG.md). Geen direct main-push, force-push, merge, release, tag, publicatie, instellingenwijziging, branchverwijdering, productiegegevens/SyncData of versoepeling zonder toepasselijke expliciete toestemming. Geen toegang tot externe Claude-kopieën afdwingen of synchroniseren; IR08 blijft open. Oude externe HTML/UX-richtlijnen niet als bewezen gelezen behandelen: indien relevant en niet toegankelijk, stop geraakt werk en meld ontbrekende bron. GitHub is leidend. Geen nieuwe norm afleiden uit historische tekst.
- Lokale verplichte tests/releasevolgorde hieronder blijven gelden. Alleen documentatie: geen runtime-/cacheversie of nieuwe runtime-CI waar bestaand beleid dit toestaat; de later vereiste PR en checks niet omzeilen. Geen nieuwe runtimewijziging vanuit WP5. Bij conflict of ontbrekende bron stop geraakt werk en meld beide refs.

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


- **Eerst vragen** als een wijziging bestaande gegevens raakt, het datamodel verandert, de gedeelde kern raakt of ingaat tegen een besluit in `DECISIONS.md`.
- **PWA-Core:** bestanden uit `core-manifest.json` (`js/core/*`, `css/base.css`) pas je hier niet aan. Een fix hoort in `Gertjun/PWA-Core`; meld het.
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

## Versie uitbrengen (na akkoord)
- Versienummer `MAJOR.MINOR.PATCH`: MAJOR als Geert iets moet doen (alle apparaten bijwerken, opnieuw koppelen), MINOR voor een nieuwe functie, PATCH voor een verbetering of foutoplossing.
- Verhoog `version` in `js/config.js` en `VERSION` in `sw.js` gelijk. Nieuwe bestanden staan in `PRECACHE` in `sw.js`.
- Zet de versie bovenaan in `CHANGELOG.md`, in gewone taal en met de W-nummers die erin zijn gebouwd; haal die punten weg uit `ROADMAP.md`.
- Eén commit per versie met een korte Nederlandse boodschap die zegt wat er voor Geert verandert, bijvoorbeeld "Volglijst sorteren via kolomkoppen (3.17.0)". Merge daarna naar `main`.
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
