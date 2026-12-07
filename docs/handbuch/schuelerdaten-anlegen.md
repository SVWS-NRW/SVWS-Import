# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Schülerdaten anlegen


## Ziel

Schülerstammdaten mit persönlichen Angaben, Adresse und Klassenzuordnung über eine CSV- oder XLSX-Datei in SVWS anlegen. Schüler müssen vor dem [Schülerunterricht-Import](unterricht-schuelerunterricht.md) vorhanden sein, da sie dort über Name und Geburtsdatum identifiziert werden.

## Voraussetzungen

- Klassen für den Abschnitt sind bereits angelegt
- Jahrgänge sind vorhanden

## Schritte

1. Öffnen Sie die Kachel **Schülerdaten** im Import-Bereich.
2. Klicken Sie auf **„Datei laden"** und wählen Sie Ihre CSV- oder XLSX-Datei.
3. Prüfen Sie die Vorschautabelle auf korrekte Spaltenerkennung.
4. Führen Sie das Spalten-Mapping durch: ordnen Sie die Quellspalten den SVWS-Feldern zu.
5. Korrigieren Sie rot markierte Pflichtfelder.
6. Wählen Sie, wie mit bereits vorhandenen Schülern verfahren werden soll (siehe unten).
7. Klicken Sie auf **„Alles senden"** und prüfen Sie das Ergebnis in der Spalte **Importstatus**.

### Vorhandene Schüler

Vor dem Senden legen Sie in der Auswahlliste neben „Datei laden" fest, was mit Schülern geschieht, die bereits in SVWS vorhanden sind:

| Auswahl | Wirkung |
|---------|---------|
| **Vorhandene Schüler überspringen** (Standard) | Vorhandene Schüler bleiben unverändert, nur neue werden angelegt. |
| **Vorhandene Schüler überschreiben** | Vorhandene Schüler werden mit den Werten aus der Datei aktualisiert. **Leere Zellen ändern nichts** – vorhandene Daten bleiben dann erhalten. |
| **Schüler immer neu anlegen** | Jede Zeile wird als neuer Schüler angelegt (frühere Arbeitsweise, kann Duplikate erzeugen). |

Ein Schüler gilt als vorhanden, wenn **Nachname, Vorname und Geburtsdatum** übereinstimmen. Enthält die Datei eine Spalte **`Schüler-ID`** (z. B. aus dem Schülerexport), wird stattdessen über die ID zugeordnet; sind Name oder Geburtsdatum zusätzlich angegeben, müssen sie zum Schüler mit dieser ID passen. Gibt es mehrere Schüler mit gleichem Namen und Geburtsdatum, kann nur über die Schüler-ID überschrieben werden.

> **Hinweis:** Abgeglichen wird mit den Schülern des aktuellen Schuljahresabschnitts.

## Aufbau der CSV-Datei

### Pflichtfelder

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `Nachname` | Nachname | `Yılmaz` |
| `Vorname` | Vorname | `Fatima` |
| `geburtsdatum` | Geburtsdatum (TT.MM.JJJJ) | `15.03.2008` |
| `klasse` | Klassenkürzel (muss in SVWS existieren) | `9b` |

### Persönliche Daten (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `Alle Vornamen` | Alle Vornamen vollständig | `Fatima Nur` |
| `geburtsname` | Geburtsname falls abweichend | _(leer)_ |
| `geschlecht` | `m` = männlich, `w` = weiblich, `d` = divers | `w` |
| `geburtsort` | Geburtsort | `Istanbul` |
| `staatsangehörigkeit` | Staatsangehörigkeitsschlüssel (3-stellig) | `TUR` |
| `2. staatsang.` | Zweite Staatsangehörigkeit | `POL` |
| `konfession` | Konfessionsbezeichnung | `islamisch` |
| `konfessionskuerzel` | Konfessionskürzel | `IS` |
| `geburtsland` | Geburtsland | `TUR` |
| `verkehrssprache familie` | Familiensprache | `Türkisch` |
| `zuzugsjahr` | Jahr des Zuzugs nach Deutschland | `2015` |

