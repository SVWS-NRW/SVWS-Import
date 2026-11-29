# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Zeugnisdruck mit Word

## Ziel

Für jede Klasse eine **Steuerdatei** erzeugen, mit der die Klassenleitung ihre Zeugnisse als **Serienbrief in Word** druckt. Die Datei enthält eine Zeile je Schülerin bzw. Schüler.

> **Anleitung zum Weitergeben:** [Anleitung_Zeugnisdruck.pdf](../../examples/zeugnisdruck/Anleitung_Zeugnisdruck.pdf) erklärt den Zeugnisdruck mit Word und LibreOffice Schritt für Schritt. In der Anwendung laden Sie sie unter **Export › Zeugnisdruck** herunter.

---

## Voraussetzungen

Die Zeugnisse stehen im SVWS-Server: Noten, Fehlstunden, Bemerkungen, Konferenz- und Zeugnisdatum, Versetzungsvermerke und Klassenleitungen. Erzeugen Sie die Dateien erst, wenn diese Angaben vollständig sind. Spätere Änderungen sind nicht enthalten; erzeugen Sie die Datei dann neu.

---

## Steuerdateien erzeugen

1. Öffnen Sie **Export › Zeugnisdruck**.
2. Wählen Sie den **Schuljahresabschnitt**.
3. Prüfen Sie den **Schülerstatus** (Voreinstellung: *Aktiv*). Für frühere Abschnitte benötigen Sie ggf. auch *Abschluss* und *Abgang*.
4. Tragen Sie **Schulleiter/in** und **Wiederbeginn des Unterrichts** ein. Beide Texte werden unverändert übernommen.
5. Wählen Sie die Darstellung der **Noten**: Klartext, Notenkürzel oder Notenpunkte. Noten ohne Klartext oder Punkte erscheinen so, wie sie der Notenkatalog bzw. die Leistungsdaten führen.
6. Wählen Sie die **Angaben je Fach** (Voreinstellung: Zeugnisbezeichnung und Note, an Grundschulen zusätzlich die fachbezogene Bemerkung).
7. Markieren Sie die **Klassen** und klicken Sie auf **„… Steuerdateien erzeugen“**.

Jede Klasse wird als eigene Datei heruntergeladen, z. B. `Zeugnis_05a_LEM_2026-1.csv` (Klasse, Kürzel der Klassenleitung, Schuljahr und Halbjahr). Bei mehreren Dateien fragt der Browser ggf. nach, ob die Seite mehrere Dateien herunterladen darf.

### Meldungen

| Meldung | Bedeutung |
|---------|-----------|
| *keine Datei erzeugt* (Fehler) | Daten konnten nicht geladen werden. Es entsteht keine unvollständige Datei. |
| *ohne Lernabschnitt und daher nicht enthalten* | Die genannten Schüler haben in diesem Abschnitt keinen Lernabschnitt und fehlen in der Datei. |
| *keine Klassenleitung eingetragen* | Die Spalten zur Klassenleitung bleiben leer. |
| *„Lernstandsbericht“ konnte nicht geladen werden* | Die Spalte bleibt leer. |

> **Datenschutz:** Die Dateien enthalten Noten, Förderschwerpunkte und weitere personenbezogene Daten. Geben Sie sie nur an die zuständige Klassenleitung weiter, auf einem dafür zugelassenen Weg, und löschen Sie sie nach dem Zeugnisdruck.

---

## In Word verwenden

1. Öffnen Sie Ihre Zeugnisvorlage.
2. Wählen Sie **Sendungen › Empfänger auswählen › Vorhandene Liste verwenden** und die Steuerdatei. Fragt Word nach dem Trennzeichen, ist es das **Semikolon**.
3. Fügen Sie die Felder über **Seriendruckfeld einfügen** ein. In einer vorhandenen Vorlage prüfen Sie die Zuordnung mit **Vorschau Ergebnisse**.
4. Erzeugen Sie die Zeugnisse mit **Fertig stellen und zusammenführen**.

Die Datei ist in UTF-8 mit BOM gespeichert. Alle Werte stehen in Anführungszeichen. Zeilenumbrüche in Texten werden durch Leerzeichen ersetzt.

---

## Beispielvorlage Grundschule, Klasse 1 und 2

Unter **Export › Zeugnisdruck** laden Sie die Textzeugnis-Vorlage im Abschnitt **Beispielvorlage Grundschule, Klasse 1 und 2** herunter. Dieselben Dateien liegen im Verzeichnis [examples/zeugnisdruck](../../examples/zeugnisdruck/):

| Datei | Verwendung |
|-------|------------|
| [Grundschule_Zeugnis_Klasse_1-2.docx](../../examples/zeugnisdruck/Grundschule_Zeugnis_Klasse_1-2.docx) | Microsoft Word |
| [Grundschule_Zeugnis_Klasse_1-2.odt](../../examples/zeugnisdruck/Grundschule_Zeugnis_Klasse_1-2.odt) | LibreOffice Writer |
| [Zeugnisdaten.csv](../../examples/zeugnisdruck/Zeugnisdaten.csv) | erfundene Beispieldaten zum Ausprobieren: ein Kind mit Texten, eines ohne |

