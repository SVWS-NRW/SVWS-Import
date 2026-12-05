# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Lehrerdaten anlegen


## Reiter

Die Ansicht **Lehrerdaten** hat acht Reiter:

| Reiter | Wirkung |
|--------|---------|
| **Stammdaten** | Lehrkräfte anlegen (ab [Ziel](#ziel) beschrieben) |
| **[Personaldaten](#personaldaten-importieren)** | Personaldaten vorhandener Lehrkräfte ändern |
| **[Abschnittsdaten](#abschnittsdaten-importieren)** | Grunddaten je Schuljahresabschnitt anlegen oder überschreiben |
| **[Stunden und Funktionen](#stunden-und-funktionen-importieren)** | Anrechnungen, Mehr- und Minderleistung sowie Funktionen je Schuljahresabschnitt |
| **[Lehrämter](#lehraemter-befaehigungen-und-fachrichtungen-importieren)** | Lehrämter mit Lehrbefähigungen und Fachrichtungen |
| **[Unterrichtsfächer](#unterrichtsfaecher-importieren)** | Fächer, die eine Lehrkraft unterrichtet |
| **[Einwilligungen und Lernplattformen](#einwilligungen-und-lernplattformen-importieren)** | Abfrage- und Zustimmungsstatus ändern (zwei Reiter) |

## Ziel

Lehrkräfte mit persönlichen Daten und Kürzel über eine CSV- oder XLSX-Datei in SVWS anlegen. Das Lehrerkürzel wird in allen Unterrichts-, Klassen- und Kursimporten als Referenz verwendet – dieser Import sollte deshalb früh erfolgen.

## Schritte

1. Öffnen Sie die Kachel **Lehrerdaten** im Import-Bereich.
2. Wählen Sie den Reiter **Stammdaten**, klicken Sie auf **„Datei laden"** und wählen Sie Ihre CSV- oder XLSX-Datei.
3. Prüfen Sie die Vorschautabelle auf korrekte Spaltenerkennung.
4. Führen Sie das Spalten-Mapping durch.
5. Korrigieren Sie rot markierte Pflichtfelder.
6. Klicken Sie auf **„Importieren"** und prüfen Sie das Ergebnis.

## Aufbau der CSV-Datei

### Pflichtfelder

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `kuerzel` | Eindeutiges Lehrerkürzel | `AMMO` |
| `nachname` | Nachname der Lehrkraft | `Ammon` |
| `vorname` | Vorname | `Sabine` |

### Persönliche Daten (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `personalTyp` | Art des Personals | `LEHRKRAFT` |
| `anrede` | Anrede | `Frau` |
| `titel` | Akademischer Titel | `Dr.` |
| `amtsbezeichnung` | Dienstbezeichnung | `STD` |
| `geschlecht` | `3` = männlich, `4` = weiblich | `4` |
| `geburtsdatum` | Geburtsdatum im Format JJJJ-MM-TT | `1991-06-18` |
| `staatsangehoerigkeit` | Staatsangehörigkeitsschlüssel | `000` |

### Adress- und Kontaktdaten (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `strassenname` | Straße | `Hauptstraße` |
| `hausnummer` | Hausnummer | `12` |
| `plz` | Postleitzahl | `48157` |
| `wohnort` | Wohnort | `Münster` |
| `telefon` | Telefonnummer | `01234 567890` |
| `telefonMobil` | Mobilnummer | `0176 12345678` |
| `emailPrivat` | Private E-Mail | `s.ammon@privat.de` |
| `emailDienstlich` | Dienstliche E-Mail | `s.ammon@schule.de` |

PLZ und Wohnort werden nach dem Laden gegen den Ortskatalog geprüft. Fehlt eine Kombination dort, erscheint eine Warnung, und Sie können den Ort über **„Fehlende Orte prüfen“** anlegen oder durch einen vorhandenen ersetzen; siehe [Orte und Ortsteile](orte-ortsteile.md#fehlende-orte-beim-import-von-personen-und-betrieben). Andernfalls wird die Lehrkraft ohne Wohnort gespeichert.

### Sonstige Felder (optional)

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `istSichtbar` | Im SVWS-Client anzeigen? (`J`/`N`, `ja`/`nein` oder `true`/`false`); leer = ja. Gilt wie `istRelevantFuerStatistik` auch im Import-Assistenten | `true` |
| `istRelevantFuerStatistik` | Für Statistik relevant? (`J`/`N`, `ja`/`nein` oder `true`/`false`); leer = ja. Auch die Spalte `Statistik-relevant` aus `Lehrkraefte.dat` wird erkannt | `true` |

## Beispieldatei

Unter `examples/lehrkraefte.csv` finden Sie eine vollständige Lehrerliste. Ein Auszug:

```csv
"kuerzel";"personalTyp";"anrede";"nachname";"vorname";"geschlecht";"geburtsdatum";"istSichtbar"
"AMMO";"LEHRKRAFT";"Frau";"Ammon";"Sabine";"4";"1991-06-18";"true"
"ARAU";"LEHRKRAFT";"Herr";"Araujo-Cintra";"Markus";"3";"1972-05-02";"true"
```

## Häufige Fehler und Lösungen

| Fehlermeldung | Ursache | Lösung |
|---------------|---------|--------|
| Pflichtfeld `kuerzel` fehlt | Spalte nicht gemappt | Mapping prüfen |
| Kürzel bereits vergeben | Lehrkraft mit diesem Kürzel existiert bereits | Duplikat aus CSV entfernen |
| Ungültiger Geschlechtswert | Wert ist nicht `3` oder `4` | Korrekten Schlüssel verwenden |
| Datumsformat falsch | Geburtsdatum nicht im Format JJJJ-MM-TT | Format anpassen (z. B. `1985-03-21`) |

## Nach dem Import

- Gesamtzahl der Lehrkräfte im SVWS-Server mit der Quelldatei abgleichen
- Stichprobenartig einzelne Kürzel prüfen, da diese in allen weiteren Importen verwendet werden


## Zuordnung der Lehrkräfte (alle Reiter außer Stammdaten)

Diese Reiter ändern nur **vorhandene** Lehrkräfte. Importieren Sie vorher die Stammdaten. Die Dateien müssen CSV-Dateien sein.

Zugeordnet wird in dieser Reihenfolge:

1. Spalte `Lehrer-ID`, falls gefüllt
2. sonst `kuerzel`
3. sonst `nachname` und `vorname` (nur wenn eindeutig)

Weitere Angaben der Zeile müssen zur gefundenen Lehrkraft passen, sonst steht in der Spalte „Abgleich" **✖ Passt nicht**. Leere Zellen ändern nichts.

## Personaldaten importieren

Beispieldatei: `examples/lehrer-personaldaten.csv`. Eine Zeile entspricht einer Lehrkraft. Auch eine Datei aus dem Lehrerexport kann geladen werden.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `identNrTeil1` | Ident-Nummer, Teil 1 (höchstens 10 Zeichen) | `1806914` |
| `identNrTeil2SerNr` | Ident-Nummer, Teil 2 (höchstens 5 Zeichen) | `001` |
| `personalaktennummer` | höchstens 20 Zeichen | `PA-1001` |
| `lbvPersonalnummer` | höchstens 15 Zeichen | `LBV100101` |
| `lbvVerguetungsschluessel` | 1 Zeichen | `A` |
| `zugangsdatum`, `abgangsdatum` | Datum (TT.MM.JJJJ oder JJJJ-MM-TT) | `01.08.2019` |
| `zugangsgrund` | `NEU`, `AndBuLand`, `WECHSEL`, `WIEDER`, `SONSTIG` | `NEU` |
| `abgangsgrund` | `RUHEST`, `UNFÄHIGK`, `TOD`, `AndBuLand`, `WECHSEL`, `BEFRIST`, `SONSTIG` | `RUHEST` |

Die Gründe werden gegen den Katalog des Servers geprüft. Angaben je Schuljahresabschnitt stehen in den folgenden beiden Reitern.

> **Hinweis:** Excel entfernt führende Nullen (`001` wird `1`). Formatieren Sie Nummernspalten als Text.

## Abschnittsdaten importieren

Beispieldatei: `examples/lehrer-abschnittsdaten.csv`. Eine Zeile entspricht einer Lehrkraft in einem Schuljahresabschnitt.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuljahr`, `abschnitt` | Pflicht; der Abschnitt muss in SVWS vorhanden sein (`2026/27` wird als `2026` gelesen) | `2026`, `2` |
| `pflichtstundensoll` | Stunden mit höchstens zwei Nachkommastellen | `25,5` |
| `rechtsverhaeltnis` | Schlüssel, z. B. `L` Beamte auf Lebenszeit, `P` auf Probe, `U` Angestellte unbefristet, `B` befristet | `L` |
| `beschaeftigungsart` | Schlüssel, z. B. `V` Vollzeit, `T` Teilzeit | `V` |
| `einsatzstatus` | `*` Stammschule, nur hier tätig; `A` Stammschule, auch an anderen Schulen; `B` nicht Stammschule | `*` |
| `stammschulnummer` | Schulnummer aus dem Schulenkatalog | |

- Mindestens eine der fünf Datenspalten muss gefüllt sein.
- Fehlt der Datensatz der Lehrkraft im Abschnitt, wird er angelegt (**✔ Angelegt**), sonst überschrieben (**✎ Überschrieben**). Leere Zellen ändern nichts.

## Stunden und Funktionen importieren

Beispieldatei: `examples/lehrer-stunden-funktionen.csv`. Eine Zeile entspricht **einem** Eintrag.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuljahr`, `abschnitt` | wie oben | `2026`, `2` |
| `art` | `Anrechnung`, `Mehrleistung`, `Minderleistung` oder `Funktion` | `Anrechnung` |
| `grund` (oder `funktion`) | Bei Stunden der Schlüssel des Grunds, bei Funktionen die Bezeichnung der schulinternen Funktion | `500` |
| `idFunktion` | Optional, nur bei Funktionen; hat Vorrang vor der Bezeichnung | |
| `anzahl` | Stunden (Pflicht bei Stunden, leer bei Funktionen) | `1,5` |

- Die Schlüssel der Gründe entsprechen den amtlichen Katalogen, z. B. `500` (Anrechnung für besondere schulische Aufgaben), `110` (angeordnete Mehrarbeit) oder `210` (Ermäßigung wegen Schwerbehinderung). Geprüft wird, ob der Grund im Schuljahr gültig ist, nicht ob er zur Schulform passt.
- **Vorhandene Einträge:** Gibt es bei der Lehrkraft in diesem Abschnitt schon einen Eintrag mit derselben Art und demselben Grund, wird dessen Anzahl **überschrieben**. Eine vorhandene Funktion wird **übersprungen**. Dieselbe Datei kann so mehrmals geladen werden, ohne Dubletten zu erzeugen.
- Gibt es zu einem Grund bereits mehrere Einträge, meldet die Zeile das; bereinigen Sie sie im SVWS-Client.
- Fehlen die Abschnittsdaten der Lehrkraft, werden sie angelegt.
- Funktionen müssen im Katalog der schulinternen Funktionen stehen. Die Funktion `SV-Lehrkraft` in der Beispieldatei passen Sie an Ihren Katalog an.
- Einträge, die nicht in der Datei stehen, bleiben erhalten; gelöscht wird nichts.

<a id="lehraemter-befaehigungen-und-fachrichtungen-importieren"></a>

## Lehrämter, Befähigungen und Fachrichtungen importieren

Reiter **Lehrämter**, Beispieldatei `examples/lehrer-lehraemter.csv`. Eine Zeile entspricht **einem** Eintrag.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `lehramt` | Pflicht: Schlüssel des Lehramts | `27` (Gymnasium und Gesamtschule) |
| `art` | `Lehramt`, `Lehrbefähigung` oder `Fachrichtung` | `Lehrbefähigung` |
| `schluessel` | Schlüssel der Lehrbefähigung bzw. Fachrichtung; bei Art `Lehramt` leer | `D` |
| `anerkennung` | Optional: Anerkennungsgrund zur Art der Zeile. Lehramt: `ST`, `AL`, `AP`, `BT`, `OH`; sonst `1`, `2`, `3`, `9` | `1` |

- **Fehlendes Lehramt:** Hat die Lehrkraft das Lehramt einer Zeile noch nicht, wird es angelegt. Die Reihenfolge der Zeilen ist deshalb egal; den Anerkennungsgrund des Lehramts setzt eine Zeile mit Art `Lehramt`.
- **Vorhandene Einträge** werden übersprungen. Nur wenn die Datei einen anderen Anerkennungsgrund nennt, wird dieser überschrieben. Eine leere Zelle ändert ihn nicht.
- Die Schlüssel entsprechen den amtlichen Katalogen. Ob eine Fachrichtung zum Lehramt passt, wird nicht geprüft.
- Auch Schlüssel aus älteren Katalogfassungen werden angenommen, weil erworbene Befähigungen fortgelten.

<a id="unterrichtsfaecher-importieren"></a>

## Unterrichtsfächer importieren

Reiter **Unterrichtsfächer**, Beispieldatei `examples/lehrer-unterrichtsfaecher.csv`. Eine Zeile entspricht einem Fach einer Lehrkraft.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `fach` | Kürzel oder Bezeichnung eines Fachs der Schule | `D` |
| `idFach` | Optional, hat Vorrang vor `fach` | |
| `sek1`, `sek2` | `J`/`N`: Unterricht in der Sekundarstufe I bzw. II; beim Anlegen gilt leer als `N` | `J` |
| `bemerkung` | Höchstens 255 Zeichen | `Zertifikatskurs` |
| `gueltigVon`, `gueltigBis` | Datum (TT.MM.JJJJ oder JJJJ-MM-TT) | `01.08.2026` |

- Je Lehrkraft und Fach gibt es wie im SVWS-Client **einen** Eintrag: Er wird angelegt oder mit den nicht leeren Werten überschrieben. Ohne solche Werte wird ein vorhandener Eintrag übersprungen.
- Die Fächer müssen vorher in SVWS vorhanden sein ([Fächer anlegen](faecher-anlegen.md)).
- Nicht in der Datei stehende Lehrämter und Fächer bleiben erhalten; gelöscht wird nichts.

## Einwilligungen und Lernplattformen importieren

Beispieldateien: `examples/lehrer-einwilligungen.csv` und `examples/lehrer-lernplattformen.csv`. Eine Zeile entspricht einer Lehrkraft und einer Einwilligungsart bzw. Lernplattform.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `einwilligungsart` | Bezeichnung oder Schlüssel einer Einwilligungsart **für Lehrkräfte** | `Foto` |
| `lernplattform` | Bezeichnung der Lernplattform | `Moodle` |
| `idEinwilligung` bzw. `idLernplattform` | Optional, hat Vorrang vor dem Namen | `3` |
| `abgefragt`, `zugestimmt` | `J`/`N`; mindestens eine der beiden Spalten | `J` |

- Die Einträge je Lehrkraft legt SVWS selbst an; der Import ändert sie nur. Fehlt ein Eintrag, meldet die Zeile das beim Senden.
- „Zugestimmt" ist bei Lernplattformen die Einwilligung zur Nutzung. Audio- und Videokonferenz, Benutzername und Initialkennwort bleiben unverändert.


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="schuelerdaten-anlegen.html">« Schülerdaten anlegen</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="import-assistent.html">Import-Assistent nutzen »</a>
</nav>