### Adressdaten (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `straße` | Straßenname | `Rosenstraße` |
| `hausnummer` | Hausnummer | `12a` |
| `postleitzahl` | PLZ | `40210` |
| `wohnort` | Wohnort | `Düsseldorf` |
| `ortsteil` | Ortsteil des Wohnorts (muss im [Ortsteilkatalog](#prüfung-beim-senden) stehen) | `Bilk` |
| `telefon` | Telefonnummer | `0211 445566` |
| `mobil` | Mobilnummer | `0176 12345678` |
| `e-mail` | Private E-Mail | `f.yilmaz@privat.de` |
| `e-mail schule` | Schulische E-Mail | `f.yilmaz@schule.de` |

### Schulbezogene Felder (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `status` | `aktiv`, `abgegangen`, `neuaufnahme` | `aktiv` |
| `jahrgang` | Jahrgangs-Kürzel | `09` |
| `schulgliederung` | Kürzel der Schulgliederung bzw. des Bildungsgangs, `***` = Standard der Schulform | `GY9` |
| `anmeldedatum` | Datum der Anmeldung (TT.MM.JJJJ) | _(leer)_ |
| `aufnahmedatum` | Datum der Aufnahme | `01.08.2023` |
| `externe schulnummer` | Schulnummer der Herkunftsschule | _(leer)_ |
| `masernimpfnachweis` | Nachweis vorhanden? (`ja`/`nein`) | `ja` |
| `keine auskunft an dritte` | Auskunftssperre? (`ja`/`nein`) | `nein` |

### Wohnort prüfen

Nach dem Laden der Datei prüft die Anwendung PLZ und Ort gegen den Ortskatalog. Steht eine Kombination dort nicht, erscheint eine Warnung und die Zellen PLZ und Ort sind gelb markiert. Ohne Eintrag im Katalog würde der Schüler **ohne Wohnort** gespeichert. Mit **„Fehlende Orte prüfen“** entscheiden Sie je Ort, ob er angelegt, durch einen vorhandenen Ort ersetzt oder ohne Wohnort importiert wird; siehe [Orte und Ortsteile](orte-ortsteile.md#fehlende-orte-beim-import-von-personen-und-betrieben).

### Prüfung beim Senden

Klasse, Jahrgang, Ortsteil und Schulgliederung werden beim Senden vor dem ersten Schreiben geprüft. Passt ein Wert nicht, wird die Zeile **nicht** importiert; die Meldung steht beim Importstatus. Leere Zellen sind erlaubt.

- **Klasse:** Das Kürzel muss im gewählten Schuljahresabschnitt vorhanden sein.
- **Jahrgang:** Das Kürzel (schulintern oder Statistik-Kürzel) muss in SVWS vorhanden sein.
- **Ortsteil:** Er muss zum Wohnort (PLZ und Ort) im Ortsteilkatalog der Schule stehen. Fehlende Ortsteile legen Sie vorher über die Kachel **Orte und Ortsteile** an.
- **Ortsteil beim Überschreiben:** Eine Zeile nur mit `ortsteil` (ohne PLZ und Ort) bezieht sich auf den bisherigen Wohnort. Ist `ortsteil` leer, bleibt der vorhandene Ortsteil erhalten, solange sich der Wohnort nicht ändert. Bei einem neuen Wohnort wird er entfernt.
- **Schulgliederung:** Das Kürzel muss im Schuljahr des gewählten Abschnitts gültig sein. Sie wird im Lernabschnitt dieses Abschnitts gespeichert.

### Klasse, Jahrgang und Lernabschnitt

`klasse`, `jahrgang` und `schulgliederung` gehören zum Lernabschnitt des gewählten Schuljahresabschnitts. Hat ein vorhandener Schüler dort noch keinen, wird er beim Überschreiben angelegt:

- Die Zeile braucht einen `jahrgang` oder eine `klasse`, der ein Jahrgang zugeordnet ist. Ist nur die Klasse angegeben, wird deren Jahrgang übernommen.
- Andere Angaben werden nicht aus der Klasse oder einem früheren Abschnitt übernommen.
- Fehlt der Jahrgang, wird die Zeile mit einer Meldung abgelehnt; der Schüler bleibt unverändert.
- Enthält die Zeile weder Klasse noch Jahrgang noch Schulgliederung, wird kein Lernabschnitt angelegt.

## Beispieldatei

Unter `examples/schuelerdaten.csv` finden Sie eine vollständige Schülerliste. Ein Auszug:

```csv
"Nachname";"Vorname";"geschlecht";"geburtsdatum";"klasse";"jahrgang";"status"
"Yılmaz";"Fatima";"w";"15.03.2008";"9b";"09";"aktiv"
"Müller";"Anna";"w";"12.04.2007";"10a";"10";"aktiv"
```

## Häufige Fehler und Lösungen

| Fehlermeldung | Ursache | Lösung |
|---------------|---------|--------|
| Jahrgang „…“ ist in SVWS nicht vorhanden | Jahrgangskürzel stimmt nicht überein, z. B. `9` statt `09` | Jahrgänge zuerst importieren, Kürzel angleichen |
| Pflichtfeld `Nachname` fehlt | Spalte nicht gemappt oder leer | Mapping prüfen |
| Klasse „…“ ist im gewählten Schuljahresabschnitt nicht vorhanden | Klassenkürzel stimmt nicht überein | Klassen zuerst importieren, Kürzel angleichen |
| Ungültiger Geschlechtswert | Wert ist nicht `m`, `w` oder `d` | Korrekte Werte verwenden |
| Schüler beim Unterrichtsimport nicht gefunden | Name oder Geburtsdatum weicht ab | Schreibweise exakt angleichen |
| Schüler nicht eindeutig | Mehrere Schüler mit gleichem Namen und Geburtsdatum | Spalte `Schüler-ID` ergänzen |
| Schüler-ID passt nicht zu Name/Geburtsdatum | ID gehört zu einem anderen Schüler | ID oder Name prüfen |

## Erzieherdaten importieren

Im Tab **„Erzieherdaten"** der Schüler-Ansicht werden Erziehungsberechtigte zu bereits vorhandenen Schülern importiert. Die Schüler werden – wie beim Schulbesuch – über **Nachname + Vorname + Geburtsdatum** gesucht (Spalte „Abgleich").

Unterstützte Dateien:

- die CSV-Datei im Format von `examples/schueler-erzieher.csv`
- der Schild-NRW-3-Export **`SchuelerErzieher.dat`** (Pipe-getrennt, Spalten wie `Nachname 1.Person`, `E-Mail 2. Person`)

Eine Zeile entspricht einem Erzieher-Eintrag mit **bis zu zwei Personen** (z. B. Mutter und Vater) und einer gemeinsamen Adresse. Für einen Schüler können mehrere Zeilen vorkommen (z. B. getrennt lebende Eltern).

| Spalte | Beschreibung | Beispiel |
|--------|-------------|----------|
| `nachname`, `vorname`, `geburtsdatum` | Schüler (Pflicht) | `Müller`, `Anna`, `12.04.2007` |
| `erzieherart` | Art des Eintrags | `Eltern`, `Mutter`, `Schüler ist volljährig` |
| `anrede1`, `titel1`, `nachname1`, `vorname1`, `email1` | 1. Person (Name Pflicht) | `Frau`, `Dr.`, `Müller`, `Sabine` |
| `staatsangehoerigkeit1` | Staatsangehörigkeit der 1. Person | `DEU` |
| `anrede2`, `titel2`, `nachname2`, `vorname2`, `email2` | 2. Person (optional) | `Herr`, `Müller`, `Thomas` |
| `staatsangehoerigkeit2` | Staatsangehörigkeit der 2. Person | `TUR` |
| `strasse`, `hausnummer`, `hausnummerzusatz` | Gemeinsame Adresse | `Westfalenstraße`, `15` |
| `plz`, `ort`, `ortsteil` | Wohnort aus dem Ortskatalog | `44137`, `Dortmund` |
| `anschreiben` | Erhält Anschreiben (`J`/`N`) | `J` |
| `bemerkungen` | Freitext | |

Hinweise:

- **Staatsangehörigkeit**: Angegeben werden kann der ISO-3-Code (`DEU`), der DEStatis-Schlüssel (`000`), die Bezeichnung (`deutsch`) oder direkt die Katalog-ID aus `allinone.json`. Gesendet wird immer die Katalog-ID; unbekannte Werte werden rot markiert.
- **Unbekannte Erzieherarten** werden in der Tabelle mit ✚ markiert und beim Senden im Katalog der Schule angelegt.
- **PLZ/Ort**, die nicht im Ortskatalog stehen, werden mit ⚠ markiert; der Eintrag wird dann ohne Wohnort gespeichert. Über **„Fehlende Orte prüfen“** können Sie die Orte vorher anlegen oder durch vorhandene ersetzen; siehe [Orte und Ortsteile](orte-ortsteile.md#fehlende-orte-beim-import-von-personen-und-betrieben).
- **Bereits vorhandene Erzieher**: Ist die 1. Person (gleicher Nach- und Vorname) beim selben Schüler schon eingetragen, entscheidet die Auswahl neben „Datei laden":

| Auswahl | Verhalten | Status |
|---------|-----------|--------|
| **Vorhandene Erzieher überspringen** (Standard) | Die Zeile wird nicht importiert – ein erneuter Import erzeugt keine Dubletten | ⏭ Übersprungen |
| **Vorhandene Erzieher überschreiben** | Der vorhandene Eintrag wird mit den Werten aus der Datei aktualisiert; leere Felder lassen vorhandene Werte unverändert. Die 2. Person wird aktualisiert, wenn sie (gleicher Name) schon existiert, sonst im Eintrag ergänzt. | ✎ Überschrieben |
| **Erzieher zusätzlich anlegen** | Es wird immer ein neuer Erzieher-Eintrag angelegt | ✔ Gesendet |

## Lernabschnittsdaten importieren

Im Tab **„Lernabschnittsdaten"** der Schüler-Ansicht werden die Daten eines Schülers zu einem Schuljahresabschnitt eingelesen: Klasse, Jahrgang, Klassenlehrkraft/Tutor, Gliederung, Förderschwerpunkte, Versetzung, Fehlstunden, Konferenz- und Zeugnisdatum usw. Die Schüler werden über **Nachname + Vorname + Geburtsdatum** oder über die **Schüler-ID** gesucht (Spalte „Abgleich").

Unterstützte Dateien:

- die CSV-Datei im Format von `examples/schueler-lernabschnitte.csv`
- der Schild-NRW-Export **`SchuelerLernabschnittsdaten.dat`** (Pipe-getrennt, Spalten wie `Jahr`, `Abschnitt`, `SummeFehlstd`)

> **Einschränkungen**
>
> - **Nur bekannte Schuljahresabschnitte:** Zeilen zu einem Schuljahresabschnitt, den der SVWS-Server noch nicht kennt, werden rot markiert (✘ in der Spalte „Abschnitt"). Fehlende Abschnitte können vorher unter [Schuljahresabschnitte anlegen](schuljahresabschnitte-anlegen.md) ergänzt werden.
> - **Abschlüsse** (`allg.-bildender Abschluss`, `berufsbez. Abschluss`) werden angezeigt, aber nicht übertragen. Der SVWS-Server bietet das bisher nur für einen kleinen Teil der Fälle an (Gesamt-, Sekundar- und Primusschulen, Jahrgang 9 und 10).
> - **Fachklasse** und **Schwerpunkt** (Berufskolleg) werden nicht eingelesen.

### Fehlende Lernabschnitte anlegen

Hat ein Schüler im Schuljahresabschnitt noch keinen Lernabschnitt, legt SVWS-Import ihn an (Status **✔ Angelegt**).

- Die Zeile braucht einen `jahrgang` oder eine `klasse`, der ein Jahrgang zugeordnet ist. Ist nur die Klasse angegeben, wird deren Jahrgang übernommen.
- **Alle anderen Angaben** wie Gliederung, Klassenlehrkraft oder Klassenart werden **nicht** aus der Klasse oder einem früheren Abschnitt übernommen. Tragen Sie sie in der Datei ein.
- Angelegt werden kann nur der Abschnitt mit WechselNr `0` (Spalte leer). Weitere Abschnitte nach einem Klassenwechsel lassen sich nur ändern, wenn sie schon vorhanden sind.

| Spalte (CSV) | Schild-Spalte | Beschreibung | Beispiel |
|--------------|---------------|-------------|----------|
| `schuelerid` | – | Optional, hat Vorrang vor Name + Geburtsdatum | `625` |
| `nachname`, `vorname`, `geburtsdatum` | gleich | Schüler (Pflicht ohne Schüler-ID) | `Müller`, `Anna`, `12.04.2007` |
| `schuljahr`, `abschnitt` | `Jahr`, `Abschnitt` | Schuljahresabschnitt (Pflicht, muss in SVWS vorhanden sein) | `2026`, `2` |
| `wechselnr` | – | Nur bei Klassenwechsel innerhalb des Abschnitts (leer = aktueller Lernabschnitt) | `1` |
| `jahrgang`, `klasse` | gleich | Jahrgangs- und Klassenkürzel (Klasse des jeweiligen Abschnitts) | `10`, `10a` |
| `tutor` | `Klassenlehrer` | Kürzel der Lehrkraft | `FRIT` |
| `schulgliederung` | gleich | Gliederung, z. B. `GY9`, `***` = Standard | `***` |
| `organisationsform` | `OrgForm` | Schlüssel der Organisationsform | `1` |
| `klassenart` | gleich | Kürzel der Klassenart | `RK` |
| `epJahre` | `eingangsphase` | Besuchsjahre in der Schuleingangsphase, `1`–`3`. Der Server ändert sie nur in den Jahrgängen 1 und 2. Ab der Sekundarstufe I gehören sie in den Schulbesuch (`grundschuleJahreEingangsphase`) | `2` |
| `foerderschwerpunkt`, `foerderschwerpunkt2` | `Förderschwerpunkt`, `2. Förderschwerpunkt` | Kürzel aus dem Förderschwerpunkt-Katalog der Schule | `LB` |
| `schwerbehinderung` | `Schwerstbehinderung` | `J`/`N` | `N` |
| `gewertet`, `wiederholung` | `Wertung`, `Wiederholung` | `J`/`N` | `J`, `N` |
| `versetzung` | gleich | Versetzungsvermerk: `V`, `VN`, `VV`, `FR`, `N`, `NP`, `A`, `BE`, `BS`, `VP` (je nach Schulform) | `V` |
| `abschlussart` | `Abschluss` | Art des Abschlusses (Zahl) | `0` |
| `konferenzdatum`, `zeugnisdatum` | gleich | Datum (TT.MM.JJJJ) | `26.01.2027` |
| `zeugnisart` | gleich | Höchstens 5 Zeichen | |
| `fehlstunden`, `fehlstundenunentschuldigt` | `SummeFehlstd`, `SummeFehlstd_unentschuldigt` | Ganze Zahlen | `12`, `2` |
| `fehlstundengrenzwert` | `Fehlstunden-Grenzwert` | Ganze Zahl (Berufskolleg) | |
| `datumvon`, `datumbis` | `Datum von`, `Datum bis` | Zeitraum des Lernabschnitts | `01.08.2026` |

Hinweise:

- **Kataloge je Schuljahr:** Gliederung, Organisationsform und Klassenart werden mit dem Katalog geprüft, der im Schuljahr der Zeile gültig war. Ein Wert, der in diesem Schuljahr nicht (mehr) gültig ist – z. B. Klassenart `IL` nach 2018 –, wird rot markiert. Leeren Sie die Zelle, wenn der Wert nicht übernommen werden soll.
- **Unbekannte Kürzel** (Klasse, Jahrgang, Lehrkraft, Förderschwerpunkt, Versetzungsvermerk) werden rot markiert und müssen vor dem Senden korrigiert werden.
- **Leere Zellen ändern nichts** – vorhandene Werte im Lernabschnitt bleiben erhalten.
- Die Auswahl in der folgenden Tabelle betrifft nur vorhandene Lernabschnitte; fehlende werden immer angelegt.
- Lernabschnitts-Dateien, die versehentlich im Tab „Stammdaten" geladen werden, öffnen sich automatisch im Tab „Lernabschnittsdaten".

| Auswahl | Verhalten | Status |
|---------|-----------|--------|
| **Vorhandene Lernabschnitte überschreiben** (Standard) | Der vorhandene Lernabschnitt wird mit den nicht leeren Werten der Datei aktualisiert | ✎ Überschrieben |
| **Vorhandene Lernabschnitte überspringen** | Die Zeile wird nicht übertragen | ⏭ Übersprungen |

## Vermerke importieren

Im Tab **„Vermerke"** der Schüler-Ansicht werden Vermerke zu vorhandenen Schülern angelegt. Eine Zeile entspricht einem Vermerk. Die Schüler werden über **Nachname + Vorname + Geburtsdatum** oder über die **Schüler-ID** gesucht (Spalte „Abgleich").

| Spalte | Beschreibung | Beispiel |
|--------|-------------|----------|
| `schuelerid` | Optional, hat Vorrang vor Name + Geburtsdatum | `625` |
| `nachname`, `vorname`, `geburtsdatum` | Schüler (Pflicht ohne Schüler-ID) | `Müller`, `Anna`, `12.04.2007` |
| `idVermerkart` | ID der Vermerkart, optional, hat Vorrang vor der Bezeichnung | `2` |
| `vermerkart` | Bezeichnung aus dem Katalog der Schule (Pflicht ohne ID) | `Allgemein` |
| `vermerk` | Text des Vermerks (Pflicht), auch `bemerkung` oder `text` | `Gespräch mit den Eltern` |
| `datum` | Wird nur angezeigt, **nicht übertragen** | `12.09.2026` |

Beispieldatei: `examples/schueler-vermerke.csv`. Die darin verwendeten Vermerkarten müssen an den Katalog der Schule angepasst werden. Mehrzeilige Texte stehen in der CSV-Datei in Anführungszeichen.

Hinweise:

- **Datum und Verfasser** setzt der SVWS-Server selbst: Tag des Imports und angemeldeter Benutzer. Soll das ursprüngliche Datum erhalten bleiben, muss es im Vermerktext stehen.
- **Vermerkarten** werden nie automatisch angelegt (siehe unten). Stehen ID und Bezeichnung in der Zeile, müssen sie zusammenpassen. Eine unbekannte ID ist ein Fehler.
- Der Schild-NRW-Export `SchuelerVermerke.dat` kann geladen werden. Enthält er keine Spalte mit dem Vermerktext, werden die Zeilen rot markiert; der Text kann in der Tabelle ergänzt werden.
- Ob ein Vermerk bereits vorhanden ist, wird an **Vermerkart und Text** erkannt:

| Auswahl | Verhalten | Status |
|---------|-----------|--------|
| **Vorhandene Vermerke überspringen** (Standard) | Gleiche Vermerke werden nicht erneut angelegt – ein wiederholter Import erzeugt keine Dubletten | ⏭ Übersprungen |
| **Vermerke immer neu anlegen** | Jede Zeile wird als neuer Vermerk angelegt | ✔ Angelegt |

### Datenschutz

> **Vermerke sind Freitext.** Importieren Sie nur Inhalte, die Ihre Schule speichern darf, und prüfen Sie die Texte vorher, besonders bei Altdaten aus anderen Programmen. Besonders geschützt sind unter anderem Angaben zur Gesundheit, zur Religion oder Weltanschauung, zur ethnischen Herkunft, zu politischen Meinungen und zum Sexualleben (Art. 9 DSGVO).

### Neue Vermerkarten

Steht eine Vermerkart nicht im Katalog der Schule, erscheinen die Zeilen mit **⚠ Neue Vermerkart** und werden zunächst nicht gesendet. Über **„Prüfen"** entscheiden Sie für jede neue Vermerkart:

| Entscheidung | Wirkung |
|--------------|---------|
| **Nicht importieren** (Voreinstellung) | Die Zeilen werden nicht gesendet |
| **Vorhandener Vermerkart zuordnen** | Die Vermerke werden unter der gewählten Vermerkart angelegt, z. B. bei Tippfehlern und Schreibvarianten |
| **Neu im Katalog anlegen** | Die Vermerkart wird beim Senden angelegt (höchstens 30 Zeichen) |

Zum Anlegen müssen Sie den Datenschutzhinweis bestätigen. Mit einer neuen Vermerkart speichert die Schule eine neue Art von Informationen über Schülerinnen und Schüler. Wenn Sie unsicher sind, ob das zulässig ist, brechen Sie ab und fragen Sie die Schulleitung oder die zuständigen Datenschutzbeauftragten. Die Bestätigung macht eine unzulässige Speicherung nicht zulässig; sie wird auch nicht protokolliert.

Die Entscheidungen gelten nur für die geladene Datei. Die Vermerkart wird erst angelegt, wenn ein Vermerk mit ihr gesendet wird.

## Einwilligungen und Lernplattformen importieren

In den Tabs **„Einwilligungen"** und **„Lernplattformen"** der Schüler-Ansicht wird je Schüler festgehalten, ob die Einwilligung **abgefragt** und ob **zugestimmt** wurde. Eine Zeile entspricht einem Schüler und einer Einwilligungsart bzw. Lernplattform. Die Schüler werden über **Nachname + Vorname + Geburtsdatum** oder über die **Schüler-ID** gesucht (Spalte „Abgleich").

| Spalte | Beschreibung | Beispiel |
|--------|-------------|----------|
| `schuelerid` | Optional, hat Vorrang vor Name + Geburtsdatum | `625` |
| `nachname`, `vorname`, `geburtsdatum` | Schüler (Pflicht ohne Schüler-ID) | `Müller`, `Anna`, `12.04.2007` |
| `idEinwilligung` | Nur Tab „Einwilligungen": ID der Einwilligungsart, optional, hat Vorrang vor dem Namen (auch `idEinwilligungsart`) | `7` |
| `einwilligungsart` | Nur Tab „Einwilligungen": Bezeichnung oder Schlüssel aus dem Katalog der Schule (Pflicht ohne ID) | `Foto` |
| `idLernplattform` | Nur Tab „Lernplattformen": ID der Lernplattform, optional, hat Vorrang vor dem Namen | `3` |
| `lernplattform` | Nur Tab „Lernplattformen": Bezeichnung aus dem Katalog der Schule (Pflicht ohne ID) | `Moodle` |
| `abgefragt` | `J`/`N` | `J` |
| `zugestimmt` | `J`/`N`; bei Lernplattformen die Einwilligung zur Nutzung | `N` |

Beispieldateien: `examples/schueler-einwilligungen.csv` und `examples/schueler-lernplattformen.csv`. Die darin verwendeten Namen `Foto` und `Moodle` müssen an den Katalog der Schule angepasst werden.

Hinweise:

- Vorhandene Werte werden überschrieben. **Leere Zellen ändern nichts**; mindestens eine der Spalten `abgefragt` und `zugestimmt` muss gefüllt sein.
- **Zuordnung über die ID:** Ist eine ID angegeben, wird darüber zugeordnet, sonst über den Namen. Stehen beide in der Zeile, müssen sie zusammenpassen. Ist ein Name im Katalog mehrfach vorhanden, ist die ID nötig.
- Einwilligungsarten und Lernplattformen werden nicht automatisch im Katalog angelegt.
- Die Einträge beim Schüler legt der SVWS-Server selbst an. Fehlt ein Eintrag, meldet der Importstatus „Beim Schüler ist dafür kein Eintrag vorhanden".
- **Noch nicht möglich:** Benutzername und Initialkennwort der Lernplattformen. Die Einwilligungen zu Audio- und Videokonferenz bleiben unverändert.

## Telefonnummern importieren

Im Tab **„Telefone"** werden zusätzliche Telefonnummern zu Schülern angelegt. Eine Zeile entspricht einer Nummer. Neben der CSV-Datei kann der Schild-NRW-Export `SchuelerTelefonnummern.dat` geladen werden. Die Schüler werden über **Nachname + Vorname + Geburtsdatum** oder die **Schüler-ID** gesucht.

Die Felder „Telefon" und „Mobil" der [Stammdaten](#aufbau-der-csv-datei) sind davon unabhängig.

| Spalte (CSV) | Schild-Spalte | Beschreibung | Beispiel |
|--------------|---------------|--------------|----------|
| `schuelerid` | – | Optional, hat Vorrang vor Name + Geburtsdatum | `625` |
| `nachname`, `vorname`, `geburtsdatum` | `Nachname`, `Vorname`, `Geburtsdatum` | Schüler (Pflicht ohne Schüler-ID) | `Müller`, `Anna`, `12.04.2007` |
| `idTelefonart` | – | ID der Telefonart, optional, hat Vorrang vor dem Namen | `3` |
| `telefonart` | `Art` | Bezeichnung aus dem Katalog der Schule (Pflicht ohne ID) | `Eltern` |
| `telefonnummer` | `Telefonnr.` | Pflicht, höchstens 20 Zeichen: Ziffern, führendes `+`, Leerzeichen, `-`, `/`, Klammern | `0231 445566` |
| `bemerkung` | – | Höchstens 50 Zeichen | `ab 14 Uhr erreichbar` |
| `gesperrt` | – | `J`/`N`; für die Weitergabe gesperrt | `N` |
| `sortierung` | – | Reihenfolge der Nummern beim Schüler | `1` |

**Vorhandene Nummern:** Eine Nummer gilt als vorhanden, wenn der Schüler sie schon hat; Leerzeichen und Trennzeichen spielen dabei keine Rolle. Sie wählen zwischen **überspringen** (Standard) und **überschreiben**. Beim Überschreiben werden Telefonart, Schreibweise der Nummer und die ausgefüllten übrigen Spalten übernommen; leere Zellen ändern nichts. Eine geänderte Nummer wird als neue Nummer angelegt, die alte bleibt bestehen. Je Schüler darf eine Nummer nur einmal in der Datei stehen.

**Neue Telefonarten:** Steht eine Telefonart nicht im Katalog der Schule, werden die Zeilen zunächst nicht gesendet. Über **„Prüfen"** wählen Sie für jede Art **Nicht importieren** (Voreinstellung), **Vorhandener Telefonart zuordnen** oder **Neu im Katalog anlegen** (höchstens 30 Zeichen). Angelegt wird die Telefonart erst, wenn eine Nummer mit ihr gesendet wird. Die Entscheidungen gelten nur für die geladene Datei.

Beispieldatei: `examples/schueler-telefonnummern.csv`.

## Betriebe importieren

Im Tab **„Betriebe"** werden Ausbildungs- und Praktikumsbetriebe bei Schülern eingetragen. Eine Zeile entspricht einem Eintrag beim Schüler. Die Betriebe selbst und ihre Daten verwalten Sie im [Betriebe-Import](betriebe-anlegen.md); hier können fehlende Betriebe mit Name, Anschrift und Telefonnummer angelegt werden.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuelerid` | Optional, hat Vorrang vor Name + Geburtsdatum | `625` |
| `nachname`, `vorname`, `geburtsdatum` | Schüler (Pflicht ohne Schüler-ID) | `Müller`, `Anna`, `12.04.2007` |
| `idBetrieb` | ID des Betriebs, optional, hat Vorrang vor dem Namen | `12` |
| `betrieb` | Name des Betriebs (Pflicht ohne ID) | `REWE Markt GmbH` |
| `strasse`, `hausnummer`, `plz`, `ort` | Anschrift des Betriebs; ohne eigene Hausnummer wird sie aus der Straße abgetrennt | `Werkstraße`, `4`, `42103`, `Wuppertal` |
| `telefon` | Telefonnummer des Betriebs | `0202 778800` |
| `ansprechpartner` | Beim Betrieb vorhandener Ansprechpartner: `Name`, `Rufname Name` oder `Name, Rufname` | `Becker` |
| `betreuungslehrer` | Kürzel der betreuenden Lehrkraft | `ABC` |
| `beschaeftigungsart` | Bezeichnung aus dem Katalog (der SVWS-Client zeigt das Feld nur bei BK, SB und WB) | `Ausbildung` |
| `ausbilder` | Höchstens 30 Zeichen | `S. Weber` |
| `vertragsbeginn`, `vertragsende` | Datum (TT.MM.JJJJ) | `11.01.2027` |
| `praktikum`, `erhaeltAnschreiben` | `J`/`N` | `J` |

**Zuordnung des Betriebs:** Eine angegebene ID hat Vorrang; ein zusätzlich angegebener Name muss dazu passen. Ohne ID wird der Betrieb nur bei gleichem Namen (ohne Groß-/Kleinschreibung) automatisch zugeordnet. Weicht dabei die PLZ ab, müssen Sie die Zuordnung bestätigen.

**Betriebe prüfen:** Über alle anderen Betriebe entscheiden Sie unter **„Prüfen"**:

- **Nicht importieren** (Voreinstellung)
- **Vorhandenem Betrieb zuordnen**
- **Neu im Katalog anlegen:** Übernommen werden Name (höchstens 50 Zeichen), Straße, Hausnummer, PLZ, Ort und Telefon. PLZ und Ort müssen zusammen im Ortskatalog stehen.
- **Derselbe wie ein neuer Betrieb der Datei:** für andere Schreibweisen eines Betriebs, den Sie zum Anlegen gewählt haben. So entsteht er nur einmal, unter seinem Namen.

Der Dialog schlägt ähnliche Betriebe aus dem Katalog und aus der Datei vor und nennt den Grund: gleiche **Telefonnummer** (Betrieb, Fax oder Ansprechpartner), gleiche **Adresse** oder ähnlicher **Name**. Bei Telefonnummern spielen Trennzeichen und die Vorwahl `+49` keine Rolle; bei Namen werden unter anderem Rechtsformen und Umlaut-Schreibweisen vereinheitlicht. Kein Vorschlag wird ohne Ihre Entscheidung übernommen; wählen Sie **Vorhandenem Betrieb zuordnen**, ist der ähnlichste Betrieb schon vorausgewählt. Prüfen Sie ihn vor dem **Übernehmen**. Neben jedem Vorschlag steht außerdem **„Zuordnen“**. Bei ähnlichen Betrieben aus der Datei zeigt ein Hinweis darunter, was dabei geschieht; ist über den anderen noch nicht entschieden, wird er zum Anlegen vorgemerkt. Geben Sie deshalb möglichst Telefonnummer und Anschrift mit an.

Angelegt wird ein Betrieb erst, wenn ein Eintrag mit ihm gesendet wird. Je Feld zählt die erste ausgefüllte Angabe aus seinen Zeilen. Die Entscheidungen gelten nur für die geladene Datei. Neue Betriebe haben noch keine Ansprechpartner; lassen Sie dieses Feld leer. Ansprechpartner werden hier nicht angelegt.

**Vorhandene Einträge:** Ein Eintrag gilt als vorhanden, wenn der Schüler denselben Betrieb mit demselben Vertragsbeginn schon hat. Sie wählen zwischen **überspringen** (Standard) und **überschreiben**; leere Zellen ändern nichts.

Beispieldatei: `examples/schueler-betriebe.csv` (setzt die Betriebe aus `betriebe.csv` voraus).

## KAoA-Daten importieren

Im Tab **„KAoA"** werden Einträge zu **Kein Abschluss ohne Anschluss** angelegt. Schild-NRW hat dafür keinen Export; das Dateiformat ist eigens für SVWS-Import festgelegt. Eine Zeile entspricht einem Eintrag.

**Voraussetzung:** Der Schüler hat im angegebenen Schuljahresabschnitt einen Lernabschnitt mit Jahrgang. Aus ihm übernimmt die App den Jahrgang (Spalte „Jahrgang", nur Anzeige).

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuelerid` bzw. `nachname`, `vorname`, `geburtsdatum` | Schüler (Pflicht) | `Müller`, `Anna`, `12.04.2007` |
| `schuljahr`, `abschnitt` | Schuljahresabschnitt (Pflicht) | `2026`, `2` |
| `zusatzmerkmal` | Kürzel (Pflicht); Merkmal und Kategorie ergeben sich daraus. Auch ohne „SBO" möglich | `SBO 10.7.8` |
| `anschlussoption` | Kürzel oder Bezeichnung | `GY` |
| `berufsfeld` | Kürzel oder Bezeichnung | `ITC` |
| `ebene4` | Kürzel | `SBO 6.5.1.1` |
| `bemerkung` | Freitext, höchstens 255 Zeichen | `Praktikum in einer Tischlerei` |

Welche der letzten vier Spalten gefüllt wird, hängt vom Zusatzmerkmal ab. **Höchstens eine** darf gefüllt sein:

| Art des Zusatzmerkmals | Wertspalte | Beispiele |
|------------------------|------------|-----------|
| Anschlussoption | `anschlussoption` (Pflicht, nur die beim Zusatzmerkmal zulässigen) | `SBO 10.7.8` |
| Berufsfeld | `berufsfeld` (Pflicht) | `SBO 5.1.1` |
| Ebene 4 | `ebene4` (Pflicht) | `SBO 6.5.1`, `SBO 9.2.1` |
| Freitext | `bemerkung` (optional) | `SBO 2.1.1`, `SBO 6.1.2` |
| ohne Zusatzangabe | keine | `SBO 4.1.1` |

Geprüft wird gegen die Kataloge des Schuljahres der Zeile, auch ob die Kategorie im Jahrgang zulässig ist.

**Vorhandene Einträge:** Ein Eintrag gilt als vorhanden, wenn der Schüler im selben Abschnitt dasselbe Zusatzmerkmal hat. Sie wählen zwischen **überspringen** (Standard) und **überschreiben**; leere Zellen ändern dabei nichts. Je Schüler, Abschnitt und Zusatzmerkmal ist nur eine Zeile pro Datei möglich.

Beispieldatei: `examples/schueler-kaoa.csv` (Abschnitt 2026/2; bei Bedarf an den Datenbestand anpassen).

## Sprachen importieren

Der SVWS-Server speichert Sprachen in zwei getrennten Bereichen. Im Tab **„Sprachen"** wählen Sie oben, was Sie importieren:

| Ansicht | Inhalt | Zulässige Sprachen |
|---------|--------|--------------------|
| **Sprachenfolge** | Regulär belegte Sprachen mit Reihenfolge und Zeitraum, je Schüler und Sprache ein Eintrag | z. B. `E`, `F`, `L`, `S`, `T` |
| **Sprachprüfungen** | Herkunftssprachlicher Unterricht (HSU) und Feststellungsprüfungen | Herkunftssprachen, z. B. `TM`, `RM`, `PM` |

Die Schüler werden wie in den anderen Tabs über **Nachname + Vorname + Geburtsdatum** oder die **Schüler-ID** gesucht. Statt des Kürzels kann auch der Sprachname angegeben werden. Geprüft wird gegen die Kataloge des aktuellen Schuljahres. Leere Zellen ändern nichts.

Bei vorhandenen Einträgen wählen Sie zwischen **überspringen** (Standard) und **überschreiben**.

Laden Sie eine Datei in der falschen Ansicht, öffnet sie sich automatisch in der passenden. Erkannt wird das an den Spalten: `pruefungsart` steht für Sprachprüfungen, `reihenfolge`, `jahrgangVon` oder `abschnittVon` für die Sprachenfolge.

### Sprachenfolge

| Spalte (CSV) | Schild-Spalte | Beschreibung | Beispiel |
|--------------|---------------|--------------|----------|
| `sprache` | `Fach` | Sprache (Pflicht) | `L` |
| `reihenfolge` | `Reihenfolge` | 0–9 | `2` |
| `jahrgangVon`, `abschnittVon` | `Jahrgang von`, `Abschnitt von` | Beginn; Abschnitt 1 oder 2 | `07`, `1` |
| `jahrgangBis`, `abschnittBis` | `Jahrgang bis`, `Abschnitt bis` | Ende, falls abgeschlossen | `10`, `2` |
| `referenzniveau` | `GeR-Niveau` | z. B. `A2`, `B1/B2` | `B1` |
| `latinum`, `kleinesLatinum` | – | `J`/`N`, nur bei `L`, schließen sich aus | `J` |
| `graecum`, `hebraicum` | – | `J`/`N`, nur bei `G` bzw. `H` | |
| `nachweis` | – | `J`/`N`, Weiterbildungskolleg | |

### Sprachprüfungen

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `sprache` | Herkunftssprache (Pflicht) | `TM` |
| `pruefungsart` | `HSU` oder `FSP` (Feststellungsprüfung), Pflicht | `HSU` |
| `jahrgang` | Jahrgang der Prüfung | `09` |
| `pruefungsdatum` | TT.MM.JJJJ | `12.05.2024` |
| `anspruchsniveau` | Kürzel oder ID des Prüfungsniveaus aus dem SVWS-Server | |
| `note` | 1–6 | `2` |
| `referenzniveau` | wie oben | `B1` |
| `zeugnisbezeichnung` | höchstens 255 Zeichen | `Türkisch` |
| `ersetztErsteFremdsprache`, `ersetztZweiteFremdsprache`, `ersetztWahlpflichtFremdsprache` | `J`/`N`, nur bei Feststellungsprüfungen | `J` |
| `alsFortgefuehrteSprache` | `J`/`N` | |

Eine Prüfung gilt als vorhanden, wenn **Sprache und Prüfungsart** übereinstimmen. Ist ein Jahrgang angegeben, zählen Prüfungen aus anderen Jahrgängen als eigene Prüfungen. Passen mehrere, wird beim Überschreiben ein Fehler gemeldet.

Beispieldateien: `examples/schueler-sprachenfolge.csv` und `examples/schueler-sprachpruefungen.csv`.

### Alte Schild-Exporte

`SchuelerSprachenfolgen.dat` lässt sich in der Ansicht **Sprachenfolge** laden, passt aber **nur bedingt**, weil Schild-NRW 2 Sprachen anders gespeichert hat:

- Reguläre Sprachen wie `E`, `L`, `F` oder `S` werden übernommen.
- Kürzel für Unterricht außerhalb des Fachunterrichts (z. B. `RQ`) und unbekannte Kürzel (z. B. `OQ`, `VF`, `BH`) werden rot markiert. Die App setzt sie **nicht automatisch** um. Prüfen Sie je Fall, ob die Zeile korrigiert, gelöscht oder als Sprachprüfung erfasst werden muss.
- Herkunftssprachlicher Unterricht und Feststellungsprüfungen lassen sich aus dieser Datei nicht ableiten.
- Prüfen Sie auch übernommene Zeilen stichprobenartig, besonders Reihenfolge und Zeitraum.

## Nach dem Import

- Gesamtzahl der aktiven Schüler prüfen
- Stichproben auf korrekte Klassenzuordnung prüfen
- Schüler, die beim Unterrichtsimport nicht gefunden werden, sind oft auf Schreibweichenfehler im Nachnamen zurückzuführen


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="verbindung-herstellen.html">« Verbindung Herstellen</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="lehrerdaten-anlegen.html">Lehrerdaten anlegen »</a>
</nav>