Die Vorlage ist die **Hülle** des Zeugnisses: Kopf, Fehlstunden, Überschriften und Unterschriften kommen aus der Steuerdatei. Unter jeder Überschrift steht eine Textstelle. Texte, die im SVWS-Server stehen, werden dort eingesetzt; sonst bleibt die Stelle leer und Sie fügen Ihren Text ein.

Wählen Sie beim Erzeugen der Steuerdatei **Fachbezogene Bemerkung** aus, auch wenn Sie alle Texte selbst einfügen. Sonst fehlen die Spalten, die die Vorlage erwartet.

### Verwendete Fachkürzel

`D`, `SG` (Sprachgebrauch), `LE` (Lesen), `RS` (Rechtschreiben), `M`, `SU`, `E`, `ER`, `KR`, `KU`, `MU`, `SP`. Unter *Religionslehre* stehen `ER` und `KR` gemeinsam.

Jedes dieser Kürzel muss in der Klasse bei mindestens einem Kind vorkommen. Andernfalls, oder wenn Ihre Schule andere Kürzel verwendet, passen Sie die betroffenen Felder in der Vorlage an oder löschen sie. Weitere Fächer (z. B. `FU`, Förderunterricht, oder Ethik) ergänzen Sie als Überschrift mit Feld.

### Word

1. Eine Kopie der DOCX-Vorlage öffnen.
2. **Sendungen › Empfänger auswählen › Vorhandene Liste verwenden** und die Steuerdatei wählen.
3. **Fertig stellen und zusammenführen › Einzelne Dokumente bearbeiten**. Es entsteht ein Dokument mit allen Zeugnissen der Klasse.
4. Dieses Dokument speichern und darin die Texte einfügen, am besten mit **Nur den Text übernehmen**.

### LibreOffice

Die ODT-Vorlage erwartet eine Datenquelle namens **Zeugnisdaten** mit einer Tabelle gleichen Namens.

1. Steuerdatei in einen eigenen Ordner kopieren und in `Zeugnisdaten.csv` umbenennen.
2. **Datei › Neu › Datenbank**: Verbindung zu einer bestehenden Datenbank vom Typ **Text** herstellen. Ordner wählen, Dateityp **Kommagetrennte Dateien (*.csv)**, Feldtrennzeichen `;`, Texttrennzeichen `"`, Zeichensatz **Unicode (UTF-8)**, **Text enthält Kopfzeile**.
3. **Ja, die Datenbank soll angemeldet werden** wählen und unter dem Namen `Zeugnisdaten` speichern. Dieser Schritt ist nur einmal nötig; für die nächste Klasse ersetzen Sie die Datei im Ordner.
4. Eine Kopie der ODT-Vorlage öffnen, **Datei › Drucken** wählen und die Frage nach dem Serienbrief bejahen.
5. Als Ausgabe **Datei** und **Als ein Dokument speichern** wählen.
6. Im neuen Dokument die Texte einfügen, am besten unformatiert (**Bearbeiten › Inhalte einfügen › Unformatierter Text**).

### Beim Einfügen der Texte

- Klicken Sie in die leere Zeile unter der Überschrift. Unformatiert eingefügter Text übernimmt Schrift und Blocksatz der Vorlage.
- Die Zeile enthält ein geschütztes Leerzeichen, damit Word und LibreOffice sie nicht ausblenden. Entfernen Sie es in der Vorlage nicht.
- Seitenumbrüche ergeben sich von selbst. Der Block mit den Unterschriften bleibt möglichst zusammen. Ab Seite 2 steht der Name des Kindes in der Fußzeile.
- Führen Sie den Serienbrief nicht erneut in dasselbe Dokument aus: Eingefügte Texte stehen nur im zusammengeführten Dokument.

### Vor dem Einsatz anpassen

Die Vorlage ist ein Beispiel und **kein amtlich geprüftes Formular**. Gleichen Sie sie mit den Vorgaben Ihrer Schule und der AO-GS ab. Nicht enthalten sind Versetzungsvermerk, Aussagen zum Förderschwerpunkt, Rechtsbehelfsbelehrung und Schullogo. Sind `Wiederbeginn` oder `Konferenzdatum` leer, bleibt die Beschriftung davor trotzdem stehen.

### Hinweise zu Texten aus dem SVWS-Server

- Absätze innerhalb eines Textes werden in der Steuerdatei zu Leerzeichen.
- Platzhalter in gespeicherten Texten (z. B. `$VORNAME$` oder `&er/sie&`) werden **nicht** ersetzt. Prüfen Sie die Zeugnisse darauf.

---

## Spalten

### Wie in SchILD-NRW

Diese Spalten heißen wie in der Steuerdatei des Zeugnisdrucks von SchILD-NRW:

`Name`, `NamensZusatz`, `Vorname`, `Geburtsdatum`, `Geburtsort`, `Geschlecht`, `GeschlechtText`, `Klasse`, `Jahrgang`, `SchulbesuchsJahre`, `AktSemesterNr`, `Versetzungsvermerk`, `VersetzungText`, `Konferenzdatum`, `ZeugnisDatum`, `WiederBeginn`, `SchulOrt`, `Folgeklasse`, `FolgeJahrgang`, `KlassenLehrer`, `KlassenLehrerVorname`, `LehrerAnrede`, `TextKlassenLehrerIn`, `Straße`, `PLZ`, `OrtsName`, `Telefon`, `Staatsangehörigkeit`, `Religion`, `Religionsabmeldung`, `Religionsanmeldung`, `IDNr`, `Schulleiter`, `Übergangsempfehlung_5`, `SchulNr`

Unterschiede zu SchILD-NRW – prüfen Sie diese Felder in übernommenen Vorlagen:

| Spalte | Inhalt |
|--------|--------|
| `NamensZusatz` | immer leer; der SVWS-Server führt ihn nicht getrennt vom Nachnamen |
| `Jahrgang` / `SchulbesuchsJahre` | schulinternes Jahrgangskürzel / Jahrgang laut Statistik |
| `IDNr` | Schüler-ID im SVWS-Server |
| `Straße` | Straße mit Hausnummer und Zusatz |
| `Staatsangehörigkeit` | als Adjektiv, z. B. `deutsch` |
| `Religion` | Zeugnisbezeichnung; leer, wenn die Konfession nicht auf dem Zeugnis erscheinen soll |
| `Übergangsempfehlung_5` | Bezeichnung aus dem Katalog der Übergangsempfehlungen |
| `Folgeklasse` | individuelle Folgeklasse des Schülers, sonst die Folgeklasse der Klasse |

### Weitere Angaben

| Spalte | Inhalt |
|--------|--------|
| `Schulbezeichnung1` bis `Schulbezeichnung3` | Schulname aus den Schulstammdaten |
| `Schuljahr`, `Halbjahr` | z. B. `2026/27` und `1` |
| `Verweildauer_Eingangsphase` | `1 Jahr`, `2 Jahre` oder `3 Jahre` in der Schuleingangsphase; sonst leer |
| `AlleVornamen` | alle Vornamen |
| `KlassenLehrerTitel`, `KlassenLehrerVornameKurz` | Titel und abgekürzter Vorname (`P.`) |
| `StvKlassenLehrer`, `…Vorname`, `…Anrede`, `…Titel`, `…VornameKurz` | zweite eingetragene Klassenleitung |
| `Sonderpaedagoge`, `…Vorname`, `…Anrede`, `…Titel`, `…VornameKurz` | Sonderpädagogin bzw. Sonderpädagoge aus dem Lernabschnitt |
| `Lernstandsbericht` | `Ja` / `Nein`; leer, wenn nicht ermittelbar. Nur für Schüler des aktuellen Schuljahresabschnitts verfügbar. |
| `Foerderschwerpunkt1`, `Foerderschwerpunkt2` | Bezeichnung der Förderschwerpunkte |
| `Zieldifferent` | `Ja` / `Nein` |
| `Klassenart` | Bezeichnung der Klassenart |
| `FehlStd_gesamt`, `FehlStd_unentschuldigt` | Fehlstunden im Lernabschnitt |
| `Abschluss`, `Abschluss_Berufsbezogen` | Kürzel wie im Lernabschnitt gespeichert |
| `ZeugnisBemerkung` | allgemeine Zeugnisbemerkung |
| `ASV`, `AUE`, `LELS` | Arbeits- und Sozialverhalten, außerunterrichtliches Engagement, Lernentwicklung (Grundschule) |

### Spalten je Fach

Der Name besteht aus **Fachkürzel** und Angabe, z. B. `D_ZeugnisBez` und `D_Note`. Zeichen, die Word in Feldnamen nicht zulässt, werden zu `_`.

| Angabe | Spalte |
|--------|--------|
| Fachkürzel | `_FachKrz` |
| Zeugnisbezeichnung | `_ZeugnisBez` (die des Kurses hat Vorrang) |
| Note | `_Note` (auch bei Notenpunkten) |
| Kursart, Kurs | `_Kursart` (Kürzel), `_Kurs` |
| Fachbezogene Bemerkung | `_FachBemerkung` |
| Epochenunterricht | `_EpochenUnterricht` |
| Abgeschlossen in Jahrgang | `_AbgeschlossenIn` |
| Mahnung | `_Mahnung` |
| Fehlstunden je Fach | `_FehlStd_gesamt`, `_FehlStd_unentschuldigt` |

- Eine Datei enthält die Spalten **aller Fächer der Klasse**. Bei Schülern ohne das Fach bleiben sie leer.
- Hat ein Schüler dasselbe Fach mehrfach, entstehen zusätzliche Spalten, z. B. `AG_2_Note`.
- Welche Fachspalten vorhanden sind, hängt von der Klasse ab. Fehlt einer Vorlage ein Feld, meldet Word dies beim Zusammenführen.

Die **Kopfnoten** aus SchILD-NRW sind nicht enthalten.
