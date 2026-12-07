# SVWS-Import

Web-Client zum Import von Schulverwaltungsdaten in den SVWS-Server.

Dieses README ist bewusst auf Entwickler ausgerichtet (Setup, Architektur, Erweiterung, Betrieb).
Die Anwenderdokumentation entsteht separat unter `docs/`.

## Ziel und Kontext

Die Anwendung importiert Schulverwaltungsdaten in den SVWS-Server: Daten zu Schülern und Lehrkräften, schulische Stammdaten und Kataloge sowie Unterrichtsdaten. Welche Dateiformate möglich sind, hängt vom Import ab (CSV, teils XLSX oder Schild-NRW-Export `.dat`), siehe [Importumfang](#importumfang).

Leitgedanken aus den ADRs:

- SPA im Browser mit Vue 3 + TypeScript
- Keine zusätzliche Backend-Middleware
- Direkte REST-Kommunikation mit SVWS via Basic Auth
- Clientseitige Verarbeitung, Mapping und Validierung
- Modulare Struktur mit Services, Stores und Schemas

## Projektstatus

Es existieren zwei gleichwertige Importpfade:

- Direktimport (`/import` + entitätsspezifische Views/Stores)
- Wizard-Flow (`/wizard`) mit modularem Importansatz

Der Wizard ist implementiert und in aktiver Weiterentwicklung. ADR 0015 ist noch als `Proposed` markiert, wird aber bereits technisch umgesetzt.

## Importumfang

Entwickelt wird gegen den SVWS-Server 1.6.0-SNAPSHOT; Ziel ist die Version 1.6.1.

### Direktimport (Kacheln unter `/import`)

- Schule: Adressdaten und Merkmale (`PATCH /schule/stammdaten`), Teilstandorte (`POST /schule/teilstandort/create`, auch aus der Schuldatei `GET /schuldatei/teilstandorte/{schulnummer}/{idSchuljahresabschnitt}`)
- Schülerdaten und Lehrerdaten (Reiter siehe unten)
- Klassen, Jahrgänge, Fächer, Schuljahresabschnitte (anlegen; den aktuellen Abschnitt der Schule auf den vorherigen oder nächsten umschalten, `PATCH /schule/stammdaten`)
- Floskeln und Ankreuzkompetenzen
- Betriebe (mit Ansprechpartnern)
- Orte und Ortsteile: Orte mit PLZ (CSV oder GeoNames-Datei `DE.txt`, daraus nur NRW) und Ortsteile, `POST /orte/create` bzw. `POST /ortsteile/create`
- Unterricht (Klassen-, Kurs- und Schülerunterricht)
- Teilleistungen: Katalog der Teilleistungsarten
- Weitere Kataloge: Förderschwerpunkte, Fachklassen (BK, SB), Konfessionen, Erzieher- und Telefonarten, Haltestellen, Fahrschülerarten, Entlassgründe, Kindergärten (Schulformen mit Primarstufe), Schulen (auch aus der Landesschulliste)
- Statistik: Platzhalter für fehlende Importe zur amtlichen Schulstatistik
- Abiturdaten für die Statistik (nur GY, GE, BK, SB, WB): Prüfungsfächer, Note, Zulassung; CSV oder Delphi-Dateien `SchuelerAbitur.dat` + `SchuelerAbiFaecher.dat`, Beispiel `schueler-abitur.csv`. Senden erst mit dem neuen Server-Endpunkt (Entwurf: [docs/svws-server/endpunkt-abiturstatistik.md](docs/svws-server/endpunkt-abiturstatistik.md)), bis dahin nur Prüfen

### Statistik-Import (`/statistik-import`)

Für Schulen, die alle Daten aus einem Fremdprogramm als CSV-Dateien in einem Ordner liefern. Aufruf in der Anmeldung über **Neue Statistik-Datenbank aufbauen** (braucht nur die Server-URL); eigene View ohne Navigation. Handbuch: [docs/handbuch/statistik-import.md](docs/handbuch/statistik-import.md).

1. **Schema anlegen:** prüft den Namen (`GET /api/schema/root/exists/{schema}`), legt das Schema an (`POST /api/schema/root/create/{schema}`, mit root-Zugang der MariaDB), initialisiert es mit der Schulnummer (`POST /db/{schema}/schule/init/{schulnummer}` als `Admin` ohne Kennwort), setzt optional das Kennwort von `Admin` und meldet sich als `Admin` am neuen Schema an.
2. **Ordner importieren:** ordnet die Dateien des Ordners den 30 erwarteten Dateien zu (`STATISTIK_DATEIEN` in `models/StatistikImport.ts`) und übernimmt sie in einem Schritt. Jede Datei läuft über den Store ihres Import-Bereichs (`composables/gesamtimportSchritte.ts`); der Schuljahresabschnitt kommt aus `klassen.csv`. Ergebnis je Datei: neu, geändert, vorhanden, Fehler mit den häufigsten Ursachen.

Der Import lässt sich nach Korrektur der Dateien wiederholen: Vorhandene Einträge werden erkannt und nicht doppelt angelegt. Muster für ein Berufskolleg: `examples/statistikdb-bk/`. Der root-Zugang wird nur für den Vorgang abgefragt und nie gespeichert ([ADR 0017](docs/adr/0017-statistik-import-root-zugang.md)).

Im Wizard sind Schüler- und Lehrerstammdaten, Klassen, Jahrgänge, Fächer und Betriebe nutzbar. Ein noch nicht fertiges Modul lässt sich mit `comingSoon: true` sichtbar, aber nicht wählbar machen.

### Reiter der Schülerdaten

| Reiter | Wirkung | Endpunkte (unter `/db/{schema}`) | Beispieldatei in `examples/` |
|---|---|---|---|
| Stammdaten | Schüler anlegen oder überschreiben | `/schueler/…` | `schueler-stammdaten.csv` |
| Schulbesuch | Schulbesuchsdaten ändern | `/schueler/{id}/schulbesuch` | `schueler-schulbesuch.csv` |
| Erzieherdaten | Erzieher anlegen oder überschreiben | `/schueler/erzieher/new/…`, `/erzieher/{id}/stammdaten` | `schueler-erzieher.csv` |
| Telefone | Telefonnummern anlegen oder überschreiben; neue Telefonarten nur nach Entscheidung | `/schueler/{id}/telefone`, `/schueler/{id}/telefon`, `/schueler/telefon/{id}`, `/schule/telefonarten` | `schueler-telefonnummern.csv` |
| Lernabschnittsdaten | Lernabschnitte anlegen oder überschreiben | `/schueler/lernabschnittsdaten`, `/schueler/lernabschnittsdaten/…` | `schueler-lernabschnitte.csv` |
| Vermerke | Vermerke anlegen; neue Vermerkarten nur nach Bestätigung | `/schueler/vermerke`, `/schule/vermerkarten` | `schueler-vermerke.csv` |
| Betriebe | Ausbildungs- und Praktikumsbetriebe eintragen oder überschreiben; neue Betriebe nur nach Entscheidung | `/schueler/schueler-betriebe/…`, `/schule/betriebe`, `/beschaeftigungsarten`, `/lehrer`, `/orte` | `schueler-betriebe.csv` |
| Einwilligungen | „Abgefragt“ und „Zugestimmt“ ändern | `PATCH /schueler/{id}/einwilligungen/{idArt}` | `schueler-einwilligungen.csv` |
| Lernplattformen | „Abgefragt“ und Einwilligung zur Nutzung ändern | `PATCH /schueler/{id}/lernplattformen/{idPlattform}` | `schueler-lernplattformen.csv` |
| Sprachen | Sprachenfolge sowie Sprachprüfungen (HSU, Feststellungsprüfung) anlegen oder überschreiben | `/schueler/{id}/sprachen/…`, `/schueler/{id}/sprache/…` | `schueler-sprachenfolge.csv`, `schueler-sprachpruefungen.csv` |
| KAoA | KAoA-Einträge anlegen oder überschreiben | `/schueler/{id}/kaoa…` | `schueler-kaoa.csv` |

### Reiter der Lehrerdaten

| Reiter | Wirkung | Endpunkte (unter `/db/{schema}`) | Beispieldatei in `examples/` |
|---|---|---|---|
| Stammdaten | Lehrkräfte anlegen | `/lehrer/create` | `lehrkraefte.csv` |
| Personaldaten | Ident-, Akten- und LBV-Nummern sowie Zu- und Abgang ändern | `PATCH /lehrer/{id}/personaldaten` | `lehrer-personaldaten.csv` |
| Abschnittsdaten | Grunddaten je Schuljahresabschnitt anlegen oder überschreiben | `/lehrer/personalabschnittsdaten`, `/lehrer/{id}/personaldaten`, `/schule/schulen` | `lehrer-abschnittsdaten.csv` |
| Stunden und Funktionen | Anrechnungen, Mehr- und Minderleistung anlegen oder überschreiben, Funktionen anlegen | `/lehrer/personalabschnittsdaten/{art}/…`, `/lehrer/funktionen`, `/schule/schulinterne-funktionen` | `lehrer-stunden-funktionen.csv` |
| Lehrämter | Lehrämter, Lehrbefähigungen und Fachrichtungen anlegen; Anerkennungsgrund ändern | `/lehrer/personaldaten/lehramt…`, `/lehrer/{id}/personaldaten` | `lehrer-lehraemter.csv` |
| Unterrichtsfächer | Unterrichtsfächer anlegen oder überschreiben | `/lehrer/personaldaten/unterrichtsfach…`, `/lehrer/{id}/personaldaten/unterrichtsfach`, `/faecher` | `lehrer-unterrichtsfaecher.csv` |
| Einwilligungen | „Abgefragt“ und „Zugestimmt“ ändern | `PATCH /lehrer/{id}/einwilligungen/{idArt}` | `lehrer-einwilligungen.csv` |
| Lernplattformen | „Abgefragt“ und Einwilligung zur Nutzung ändern | `PATCH /lehrer/{id}/lernplattformen/{idPlattform}` | `lehrer-lernplattformen.csv` |

Lehrkräfte werden über Lehrer-ID, sonst Kürzel, sonst Nachname und Vorname zugeordnet; die Lehrerliste der API enthält kein Geburtsdatum. Die Schulleitung (`/lehrer/schulleitung`) wird noch nicht importiert.

Der Teilleistungsarten-Katalog nutzt `/teilleistungsarten`, Beispieldatei `teilleistungsarten.csv`.

Die Spalten der Dateien beschreibt das [Anwenderhandbuch](docs/index.md).

### Grenzen durch den SVWS-Server

Stand der Prüfung gegen 1.6.0-SNAPSHOT (November 2026). Bei neuen Serverversionen prüfen:

| Bereich | Einschränkung |
|---|---|
| Lernabschnittsdaten | Angelegt wird nur mit WechselNr 0. Abschlüsse werden nicht übertragen: `PATCH /abschluesse/…` unterstützt nur GE, SK und PS (Jahrgang 9 und 10, ohne gymnasiale Oberstufe, nur allgemeinbildend). |
| Lehrer-Abschnittsdaten und Stunden | Der Server verhindert weder doppelte Abschnittsdaten noch doppelte Stundeneinträge; SVWS-Import liest deshalb vor jedem Schreiben. Bei Minderleistungen sowie Rechtsverhältnis, Beschäftigungsart und Einsatzstatus prüft er die Gültigkeit im Schuljahr nicht, SVWS-Import tut es. Die Schulform wird nicht geprüft. |
| Lehrämter, Unterrichtsfächer | Der Server verhindert keine doppelten Einträge; SVWS-Import liest vor jedem Schreiben. Ob eine Fachrichtung zum Lehramt passt, wird nicht geprüft. |
| Vermerke | Datum und Verfasser setzt der Server (Tag des Imports, angemeldeter Benutzer). Eine Anfrage mit diesen Feldern lehnt er ab. |
| Einwilligungen, Lernplattformen | Die Einträge je Schüler bzw. Lehrkraft legt der Server selbst an, die API ändert sie nur. Benutzername und Initialkennwort der Lernplattformen sind nicht änderbar. |
| Schüler-Teilleistungen | Keine Endpunkte zum Anlegen. Ändern ist nur über die Notenmodul-Schnittstellen (ENM) möglich, was SVWS-Import nicht nutzt. Der Reiter ist ein Platzhalter. |
| Abiturdaten | Kein Endpunkt zum Anlegen: `PATCH /gost/schueler/{id}/abiturdaten` ändert nur vorhandene Datensätze, `…/abiturdaten/uebertragen` rechnet aus GOSt-Leistungsdaten. Die Kachel prüft nur; Entwurf für `GET`/`PUT /schueler/{id}/abiturstatistik` in [docs/svws-server/endpunkt-abiturstatistik.md](docs/svws-server/endpunkt-abiturstatistik.md). Freischalten über `ABITURSTATISTIK_ENDPUNKT_VORHANDEN` in `services/svwsService.ts`. |

Nicht durch den Server bedingt: Von den Lernplattform-Einwilligungen bleiben Audio- und Videokonferenz bewusst unverändert.

### Server-Beschreibung und Statistikkataloge

`examples/openAPI/server.json` (OpenAPI-Beschreibung) und `examples/openAPI/allinone.json` (Statistikkataloge) sind Kopien vom SVWS-Server. Entwickelt und geprüft wird immer gegen die aktuelle Fassung: Ist ein SVWS-Server erreichbar, der eine neuere Version hat als die Kopie, werden die Kopien ersetzt.

```bash
npm run openapi:update
```

Das Skript lädt beide Dateien von den Adressen `SVWS_OPENAPI` und `SVWS_CATALOGS` aus der `.env` (Vorlage: `.env.example`). Es ersetzt die Kopien, wenn der Server eine neuere Version meldet (`info.version`; ein Release ist neuer als der SNAPSHOT derselben Version) oder bei gleicher Version einen anderen Stand liefert. Einen älteren Server übernimmt es nicht. Ausgegeben werden hinzugekommene und entfallene Endpunkte und Kataloge; danach prüfen, ob `src/` entfallene Endpunkte nutzt.

Eine Version mit `-SNAPSHOT` ist der Entwicklungsstand des nächsten Releases und ändert sich ohne neue Versionsnummer. Änderungen darin (neue, umbenannte oder entfallene Endpunkte und Kataloge) sind für das nächste Release zu bedenken und, wo vorhanden, gleich umzusetzen, ohne Rückfall auf die ältere Version. Beispiel: In 1.6.0-SNAPSHOT heißt der Katalog „Leitungsfunktionen“ jetzt „Schulinterne Funktionen“ (`/schule/schulinterne-funktionen`).

## Tech-Stack

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router (Hash-History)
- Axios
- PrimeVue + PrimeIcons
- AG Grid Community
- PapaParse (CSV)
- read-excel-file (XLSX)

## Voraussetzungen

- Node.js 22+ (erforderlich für Electron-Build; ältere Versionen funktionieren nur für den Web-Build)
- npm 10+ (empfohlen)
- Zugriff auf einen erreichbaren SVWS-Server mit gültigen Zugangsdaten eines Benutzers mit Administratorrechten

## Schnellstart

```bash
npm install
npm run dev
```

Die App läuft dann im Vite-Dev-Server (Standard: `http://localhost:5173`).

## NPM-Skripte

- `npm run dev` startet den Entwicklungsserver
- `npm run build` führt Typecheck (`vue-tsc`) und Production-Build aus
- `npm run preview` startet eine lokale Vorschau des Build-Ergebnisses
- `npm run openapi:update` ersetzt `examples/openAPI/server.json` und `allinone.json` durch die Fassungen des SVWS-Servers, wenn dieser neuer ist – siehe [Server-Beschreibung und Statistikkataloge](#server-beschreibung-und-statistikkataloge)
- `npm run electron:dev` startet die App als Electron-Desktop-App im Entwicklungsmodus (nur Linux)
- `npm run electron:build` baut die Electron-App für die aktuelle Plattform (Linux → AppImage)
- `npm run electron:build:win` baut den Windows-Installer (`.exe` via NSIS) – erfordert `wine` auf Linux
- `npm run release [patch|minor|major]` erhöht die Version, baut Linux (AppImage), Windows (NSIS-Installer) und das Web-App-ZIP, pusht Commit und Tag und legt einen GitHub-Release-Entwurf an – siehe [Release erstellen](#release-erstellen)
- `npm run release:build` baut nur die Release-Dateien in `release/` (ohne Versionserhöhung und Upload)
- `npm run release:github` legt nur den GitHub-Release-Entwurf `v<version>` aus den vorhandenen Dateien in `release/` an

## Electron Desktop-App

Neben dem Betrieb als Web-App im Browser kann SVWS-Import auch als eigenständige Desktop-Anwendung ausgeliefert werden. Grundlage ist [Electron](https://www.electronjs.org/), das die Vue-SPA in einem Chromium-basierten Fenster ausführt – ohne dass ein separater Webserver oder Browser benötigt wird.

### Vorteile gegenüber dem reinen Browser-Betrieb

- Keine CORS-Probleme beim Zugriff auf den SVWS-Server (Electron umgeht Browser-Sicherheitsrestriktionen nicht, aber der Kontext ist kontrollierter)
- Einfache Verteilung als Installer ohne Serverinfrastruktur
- Vertrautes Desktop-Fenster für Endanwender

### Voraussetzungen für den Build

| Zielplattform | Build auf Linux | Zusatzanforderung |
|---|---|---|
| Linux (AppImage) | ✓ nativ | – |
| Windows (NSIS `.exe`) | ✓ Cross-Build | `wine` muss installiert sein |
| macOS (DMG) | ✗ | nur auf macOS möglich |

Auf Ubuntu/Debian kann `wine` wie folgt installiert werden:

```bash
sudo apt install wine
```

### Builds ausführen

```bash
# Nur Linux
npm run electron:build

# Nur Windows
npm run electron:build:win

# Linux + Windows + Web-App-ZIP (ohne Versionserhöhung und Upload)
npm run release:build
```

Die fertigen Pakete landen im Verzeichnis `release/`:

- `SVWS-Import-<version>.AppImage`
- `SVWS-Import-Setup-<version>.exe`
- `SVWS-Import-<version>-webapp.zip`

### Release erstellen

Voraussetzungen:

- `wine` ist installiert (für den Windows-Installer, siehe oben)
- die [GitHub CLI](https://cli.github.com/) ist angemeldet (`gh auth status`, sonst `gh auth login`)
- alle Änderungen sind committet und der Branch hat einen Upstream auf GitHub

Ein Befehl erledigt den kompletten Ablauf:

```bash
npm run release          # patch: 0.3.3 → 0.3.4
npm run release minor    # minor: 0.3.3 → 0.4.0
npm run release major    # major: 0.3.3 → 1.0.0
```

Die Flag-Schreibweise geht auch, braucht aber `--` davor, damit npm das Flag durchreicht: `npm run release -- --minor`.

Das Skript [scripts/release.mjs](scripts/release.mjs) führt nacheinander aus:

1. Prüfen der Voraussetzungen – bricht ab, bevor irgendetwas verändert wird
2. `npm version <patch|minor|major>` – erhöht die Version in `package.json` und `package-lock.json`, erzeugt Commit und Tag `v<version>`
3. `npm run release:build` – baut AppImage, Windows-Installer und Web-App-ZIP nach `release/`
4. `git push --follow-tags` – pusht Commit und Tag
5. `npm run release:github` – legt den Release-Entwurf „Release `<version>`“ mit den drei Dateien an (ohne Release-Notes)

Anschließend auf GitHub unter **Releases** den Entwurf öffnen, Release-Notes eintragen (z. B. über „Generate release notes“) und mit **Publish release** veröffentlichen.

Fehlerfälle:

- **Build schlägt fehl:** Commit und Tag der Versionserhöhung werden lokal zurückgenommen, es wurde nichts gepusht. Fehler beheben und denselben Befehl erneut ausführen.
- **Push oder Upload schlägt fehl:** Die Version ist bereits erhöht und die Dateien liegen in `release/`. Nach Behebung des Problems ohne neuen Build fortsetzen:

  ```bash
  git push --follow-tags
  npm run release:github
  ```

- **Release existiert bereits:** `gh` bricht ab, wenn es für die Version schon ein Release gibt (auch als Entwurf). Dann den Entwurf auf GitHub löschen und `npm run release:github` erneut ausführen.

## Build und Auslieferung

Die Auslieferung erfolgt als statisches Bundle im Verzeichnis `dist/`.

```bash
npm run build
npm run preview
```

Wichtige Build-Eigenschaften:

- Vite-Basispfad ist auf relative Pfade gesetzt (`base: './'`)
- Router nutzt Hash-History, damit statisches Hosting ohne Server-Rewrite funktioniert
- Output wird als statische Dateien ausgeliefert (`index.html`, Assets)

## Architekturüberblick

### Frontend-Architektur

- SPA mit Vue-Komponenten (`views/`, `components/`)
- zentrale Zustände über Pinia-Stores (`stores/`)
- API-Kapselung über Service-Layer (`services/`)
- internes Datenmodell und modulare Importdefinition (`models/`, `schemas/`)

### Routing

- Einstieg über `/#/connect`
- geschützte Routen mit `meta.requiresAuth`
- `/statistik-import` kommt ohne Anmeldung aus (Server-URL aus dem Anmeldeformular) und zeigt mit `meta.ohneNavigation` keine Navigation
- Guard leitet ohne aktive Verbindung auf `connect` zurück
- `meta.bereich` (`import`/`export`) legt den benötigten Bereich fest; wer welche Bereiche nutzen darf, bestimmt `ermittleBereiche()` in `src/models/Berechtigungen.ts` (derzeit nur Administratoren)

### API und Auth

- API-Client wird zur Laufzeit erzeugt (`createApiClient`)
- Basic-Auth-Header wird aus den eingegebenen Credentials gesetzt
- Credentials werden nicht persistent gespeichert (nur im Laufzeitkontext)
- Der root-Zugang der Datenbank für den Statistik-Import gilt nur für einen Vorgang: `createEinmalClient` in `services/apiClient.ts`, Aufrufe in `services/schemaService.ts` (ADR 0017)

## Verzeichnisstruktur (relevant für Entwicklung)

```text
src/
  components/        Wiederverwendbare UI-Bausteine
  components/import/ Wizard-spezifische Schritt-Komponenten
  components/schueler/       Reiter der Schülerdaten und gemeinsame Importtabelle
  components/teilleistungen/ Katalog der Teilleistungsarten
  views/             Seiten (Routing-Ziele)
  stores/            Pinia-Stores (Auth, Wizard, Direktimporte)
  services/          API-Kommunikation, Kataloge, Mapping-Logik
  schemas/           ImportModule-Definitionen (modularer Ansatz)
  models/            Typdefinitionen und Entitätsmodelle
  utils/             Parser und Hilfsfunktionen
  router/            Vue-Router-Konfiguration

docs/adr/            Architecture Decision Records
examples/            Beispielimporte und lokale Testdaten
electron/            Electron-Main-Process (Desktop-Verteilung)
```

## Importkonzepte im Code

### 1) Wizard (modular, bevorzugter Ausbau)

Der Wizard führt in fünf Schritten durch den Import:

1. Modul + Datei wählen
2. Rohdatenvorschau
3. Spalten-Mapping
4. Datenprüfung/Inline-Korrektur
5. Versand

Kernbausteine:

- `stores/wizardStore.ts` für Ablauf- und Zustandssteuerung
- `schemas/*.ts` als deklarative ImportModule-Definitionen
- `utils/rawParser.ts` für formatunabhängiges Einlesen
- `composables/useColumnMatcher.ts` für Mapping-Vorschläge (jedes Zielfeld wird höchstens einmal vergeben)
- `utils/applyMapping.ts` für Überführung in interne Datensätze
- `components/import/*` für Schritt-UI

### 2) Direktimport

Dieser Pfad importiert entitätsspezifisch über eigene Views/Stores und deckt auch Aufgaben ab, die der Wizard nicht abbildet, etwa die Reiter der Schülerdaten.

Gemeinsame Bausteine der neueren Schüler-Reiter:

| Baustein | Aufgabe | Genutzt von |
|---|---|---|
| `utils/schuelerAbgleich.ts` | Schüler über ID oder Name und Geburtsdatum zuordnen; Katalogeinträge über ID oder Name | Vermerke, Einwilligungen, Lernplattformen; Schülerabgleich auch Sprachen, KAoA, Telefone und Betriebe |
| `stores/eintragImport.ts` | `defineEintragStore`: Laden, Prüfen, Überspringen oder Überschreiben, Senden | Sprachen, KAoA, Telefone, Betriebe, Abiturdaten |
| `components/schueler/EintragImportTable.vue` mit `importSpalten.ts` | Werkzeugleiste und Tabelle zu diesen Stores; optional mehrere Dateien gemeinsam (`parseDateien`) und Senden gesperrt (`sendenGesperrt`) | Sprachen, KAoA, Telefone, Betriebe, Abiturdaten |
| `utils/betriebAehnlichkeit.ts` | Ähnliche Betriebe vorschlagen (Telefonnummer, Adresse, Name) | Betriebe |
| `stores/personImport.ts` mit `stores/personAbgleich.ts` | `definePersonImportStore`: Angaben zu vorhandenen Personen ändern; die Zuordnung von Schülern bzw. Lehrkräften ist austauschbar | Einwilligungen und Lernplattformen (Schüler und Lehrkräfte), Personaldaten |
| `components/person/PersonImportTab.vue` | Werkzeugleiste und Tabelle zu diesen Stores | wie oben |
| `components/person/ZustimmungImportTab.vue` mit `stores/zustimmungen.ts` | Ein Import für zwei Kataloge und beide Personenarten | Einwilligungen, Lernplattformen |
| `stores/lehrerAbschnitt.ts` mit `utils/lehrerAbschnittPruefung.ts` | Importe je Lehrkraft und Schuljahresabschnitt | Abschnittsdaten, Stunden und Funktionen |
| `stores/lehrerQualifikation.ts` mit `utils/lehrerQualifikationPruefung.ts` | Importe von Befähigungen und Fächern | Lehrämter, Unterrichtsfächer |
| `utils/lehrerAbgleich.ts` | Lehrkräfte über ID, Kürzel oder Name zuordnen | Reiter der Lehrerdaten außer Stammdaten |
| `components/schueler/importTab.css` | Gemeinsames Layout | Vermerke, Einwilligungen, Lernplattformen, Sprachen, KAoA, Telefone, Betriebe |

Stammdaten, Schulbesuch, Erzieher und Lernabschnittsdaten haben eigene Stores; ihre Tabellen stehen in `views/SchuelerView.vue`.

## Neuen Schüler-Reiter hinzufügen

Für Importe, die je Zeile einen Eintrag zu einem vorhandenen Schüler anlegen oder überschreiben (Vorlage: `stores/kaoa.ts`):

1. Zeilentyp in `models/` anlegen (erweitert `SchuelerImportZeile`)
2. Parser in `utils/csvParser.ts` mit `parseSchuelerZeilen` ergänzen
3. API-Aufrufe in `services/svwsService.ts` ergänzen
4. Fachliche Prüfung als reine Funktion in `utils/` ablegen
5. Store mit `defineEintragStore` definieren
6. Spalten in `importSpalten.ts` ergänzen und `EintragImportTable.vue` in einem Reiter verwenden
7. Reiter in `views/SchuelerView.vue` eintragen, Beispieldatei, Handbuch und `views/HelpView.vue` ergänzen

Vorher im Server-Code prüfen, welche Felder der Server beim Anlegen annimmt und welche Regeln er prüft; die OpenAPI-Beschreibung allein reicht dafür oft nicht.

## Neues Wizard-Importmodul hinzufügen

Der Weg über `schemas/`:

1. Neues Schema in `src/schemas/` anlegen (gemäß `ImportModule`)
2. In `src/schemas/index.ts` registrieren
3. Felddefinitionen inkl. Validierungsregeln und `toApiPayload` bzw. `sende` ergänzen
   - `validate(value, context, row)` kann gegen die beim Hochladen geladenen Kataloge prüfen (`context.kataloge`) und die übrigen Felder der Zeile einbeziehen (Beispiel: PLZ und Ort in `betriebeSchema.ts`)
   - `ergaenzeZeile` trägt abgeleitete Werte ein, die in „Prüfen“ sichtbar sind (Beispiel: `jahrgaengeSchema.ts`)
   - `ladeKataloge` lädt beim Hochladen Daten der Schule, `sende` ersetzt den einzelnen POST bei mehreren Aufrufen, `brauchtAbschnitt` verlangt die Wahl des Zielabschnitts (Beispiel: `klassenSchema.ts`). Liefert `sende` bei einem Fehler eine ID, gilt der Datensatz als angelegt und wird nicht erneut gesendet
4. Modul im Wizard auswählen und End-to-End testen

Wenn ein neuer Entitätstyp einen neuen SVWS-Endpunkt benötigt:

1. Endpoint-Zuordnung in `services/svwsService.ts` (`ENTITY_ENDPOINTS`) ergänzen
2. Payload-Mapping prüfen
3. Fehlerfälle (4xx/5xx) im Wizard-Upload testen

## Fehlerhandling und Validierung

- Validierung ist primär clientseitig (Schema + Fachlogik)
- Fehler werden in der UI sichtbar gemacht
- Technisches Logging erfolgt in der Browser-Konsole
- Serverseitige Validierungsfehler werden pro Datensatz zurück in den Workflow gespiegelt

## Entwicklungsprinzipien

- UI, Geschäftslogik und API-Kommunikation sauber trennen
- Wizard und Direktimport werden beide weiterentwickelt
- Typen strikt halten (TypeScript `strict: true`)

## ADR-Übersicht

Die Architekturentscheidungen sind in `docs/adr/` dokumentiert:

- 0001 SPA mit Vue + TypeScript
- 0002 Build & statische Auslieferung
- 0003 Browserseitige Datenverarbeitung
- 0004 SVWS-REST-Integration
- 0005 Komponentenstruktur
- 0006 Pinia State Management
- 0007 Tabellen-Rendering
- 0008 Validierungsstrategie
- 0009 Fehlerhandling & Logging
- 0010 API-Kapselung
- 0011 Basic Auth Handling
- 0012 Projektstruktur/Modularisierung
- 0013 Routing
- 0014 Einheitliches Datenmodell
- 0015 Import-Wizard UX (Proposed, in Umsetzung)
- 0016 Electron-Konfiguration

## Hinweise für Beiträge

- Kleine, klar abgegrenzte Pull Requests bevorzugen
- Bei Struktur- oder Architekturänderungen passende ADR ergänzen/aktualisieren
- Bei neuen Importfeldern immer mit Beispiel-Dateien aus `examples/` gegenprüfen

## Lizenz

Siehe `LICENSE`.
