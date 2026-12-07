# Musterdaten für den Statistik-Import: Berufskolleg

Vollständiger Satz CSV-Dateien, wie ihn ein Fremdprogramm für den Statistik-Import liefert.

- Schule: **173186, Berufskolleg am Haspel**, Haspeler Straße 25, 42285 Wuppertal (Schulform BK)
- Teilstandorte: A Haspel (Hauptstandort), B Kothen (Dependance, Schluchtstraße 30)
- Schuljahr 2026/27, 1. Halbjahr (Abschnitt `2026` / `1`)
- Der vorherige Abschnitt (2025/2) wird beim Anlegen des Schemas ergänzt. 14 Schüler mit Status `abschluss` (8) oder `abgang` (9) haben dort ihren Lernabschnitt und eine Entlassung vor den Sommerferien 2026; sie haben keine Klasse im aktuellen Abschnitt. Ihre 10 Klassen für 2025/2 stehen in `klassen.csv` (Spalten `schuljahr`/`abschnitt`); der Import legt jede Klasse im Abschnitt ihrer Zeile an. Maßgeblich für alle übrigen Dateien ist der jüngste Abschnitt der Klassendatei.
- Alle Personen, Betriebe, E-Mail-Adressen und Telefonnummern sind **erfunden**. Domains enden auf `.example`.

Alle Dateien: UTF-8, Semikolon als Trennzeichen, Werte in Anführungszeichen. Spaltennamen wie in den
Beispieldateien der einzelnen Import-Bereiche (`examples/*.csv`).

## Bildungsgänge

| Kürzel | Gliederung | Fachklasse | Bildungsgang | Organisationsform | Jahre |
|--------|-----------|------------|--------------|-------------------|-------|
| AV | A12 | 104-01 | Ausbildungsvorbereitung, Gesundheitswesen | V | 1 |
| KP | B08 | 102-00 | Kinderpflege | V | 2 |
| SA | B08 | 103-00 | Sozialassistenz | V | 2 |
| HG | C03 | 110-00 | Höhere Berufsfachschule Gesundheit und Soziales | V | 2 |
| FS | E05 | 102-01 | Fachschule Sozialwesen, Sozialpädagogik (Erzieher/-in) | V | 3 |
| MF | A01 | 544-00 | Fachklassen Medizinische Fachangestellte | A | 3 |
| KG | A01 | 500-00 | Fachklassen Kaufleute im Gesundheitswesen | A | 3 |

Jahrgänge und Klassen heißen `<Kürzel><Jahr>`, z. B. `KP1`, `FS3`. Der Statistik-Jahrgang ist `01` bis `03`.
Die Kurzbezeichnung der Jahrgänge hat höchstens 2 Zeichen (Vorgabe des Servers): ein Buchstabe je
Bildungsgang und das Jahr, z. B. `P1` für `KP1`, `G1` für `KG1`.

## Kursunterricht

Religionslehre ist Kursunterricht über alle Jahrgänge eines Bildungsgangs, getrennt nach Konfession:
`KR-<Kürzel>` (römisch-katholisch), `ER-<Kürzel>` (evangelisch) und `PP-<Kürzel>` (Praktische Philosophie für
alle anderen), Kursart `PUT`. Dazu kommt der Stützkurs `FU-KPSA` (Förderunterricht, Kursart `SF`) für einen
Teil der Schüler aus Kinderpflege und Sozialassistenz. Erst werden die Kurse angelegt, dann die Schüler über
`unterricht-schueler.csv` zugewiesen.

**Absichtliche Fehler:** Die Kurse `ER-SA` und `PP-MF` haben die Kursart `PUK` (Unterricht im Klassenverband).
Die ist für Kurse nicht zulässig; SVWS-Import meldet beide und legt sie nicht an. Ihre Schüler (9 und 32 Zeilen
in `unterricht-schueler.csv`) melden danach „Kurs nicht gefunden“. Nach Korrektur auf `PUT` lässt sich der
Import wiederholen.

