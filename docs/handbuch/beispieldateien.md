# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Beispieldateien

Im Ordner `examples/` des Programmverzeichnisses befinden sich fertige Musterdateien, mit denen Sie die Import-Funktionen direkt ausprobieren können. Alle CSV-Dateien verwenden Semikolon als Trennzeichen und UTF-8 als Zeichensatz.

---

## Unterrichtsdaten

### `unterricht-klassen.csv`

**Verwendung:** Tab [Klassenunterricht](unterricht-klassenunterricht.md) in der Unterricht-Ansicht

Enthält Unterrichtsfächer für die Klassen 5a–10d eines vollständigen Schulhalbjahres (2025/2). Jede Zeile weist einer Klasse ein Fach mit Lehrkraft, Kursart und Wochenstunden zu. Beim Import werden alle aktiven Schüler der jeweiligen Klasse automatisch berücksichtigt.

**Spalten:**

| Spalte | Beispielwert | Erläuterung |
|--------|-------------|-------------|
| `schuljahr` | `2025` | Schuljahr (Anfangsjahr) |
| `abschnitt` | `2` | Halbjahr |
| `klasse` | `5a` | Klassenkürzel |
| `lehrerKuerzel` | `BIES` | Kürzel der unterrichtenden Lehrkraft |
| `kursart` | `PUK` | Kursart (z. B. `PUK` = Pflichtunterricht Klasse) |
| `fach` | `D` | Fachkürzel |
| `wochenstunden` | `4` | Wochenstunden |
| `aufszeugnis` | `true` | Fach erscheint auf dem Zeugnis |

**Auszug:**
```csv
"schuljahr";"abschnitt";"klasse";"lehrerKuerzel";"kursart";"fach";"wochenstunden";"aufszeugnis"
"2025";"2";"5a";"BIES";"PUK";"D";"4";"true"
"2025";"2";"5a";"BIES";"PUK";"M";"4";"true"
"2025";"2";"5b";"BILL";"PUK";"D";"4";"true"
```

---

### `unterricht-kurse.csv`

**Verwendung:** Tab [Kursunterricht](unterricht-kursunterricht.md) in der Unterricht-Ansicht

Enthält Religions- und Wahlpflichtkurse, die als separate Kurse in der Datenbank angelegt werden sollen. Die Datei zeigt verschiedene Kurstypen:
- Einzeljahrgangs-Kurse (z. B. Evangelische Religion für Jg. 5)
- Jahrgangsübergreifende Kurse (z. B. Sport-AG für Jg. 5–7)

**Spalten:**

| Spalte | Beispielwert | Erläuterung |
|--------|-------------|-------------|
| `schuljahr` | `2025` | Schuljahr |
| `abschnitt` | `2` | Halbjahr |
| `kuerzel` | `ER-05` | Eindeutiges Kurskürzel im Abschnitt |
| `lehrerkuerzel` | `BIES` | Kürzel der Kurslehrkraft |
| `kursart` | `PUT` | Kursart (z. B. `PUT` = Pflichtunterricht Teilungsgruppe) |
| `fach` | `ER` | Fachkürzel |
| `jahrgaenge` | `05` oder `05,06,07` | Zulässige Jahrgänge (kommagetrennt) |
| `zeugnisbezeichnung` | `evangelische Religionslehre` | Langtext auf dem Zeugnis |
| `wochenstunden` | `4` | Wochenstunden der Schüler |
| `wochenstundenlehrkraft` | `2` | Wochenstunden der Lehrkraft (kann abweichen) |
| `fortschreibungsart` | `komplett` | Automatische Weiterführung (`keine` / `jghoch` / `jghalten` / `komplett`) |
| `schienen` | _(leer)_ | Schienennummer für Stundenplanung |
| `istepochal` | `false` | Epochalunterricht? |

**Auszug:**
```csv
"schuljahr";"abschnitt";"kuerzel";"lehrerkuerzel";"kursart";"fach";"jahrgaenge";"zeugnisbezeichnung";"wochenstunden";"wochenstundenlehrkraft";"fortschreibungsart";"schienen";"istepochal"
"2025";"2";"ER-05";"BIES";"PUT";"ER";"05";"evangelische Religionslehre";"4";"4";"komplett";"";"false"
"2025";"2";"AG-Sport";"ARAU";"PUT";"SP";"05,06,07";"Abenteuer AG";"4";"2";"jghalten";"";"false"
```

