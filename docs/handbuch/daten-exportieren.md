# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Daten exportieren

## Ziel

Schüler-, Lehrer-, Erzieher- oder Betriebsdaten sowie schulinterne Kataloge aus dem SVWS-Server als CSV- oder JSON-Datei herunterladen – z. B. für Auswertungen, Weitergabe an andere Systeme oder als Datensicherung einzelner Felder.

---

## Aufbau der Exportseite

Die Startseite des Exports zeigt Kacheln für die einzelnen Datentypen. Ein Klick auf eine Kachel öffnet die zugehörige Exportseite; über den **Pfeil links neben der Überschrift** (oder die Zurück-Taste des Browsers) gelangen Sie wieder zur Übersicht.

Die Exportseite ist wie folgt gegliedert:

1. **Exportmaske** – gespeicherte Feldauswahl laden (siehe [Exportmasken](#exportmasken))
2. **Format & Export** – Auswahl des Dateiformats und Start des Exports
3. **Feldauswahl** – Checkboxen zur Auswahl der gewünschten Spalten, gruppiert nach Themenbereich
4. **Datensatzliste** – Tabelle aller verfügbaren Datensätze mit Filtermöglichkeiten und Auswahl

---

## Schritt-für-Schritt

### 1. Datentyp wählen

Klicken Sie auf der Startseite auf eine der Kacheln:

- **Schülerdaten** – Stammdaten und Schulbesuchsdaten aller Schülerinnen und Schüler
- **Lehrerdaten** – Stammdaten und Personaldaten aller Lehrkräfte
- **Erzieherdaten** – Erziehungsberechtigte zu den ausgewählten Schülerinnen und Schülern
- **Betriebe** – der Katalog der Ausbildungs- und Praktikumsbetriebe
- **Kataloge** – schulinterne Kataloge als JSON-Dateien (siehe [Kataloge](#kataloge))
- **SVWS-Server** – Open-API-Spezifikation und Statistikkataloge des Servers (siehe [SVWS-Server](#svws-server))
- **Klassen** – die Klassentabelle eines oder mehrerer Schuljahresabschnitte (siehe [Klassen](#klassen))
- **Zeugnisdruck** – Steuerdateien je Klasse für Word-Serienbriefe (siehe [Zeugnisdruck mit Word](zeugnisdruck.md))

### 2. Format wählen

Im Bereich **Format** wählen Sie zwischen:

| Format | Beschreibung |
|--------|-------------|
| **CSV** | Kommagetrennte Textdatei, öffenbar in Excel, LibreOffice u. a. |
| **JSON** | Strukturierte Datei für Weiterverarbeitung durch andere Programme |

### 3. Felder auswählen

Die verfügbaren Felder sind in Gruppen und Abschnitte unterteilt (z. B. *Personendaten*, *Adresse & Kontakt*, *Schulbesuchsdaten*). Aktivieren Sie die gewünschten Felder per Checkbox.

Mit den Schaltflächen **„Alle"** und **„Keine"** können Sie alle Felder eines Abschnitts auf einmal auswählen bzw. abwählen.

> **Hinweis:** IDs werden automatisch in lesbare Texte aufgelöst (z. B. wird die Religions-ID durch Kürzel und Bezeichnung ersetzt). Es sind keine Nachschlagearbeiten nötig.

### 4. Datensätze auswählen und filtern

Unterhalb der Feldauswahl befindet sich die **Datensatzliste**.

#### Schülerliste

| Filter | Funktion |
|--------|----------|
| **Suchfeld** (links) | Freitextsuche nach Nachname oder Vorname |
| **Abschnitt** | Schuljahresabschnitt, für den die Schülerliste geladen wird |
| **Jahrgang** | Einschränkung auf bestimmte Jahrgänge |
| **Klasse** | Einschränkung auf bestimmte Klassen |
| **Status** | Aktiv, Beurlaubt, Abgänger usw. |
| **↺-Schaltfläche** | Liste neu vom Server laden |

Die Schülerliste wird auch für den Export der **Erzieherdaten** verwendet.

#### Lehrerliste

| Filter | Funktion |
|--------|----------|
| **Suchfeld** (links) | Freitextsuche nach Nachname oder Vorname |
| **Sichtbarkeit** | Sichtbare oder versteckte Einträge |
| **Personaltyp** | Lehrkraft, Sekretariat, Schulleitung usw. |
| **↺-Schaltfläche** | Liste neu vom Server laden |

#### Betriebsliste

| Filter | Funktion |
|--------|----------|
| **Suchfeld** (links) | Freitextsuche nach Name, Namenszusatz oder Ort |
| **Sichtbarkeit** | Sichtbare oder versteckte Einträge |
| **↺-Schaltfläche** | Liste neu vom Server laden |

Klicken Sie in der Liste auf einzelne Zeilen oder nutzen Sie die **Checkbox in der Kopfzeile**, um alle sichtbaren Datensätze gleichzeitig zu markieren. Die Anzeige oben zeigt jederzeit, wie viele Datensätze gefiltert und wie viele ausgewählt sind.

> Ist keine Zeile ausgewählt, werden alle **gefilterten** Datensätze exportiert. Sind Zeilen ausgewählt, werden nur diese exportiert.

### 5. Export starten

Klicken Sie auf die grüne Schaltfläche **„Exportieren"**. Während des Exports wird ein Fortschrittsbalken angezeigt. Die Datei wird anschließend automatisch heruntergeladen.

---

## Exportmasken

Bei **Schülerdaten**, **Lehrerdaten**, **Erzieherdaten** und **Betrieben** lässt sich eine Feldauswahl als Exportmaske unter einem eigenen Namen speichern. Jede Exportart hat ihre eigenen Masken; die Anzahl ist nicht begrenzt.

Eine Maske enthält die **ausgewählten Felder** (einschließlich ihrer Spaltenreihenfolge) und das **Format** (CSV oder JSON). Filter, Schuljahresabschnitt und markierte Datensätze werden nicht gespeichert.

Die Masken liegen auf dem SVWS-Server in den **globalen Einstellungen** der Anwendung `SVWS-Import`. Sie gelten damit für alle Benutzer des Schemas.

| Aktion | Vorgehen |
|--------|----------|
| **Laden** | Maske in der Auswahlliste wählen |
| **Neu speichern** | Felder und Format einstellen, **„Speichern unter…“** wählen, Namen vergeben |
| **Ändern** | Maske laden, Auswahl anpassen, **„Überschreiben“** wählen |
| **Löschen** | Maske laden, **„Löschen“** wählen |

Zum Speichern, Ändern und Löschen sind Administratorrechte erforderlich (wie für die Nutzung von SVWS-Import insgesamt).

Namen sind je Exportart eindeutig. Wird unter einem vorhandenen Namen gespeichert, fragt die Anwendung vor dem Überschreiben nach.

> **Tipp:** Um nach eigenen Änderungen zur gespeicherten Auswahl zurückzukehren, leeren Sie die Auswahlliste (×) und wählen die Maske erneut.

---

## Verfügbare Felder – Schülerdaten

### Abschnitt „Stammdaten"

| Gruppe | Beispielfelder |
|--------|---------------|
| Personendaten | Schüler-ID, Nachname, Vorname, Geburtsdatum, Geschlecht, Geburtsort |
| Schule | Status, Jahrgang, Klasse, Aufnahmedatum |
| Adresse & Kontakt | Straße, PLZ, Wohnort, Telefon, E-Mail |
| Herkunft | Staatsangehörigkeit, Geburtsland, Verkehrssprache |
| Religion | Konfessionskürzel, Konfessionsbezeichnung |
| Sonstiges | Migrationshintergrund, BAföG, Masernimpfnachweis u. a. |

### Abschnitt „Schulbesuchsdaten"

| Gruppe | Beispielfelder |
|--------|---------------|
| Vorherige Schule | Schulnummer, Schulform, Entlassdatum, Entlassjahrgang |
| Entlassung (diese Schule) | Entlassungsdatum, Entlassungsgrund, Abschlussart |
| Aufnehmende Schule | Schulnummer, Wechseldatum, bestätigt |
| Grundschule | Einschulungsjahr, Einschulungsart, Übergangsempfehlung |
| Sekundarstufen | Wechseljahr Sek I / Sek II, erste Schulform Sek I |
| Kindergarten | Dauer Kindergartenbesuch, Kindergartenbezeichnung |
| Sprachförderung | Verpflichtung, Teilnahme Sprachförderkurs |
| Schulhistorie | Alle besuchten Schulen, Merkmale |

---

## Verfügbare Felder – Lehrerdaten

### Abschnitt „Stammdaten"

| Gruppe | Beispielfelder |
|--------|---------------|
| Identifikation | Kürzel, Personaltyp |
| Person | Nachname, Vorname, Anrede, Titel, Amtsbezeichnung, Geschlecht, Geburtsdatum, Staatsangehörigkeit |
| Adresse | Straße, Hausnummer, PLZ, Wohnort |
| Kontakt | Telefon, Telefon (Mobil), E-Mail (privat), E-Mail (dienstlich) |
| Status | Aktiv, Sichtbar, Statistikrelevant |

### Abschnitt „Personaldaten"

| Gruppe | Beispielfelder |
|--------|---------------|
| Identifikation | Ident-Nr. (Teil 1 & 2), Personalaktennummer, LBV-Personalnummer, LBV-Vergütungsschlüssel |
| Zu-/Abgang | Zugangsdatum, Zugangsgrund, Abgangsdatum, Abgangsgrund |

---

## Verfügbare Felder – Erzieherdaten

Jede Zeile ist ein Erzieher-Eintrag mit bis zu zwei Personen und gemeinsamer Adresse. Hat ein Schüler mehrere Einträge, entstehen mehrere Zeilen. Schüler ohne Erzieher werden nicht exportiert.

| Gruppe | Felder |
|--------|--------|
| Schüler | Schüler-ID, Nachname, Vorname, Geburtsdatum, Klasse, Jahrgang |
| Eintrag | Erzieher-ID, Erzieherart, Anschreiben, Bemerkungen |
| 1. Person / 2. Person | Anrede, Titel, Nachname, Vorname, E-Mail, Staatsangehörigkeit (ISO-Code, z. B. `DEU`) |
| Adresse | Straße, Hausnummer, Hausnummerzusatz, PLZ, Ort, Ortsteil |

> **Tipp:** Die Spaltenüberschriften passen zum Erzieher-Import. Eine exportierte Datei kann also bearbeitet und wieder eingelesen werden; die Schüler werden dabei über die **Schüler-ID** zugeordnet.

---

## Verfügbare Felder – Betriebe

| Gruppe | Felder |
|--------|--------|
| Betrieb | Betrieb-ID, Name, Namenszusatz, Branche, Betriebsart, Bemerkungen |
| Adresse | Straße, Hausnummer, Hausnummerzusatz, PLZ, Ort |
| Kontakt | Telefon 1, Telefon 2, Fax, E-Mail |
| Merkmale | Ausbildungsbetrieb, Maßnahmenträger, Praktikumsplätze, Belehrung nach ISG, Erweitertes Führungszeugnis, Sichtbar, Sortierung |

Die Spaltenüberschriften passen zum Betriebe-Import. Ansprechpartner und die Zuordnung zu Schülern sind nicht enthalten.

---

## Klassen

Die Kachel **Klassen** exportiert die Klassentabelle der gewählten Schuljahresabschnitte als **CSV** oder **JSON**. Sie hat keine Feldauswahl und keine Exportmasken.

1. Wählen Sie die Schuljahresabschnitte per Checkbox. Es geht ein einzelner Abschnitt, jede beliebige Auswahl oder über **„Alle"** jeder vorhandene Abschnitt. Vorgewählt ist der aktuelle Abschnitt.
2. Wählen Sie das Format.
3. Klicken Sie auf **„Klassen von … exportieren"**.

Alle gewählten Abschnitte landen in **einer Datei**, z. B. `klassen_export_2025-26_1_bis_2026-27_2_2026-12-12.csv`. Jede Zeile ist eine Klasse. Die Spalten *Schuljahr* und *Abschnitt* zeigen, zu welchem Abschnitt sie gehört; die Zeilen sind nach Abschnitt und Sortierung geordnet. Kann ein Abschnitt nicht geladen werden, wird er gemeldet und die übrigen Abschnitte werden trotzdem exportiert.

| Gruppe | Spalten |
|--------|---------|
| Abschnitt | Schuljahr, Abschnitt |
| Klasse | Kürzel, Beschreibung, Jahrgang, Parallelität, Folgeklasse, Vorgängerklasse, Sortierung, Teilstandort, Prüfungsordnung, Klassenleitung |
| Einstellungen | Noteneingabe gesperrt, Ankreuzkompetenzen, Beginn Sommersemester |
| Zusätzlich | Klassen-ID, Anzahl Schüler |

Jahrgang und Klassenleitung erscheinen als Kürzel. Mehrere Klassenleitungen stehen durch Komma getrennt in einer Zelle. Die Spaltenüberschriften passen zum Klassen-Import.

---

## Kataloge

Die Kachel **Kataloge** exportiert die schulinternen Kataloge (wie im SVWS-Client unter *Schule › Kataloge*) – ausschließlich als **JSON** und unverändert, so wie der SVWS-Server sie liefert.

1. Wählen Sie die gewünschten Kataloge per Checkbox aus („Alle" / „Keine" für die Schnellauswahl).
2. Für **Abteilungen** wählen Sie zusätzlich den Schuljahresabschnitt.
3. Klicken Sie auf **„… Kataloge als JSON exportieren"**.

Jeder Katalog wird als **eigene Datei** heruntergeladen, z. B. `katalog_erzieherarten_2026-10-10.json`. Kann ein Katalog nicht geladen werden, wird er in einer Fehlermeldung aufgeführt; die übrigen Kataloge werden trotzdem exportiert.

> **Hinweis:** Bei mehreren Katalogen fragt der Browser beim ersten Mal ggf. nach, ob die Seite mehrere Dateien herunterladen darf. Bestätigen Sie dies.

---

## SVWS-Server

Die Kachel **SVWS-Server** stellt zwei Dateien des verbundenen SVWS-Servers zum Download bereit. Sie werden unverändert heruntergeladen; die Serverversion wird an den Dateinamen angehängt.

| Eintrag | Inhalt | Dateiname (Beispiel) |
|---------|--------|----------------------|
| **Open-API-Spezifikation** | Beschreibung aller REST-Schnittstellen des Servers | `server_1.5.0.json` |
| **Statistikkataloge** | Alle Statistikkataloge des Servers in einer Datei | `allinone_1.5.0.json` |

---

## Hinweise

- **Boolsche Felder** (Ja/Nein-Angaben) werden als `Ja` oder `Nein` exportiert, nicht als `true`/`false`.
- **Geschlecht** wird als Text exportiert (`männlich`, `weiblich`, `divers`, `ohne Angabe`).
- **IDs** werden wo möglich in lesbare Texte aufgelöst (Schulnummer, Jahrgangs­kürzel, Katalog­bezeichnungen). Felder, für die kein Katalog existiert, erscheinen als Zahl.
- **Arrays** (z. B. Schulhistorie, Merkmale) werden als kompaktes JSON innerhalb einer Spalte exportiert.
- Der **Dateiname** enthält automatisch das aktuelle Datum (z. B. `schueler_export_2026-06-10.csv`).