## Dateien in Importreihenfolge

| Datei | Inhalt | Import-Bereich |
|-------|--------|----------------|
| `schule-stammdaten.csv` | Bezeichnung, Anschrift, Kontakt | Schule → Adressdaten |
| `schule-merkmale.csv` | Merkmale für die Statistik (Feld/Wert) | Schule → Merkmale |
| `schule-teilstandorte.csv` | Hauptstandort Haspel, Dependance Kothen | Schule → Teilstandorte |
| `orte.csv` | Wuppertal mit allen PLZ und Umland | Orte |
| `kataloge/konfessionen.csv` | Konfessionen | Weitere Kataloge |
| `kataloge/erzieherarten.csv` | Erzieherarten | Weitere Kataloge |
| `kataloge/telefonarten.csv` | Telefonarten | Weitere Kataloge |
| `kataloge/entlassgruende.csv` | Entlassgründe | Weitere Kataloge |
| `kataloge/fachklassen.csv` | Fachklassen der Bildungsgänge | Weitere Kataloge |
| `jahrgaenge.csv` | Jahrgänge je Bildungsgang mit Gliederung | Jahrgänge |
| `faecher.csv` | Fächer; Lernfelder mit Statistikkürzel `FB` | Fächer |
| `lehrkraefte.csv` | Stammdaten der Lehrkräfte | Lehrer |
| `lehrer-personaldaten.csv` | Personaldaten | Lehrer → Personaldaten |
| `lehrer-abschnittsdaten.csv` | Pflichtstunden, Rechtsverhältnis, Beschäftigungsart, Stammschule 173186 | Lehrer → Abschnittsdaten |
| `lehrer-lehraemter.csv` | Lehramt BK (35), Lehrbefähigungen, Fachrichtung Sozialwesen (70) | Lehrer → Lehrämter |
| `lehrer-unterrichtsfaecher.csv` | Unterrichtsfächer | Lehrer → Unterrichtsfächer |
| `lehrer-stunden-funktionen.csv` | Anrechnungen der Schulleitung | Lehrer → Stunden und Funktionen |
| `klassen.csv` | Klassen mit Klassenlehrkraft, Gliederung, Fachklasse, Organisationsform | Klassen |
| `betriebe.csv` | Ausbildungsbetriebe der Fachklassen | Betriebe |
| `ansprechpartner.csv` | Ansprechpartner der Betriebe | Betriebe |
| `schueler-stammdaten.csv` | Schülerstammdaten | Schüler → Stammdaten |
| `schueler-lernabschnitte.csv` | Lernabschnitt 2026/1 mit Gliederung und Organisationsform | Schüler → Lernabschnitte |
| `schueler-schulbesuch.csv` | Vorige Schule: Abschluss und Entlassjahrgang | Schüler → Schulbesuch |
| `schueler-erzieher.csv` | Eltern der minderjährigen Schüler | Schüler → Erzieher |
| `schueler-telefonnummern.csv` | Mobilnummer, bei Minderjährigen auch Eltern | Schüler → Telefone |
| `schueler-betriebe.csv` | Ausbildungsverträge der Fachklassen MF und KG | Schüler → Betriebe |
| `unterricht-klassen.csv` | Klassenunterricht nach Stundentafel (ohne Religionslehre) | Unterricht → Klassenunterricht |
| `unterricht-kurse.csv` | 22 Kurse: Religionslehre je Bildungsgang, Stützkurs Förderunterricht | Unterricht → Kursunterricht |
| `unterricht-schueler.csv` | Kurszuweisung: jeder Schüler in einem Religionskurs, 15 im Förderkurs | Unterricht → Schülerunterricht |
| `teilleistungsarten.csv` | Teilleistungsarten | Teilleistungen |

Pflicht für den Statistik-Import sind Schulstammdaten, Jahrgänge, Fächer, Lehrkräfte mit Abschnittsdaten,
Klassen sowie Schülerstammdaten und Lernabschnitte.