---

### `unterricht-schueler.csv`

**Verwendung:** Tab [Schülerunterricht](unterricht-schuelerunterricht.md) in der Unterricht-Ansicht

Enthält individuelle Leistungsdaten für einzelne Schüler. Jede Zeile steht für einen Schüler und ein Fach. Die Datei zeigt, wie sowohl einfache Fachzuweisungen (ohne Kurs) als auch Kurszuweisungen (mit Kurs-Kürzel) abgebildet werden.

Schüler werden über **Nachname, Vorname und Geburtsdatum** eindeutig identifiziert.

**Spalten:**

| Spalte | Beispielwert | Erläuterung |
|--------|-------------|-------------|
| `nachname` | `Schneider` | Nachname des Schülers (exakt wie in SVWS) |
| `vorname` | `Uwe` | Vorname |
| `geburtsdatum` | `05.07.2006` | Geburtsdatum (Format TT.MM.JJJJ) |
| `schuljahr` | `2025` | Schuljahr |
| `abschnitt` | `2` | Halbjahr |
| `fach` | `M` | Fachkürzel |
| `fachlehrer` | `BIES` | Kürzel des Fachlehrers (optional) |
| `kurs` | `AG-Sport` | Kurskürzel, falls Kurszuweisung gewünscht (optional) |
| `kursart` | `PUK` | Kursart (optional) |
| `jahrgaenge` | `05,06,07` | Jahrgänge (optional, bei Kursen) |
| `note` | `1` | Zeugnisnote (optional) |
| `abiturfach` | _(leer)_ | Abiturfachnummer 1–4 (optional) |
| `wochenstd` | `4` | Wochenstunden (optional) |
| `externeschulnr` | _(leer)_ | Schulnummer bei Kooperationsunterricht (optional) |
| `zusatzkraft` | _(leer)_ | Kürzel einer Zusatzlehrkraft (optional) |
| `wochenstdzusatzkraft` | _(leer)_ | Wochenstunden der Zusatzkraft (optional) |
| `fehlstd` | `0` | Gesamte Fehlstunden (optional) |
| `unentschfehlstd` | `0` | Davon unentschuldigt (optional) |
| `mahnung` | _(leer)_ | Gemahnt? (`J`/`N`, `ja`/`nein` oder `true`/`false`, optional) |
| `mahndatum` | _(leer)_ | Datum der Mahnung (optional) |

**Auszug:**
```csv
"nachname";"vorname";"geburtsdatum";"schuljahr";"abschnitt";"fach";"fachlehrer";"kurs";"kursart"
"Schneider";"Uwe";"05.07.2006";"2025";"2";"M";"BIES";"";"PUK"
"Güler";"Aslı";"01.07.2013";"2025";"2";"SP";"ASH";"AG-Sport";"PUT"
```

---

## Stammdaten

### `lehrkraefte.csv`

**Verwendung:** Import-Bereich → Lehrerdaten

Vollständige Lehrkräfteliste mit persönlichen Daten, Kürzel und Dienstbezeichnung. Diese Datei muss **vor** den Unterrichtsdaten importiert werden, da die Unterrichts-Tabs Lehrerkürzel aus der Datenbank auflösen.

**Wichtige Spalten:** `kuerzel`, `nachname`, `vorname`, `personalTyp` (z. B. `LEHRKRAFT`), `geschlecht` (3 = männlich, 4 = weiblich), `geburtsdatum` (Format JJJJ-MM-TT)

---

### `lehrer-personaldaten.csv`, `lehrer-einwilligungen.csv` und `lehrer-lernplattformen.csv`

**Verwendung:** Import-Bereich → Lehrerdaten → Tab „Personaldaten", „Einwilligungen" bzw. „Lernplattformen"

Angaben zu Lehrkräften aus `lehrkraefte.csv`, zugeordnet über das Kürzel. Die Einwilligungsart `Foto` (für Lehrkräfte) bzw. die Lernplattformen `Moodle` und `IServ` müssen im Katalog der Schule vorhanden sein oder in der Datei angepasst werden. Spalten: siehe [Lehrerdaten anlegen](lehrerdaten-anlegen.md#personaldaten-importieren).

---

### `lehrer-abschnittsdaten.csv` und `lehrer-stunden-funktionen.csv`

**Verwendung:** Import-Bereich → Lehrerdaten → Tab „Abschnittsdaten" bzw. „Stunden und Funktionen"

Angaben zum Schuljahresabschnitt 2026/2 für Lehrkräfte aus `lehrkraefte.csv`. Der Abschnitt muss in SVWS vorhanden sein. Die Funktion `SV-Lehrkraft` muss im Katalog der schulinternen Funktionen stehen oder in der Datei angepasst werden; die Stundengründe sind Beispiele für ein Gymnasium. Spalten: siehe [Lehrerdaten anlegen](lehrerdaten-anlegen.md#abschnittsdaten-importieren).

---

### `lehrer-lehraemter.csv` und `lehrer-unterrichtsfaecher.csv`

**Verwendung:** Import-Bereich → Lehrerdaten → Tab „Lehrämter" bzw. „Unterrichtsfächer"

Lehrämter mit Lehrbefähigungen und Fachrichtungen sowie Unterrichtsfächer zu Lehrkräften aus `lehrkraefte.csv`. Die Fächer `D`, `E` und `M` müssen in SVWS vorhanden sein (z. B. aus `faecher.csv`). Die Befähigungen sind erfunden. Spalten: siehe [Lehrerdaten anlegen](lehrerdaten-anlegen.md#lehraemter-befaehigungen-und-fachrichtungen-importieren).

---

### `faecher.csv`

**Verwendung:** Import-Bereich → Fächer

Vollständiger Fächerkatalog der Schule. Enthält Kürzel, Langbezeichnungen, Zeugnis- und Statistik-Angaben sowie Flags (Fremdsprache, Oberstufenfach, Prüfungsrelevanz usw.).

**Wichtige Spalten:** `kuerzel`, `kuerzelStatistik`, `bezeichnung`, `bezeichnungZeugnis`, `istSichtbar`, `aufZeugnis`, `istFremdsprache`

---

### `teilleistungsarten.csv`

**Verwendung:** Import-Bereich → Teilleistungen → Reiter „Teilleistungsarten"

Übliche Teilleistungsarten wie Klassenarbeiten, Klausuren, Projektarbeit und Sonstige Mitarbeit.

**Spalten:** `bezeichnung`, `sortierung`, `sichtbar`

---

### `jahrgaenge.csv`

**Verwendung:** Import-Bereich → Jahrgänge

Alle Jahrgänge der Schule (Klasse 5 bis Q2). Diese müssen vor Kursen importiert werden, da die Kurs-CSV Jahrgangskürzel referenziert.

**Wichtige Spalten:** `kuerzel` (z. B. `05`, `EF`, `Q1`), `bezeichnung`, `kuerzelStatistik`, `sortierung`

---

### `klassen.csv`

**Verwendung:** Import-Bereich → Klassen

Klassenliste für einen Schuljahresabschnitt mit Klassenlehrkraft, Jahrgang, Parallelität und Folge-/Vorgängerklasse. Muss für den Klassenunterricht-Import vorhanden sein.

**Wichtige Spalten:** `schuljahr`, `abschnitt`, `kuerzel`, `jahrgang`, `parallelitaet`, `folgeklasse`, `klassenlehrer`

---

### `schuelerdaten.csv`

**Verwendung:** Import-Bereich → Schülerdaten

Schüler-Stammdaten mit persönlichen Angaben, Adresse, Klasse, Staatsangehörigkeit und weiteren schulrelevanten Feldern. Schüler müssen vor dem Schülerunterricht-Import vorhanden sein.

**Wichtige Spalten:** `Nachname`, `Vorname`, `geburtsdatum`, `klasse`, `jahrgang`, `status`

---

### `schueler-erzieher.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Erzieherdaten"

Erziehungsberechtigte zu den Schülern aus `schueler-stammdaten.csv`. Jede Zeile ist ein Erzieher-Eintrag mit bis zu zwei Personen und gemeinsamer Adresse; enthält Beispiele für Eltern, Mutter/Vater, Pflege- und Großeltern sowie volljährige Schüler (auch zwei Einträge für einen Schüler). Alternativ kann der Schild-NRW-Export `SchuelerErzieher.dat` geladen werden.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `erzieherart`, `nachname1`, `vorname1`, `staatsangehoerigkeit1`, `nachname2`, `vorname2`, `staatsangehoerigkeit2`, `plz`, `ort`

---

### `schueler-lernabschnitte.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Lernabschnittsdaten"

Lernabschnittsdaten im Schuljahresabschnitt 2026/2 zu den Schülern aus `schueler-stammdaten.csv`, mit Klassen und Klassenlehrkräften aus `klassen.csv`: Gliederung, Organisationsform, Klassenart, Wertung, Wiederholung, Konferenz- und Zeugnisdatum, Fehlstunden und Zeitraum. Alternativ kann der Schild-NRW-Export `SchuelerLernabschnittsdaten.dat` geladen werden. Vorhandene Lernabschnitte werden geändert, fehlende angelegt.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `schuljahr`, `abschnitt`, `jahrgang`, `klasse`, `tutor`, `versetzung`, `fehlstunden`, `fehlstundenunentschuldigt`

---

### `schueler-telefonnummern.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Telefone"

Telefonnummern zu Schülern aus `schueler-stammdaten.csv`. Über Telefonarten, die nicht im Katalog der Schule stehen, entscheiden Sie vor dem Senden. Alternativ kann der Schild-NRW-Export `SchuelerTelefonnummern.dat` geladen werden.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `telefonart` (oder `idTelefonart`), `telefonnummer`

---

### `schueler-betriebe.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Betriebe"

Praktikums- und Ausbildungsbetriebe zu Schülern aus `schueler-stammdaten.csv`. Mit den Betrieben aus `betriebe.csv` zeigt die Datei einen exakten Treffer, eine abweichende Schreibweise mit gleicher Telefonnummer und einen neuen Betrieb, der in zwei Schreibweisen vorkommt.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `betrieb` (oder `idBetrieb`), `plz`, `ort`, `telefon`, `vertragsbeginn`

---

### `schueler-kaoa.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „KAoA"

KAoA-Einträge für Schüler der Jahrgänge 8 bis EF aus `schueler-stammdaten.csv` im Abschnitt 2026/2, mit Beispielen für jede Art von Zusatzmerkmal. Die Schüler brauchen in diesem Abschnitt einen Lernabschnitt.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `schuljahr`, `abschnitt`, `zusatzmerkmal` und je nach Art `anschlussoption`, `berufsfeld`, `ebene4` oder `bemerkung`

---

### `schueler-abitur.csv`

**Verwendung:** Import-Bereich → Kachel „Abiturdaten" (nur GY, GE, SG, FW, WF, HI, BK, SB, WB)

Abiturdaten für die Statistik zu Schülern der Q2 aus `schueler-stammdaten.csv` mit Fächern aus `faecher.csv`: bestanden (einmal mit 5. Abiturfach), zurückgetreten, nicht zugelassen. Die Delphi-Dateien `examples/export/SchuelerAbitur.dat` und `SchuelerAbiFaecher.dat` zeigen das zweite Format; ihre Schüler gehören zu einem anderen Datenbestand.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `ab1` bis `ab4`, `note`, `zugelassen`, `bestanden`

---

### `schueler-abitur-faecher.csv`

**Verwendung:** Import-Bereich → Kachel „Abiturdaten"

Vollständige Abiturdaten für zwei Schüler aus `schueler-stammdaten.csv`: eine Zeile je Fach mit Halbjahresnoten und Prüfungsergebnissen, die Ergebnisse beider Blöcke in der ersten Zeile des Schülers. Die Punktwerte sind erfunden und nicht nach der Prüfungsordnung berechnet.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `fach`, `abiturfach`, `kursart`, `q11_art`, `q11_punkte`

---

### `schueler-sprachenfolge.csv` und `schueler-sprachpruefungen.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Sprachen" → Ansicht „Sprachenfolge" bzw. „Sprachprüfungen"

Sprachenfolge sowie herkunftssprachlicher Unterricht und Feststellungsprüfung zu Schülern aus `schueler-stammdaten.csv`.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `sprache`; bei Prüfungen zusätzlich `pruefungsart`

---

### `schueler-vermerke.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Vermerke"

Vermerke zu Schülern aus `schueler-stammdaten.csv`. Vermerkarten, die nicht im Katalog der Schule stehen, können beim Import zugeordnet oder nach Bestätigung des Datenschutzhinweises neu angelegt werden.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `vermerkart` (oder `idVermerkart`), `vermerk`

---

### `schueler-einwilligungen.csv` und `schueler-lernplattformen.csv`

**Verwendung:** Import-Bereich → Schülerdaten → Tab „Einwilligungen" bzw. „Lernplattformen"

Abfrage- und Zustimmungsstatus zu Schülern aus `schueler-stammdaten.csv`. Die Einwilligungsart `Foto` bzw. die Lernplattform `Moodle` muss im Katalog der Schule vorhanden sein oder in der Datei angepasst werden.

**Wichtige Spalten:** `nachname`, `vorname`, `geburtsdatum`, `einwilligungsart` bzw. `lernplattform` (oder `idEinwilligung` bzw. `idLernplattform`), `abgefragt`, `zugestimmt`

---

### `betriebe.csv`

**Verwendung:** Import-Bereich → Betriebe (für berufsbildende Schulen)

Liste von Ausbildungsbetrieben und Praktikumsstellen mit Adress- und Kontaktdaten.

**Wichtige Spalten:** `name`, `branche`, `plz`, `ort`, `strasse`, `ausbildungsbetrieb`, `praktikumsplaetze`

---

### `ansprechpartner.csv`

**Verwendung:** Import-Bereich → Ansprechpartner (für Betriebe)

Kontaktpersonen zu den Betrieben aus `betriebe.csv`. Die Verknüpfung erfolgt über den Betriebsnamen (`betriebname`).

**Spalten:** `betriebname`, `anrede`, `name`, `rufname`, `telefon`, `email`

---

### `floskeln.csv`

**Verwendung:** Import-Bereich → Floskeln

Textbausteine (Floskeln) für Zeugnisse, ggf. mit Genderplatzhaltern (`&Er%Sie&`, `&Seine%Ihre&`). Können nach Fach, Niveau und Jahrgang gefiltert werden.

**Spalten:** `kuerzel`, `floskeltext`, `floskelgruppe`, `fach`, `niveau`, `jahrgang`

---

## Orte und Ortsteile

Beide Dateiarten werden über die Kachel **Orte und Ortsteile** importiert, siehe [Orte und Ortsteile](orte-ortsteile.md).

| Datei | Reiter | Inhalt |
|-------|--------|--------|
| `orte/orte.csv` | Orte | Muster mit den Spalten `plz`, `ort` und optional `kreis` (Kfz-Kennzeichen, höchstens 3 Zeichen) |
| `orte/DE.zip` | Orte | Postleitzahlen ganz Deutschlands von GeoNames (Stand 04.12.2026); enthält `DE.txt` |
| `ortsteile/plz-ort-ortsteil-*.csv` | Ortsteile | PLZ, Ort und Ortsteile für NRW-Großstädte (u. a. Bielefeld, Dortmund, Düsseldorf, Essen, Köln, Wuppertal) |

Alle Postleitzahlen und Orte in Nordrhein-Westfalen liefert die frei nutzbare Postleitzahlendatei von GeoNames
(Lizenz CC BY 4.0, Quelle: geonames.org): `orte/DE.zip` entpacken (aktuelle Fassung unter
download.geonames.org/export/zip/) und die enthaltene `DE.txt` im Reiter **Orte** auswählen. Die Anwendung übernimmt
daraus nur die Orte in NRW (rund 870 Kombinationen aus PLZ und Ort) und überspringt Großkunden-Postleitzahlen von
Ämtern, Banken und Firmen. Als Kreis wird das Kfz-Kennzeichen des Kreises gesetzt (z. B. `SU` für den Rhein-Sieg-Kreis).
Orte, die schon in der Datenbank stehen, werden als „Vorhanden“ markiert und nicht gesendet.

---

## Schule

Die Dateien werden über die Kachel **Schule** geladen, siehe [Schule: Adressdaten, Teilstandorte und Merkmale](schule.md).

| Datei | Reiter | Inhalt |
|-------|--------|--------|
| `schule-stammdaten.csv` | Adressdaten | Erfundene Bezeichnung, Anschrift und Kontaktdaten; Format mit Kopfzeile und einer Datenzeile |
| `schule-teilstandorte.csv` | Teilstandorte | Drei erfundene Standorte mit den Adressmerkmalen A bis C |
| `schule-merkmale.csv` | Merkmale | Ganztag, bilingualer Unterricht, Talentschule u. a.; Format mit den Spalten `feld` und `wert`. Merkmale, die es an der Schulform nicht gibt, werden gemeldet und übergangen. |

---

## Weitere Kataloge

Die Dateien in `examples/kataloge/` werden über die Kachel **Weitere Kataloge** importiert, siehe [Weitere Kataloge](weitere-kataloge.md).

| Datei | Reiter | Inhalt |
|-------|--------|--------|
| `kataloge/foerderschwerpunkte.csv` | Förderschwerpunkte | Übliche Förderschwerpunkte; bei `GH` und `SH` wird die Bezeichnung aus dem Landeskatalog übernommen |
| `kataloge/fachklassen.csv` | Fachklassen | Zwei Fachklassen mit Schlüssel `101-00` in den Gliederungen `A01` und `A12` (nur BK und SB) |
| `kataloge/konfessionen.csv` | Konfessionen | Konfessionen mit Statistik-Kürzel und Zeugnisbezeichnung |
| `kataloge/erzieherarten.csv` | Erzieherarten | Die Erzieherarten aus `schueler-erzieher.csv` und `Vormund` |
| `kataloge/telefonarten.csv` | Telefonarten | Die Telefonarten aus `schueler-telefonnummern.csv` und `Notfall` |
| `kataloge/haltestellen.csv` | Haltestellen | Erfundene Haltestellen mit Entfernung zur Schule |
| `kataloge/fahrschuelerarten.csv` | Fahrschülerarten | Bus, Bahn, Schülerspezialverkehr, Taxi, Selbstfahrer |
| `kataloge/entlassgruende.csv` | Entlassgründe | Übliche Entlassgründe |
| `kataloge/kindergaerten.csv` | Kindergärten | Die Kindergärten aus `schueler-schulbesuch.csv` mit erfundener Anschrift und ein weiterer (nur Schulen mit Primarstufe) |
| `kataloge/schulen.csv` | Schulen | Erfundene Schulen in NRW (`1…`) und eine sonstige Schule (`9…`) mit Anschrift |

---

## Eigene Dateien vorbereiten

Die Musterdateien können als Vorlage für Ihre eigenen Daten verwendet werden:

1. Öffnen Sie die passende Musterdatei in Excel oder einem Texteditor
2. Passen Sie die Werte an Ihre Schule an (Kürzel, Namen, Abschnitte)
3. Speichern Sie als CSV mit **Semikolon** als Trennzeichen und **UTF-8** als Zeichensatz
4. Laden Sie die Datei in SVWS-Import

> **Hinweis:** Spaltenüberschriften können auch kleingeschrieben werden. Die Anwendung erkennt `LehrerKuerzel`, `lehrerkuerzel` und `lehrer` gleichwertig.

## Zeugnisvorlagen

Vorlagen für Word und LibreOffice mit Beispieldaten liegen in [examples/zeugnisdruck](../../examples/zeugnisdruck/), siehe [Zeugnisdruck mit Word](zeugnisdruck.md#beispielvorlage-grundschule-klasse-1-und-2).

---


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="unterricht-kurszuweisung.html">« Kurszuweisung</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <span></span>
</nav>
