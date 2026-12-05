# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Weitere Kataloge

## Ziel

Schulinterne Kataloge in SVWS füllen, auf die Schüler- und Lernabschnittsdaten verweisen. Öffnen Sie dazu im Import-Bereich die Kachel **Weitere Kataloge**. Sie hat einen Reiter je Katalog:

| Reiter | Inhalt |
|--------|--------|
| **Förderschwerpunkte** | Förderschwerpunkte der Schule mit Statistik-Kürzel |
| **Fachklassen** | Fachklassen des Berufskollegs; nur an Berufskollegs (BK) und Förderschulen im Berufskolleg-Bereich (SB) |
| **Konfessionen** | Konfessionen bzw. Religionen der Schüler |
| **Erzieherarten** | Arten der Erziehungsberechtigten, z. B. Eltern, Mutter, Vater |
| **Telefonarten** | Arten der Telefonnummern, z. B. Festnetz, Mobilnummer |
| **Haltestellen** | Haltestellen mit Entfernung zur Schule |
| **Fahrschülerarten** | Arten der Schülerbeförderung, z. B. Bus oder Bahn |
| **Entlassgründe** | Gründe für die Entlassung von Schülern, z. B. Schulwechsel oder Umzug |
| **Kindergärten** | Kindergärten, die Schüler vor der Einschulung besucht haben; nur an Schulen mit Primarstufe |
| **Schulen** | Andere Schulen, z. B. Herkunfts- und Abgangsschulen |

Füllen Sie diese Kataloge **vor** dem Import der Schülerdaten, damit die Einträge dort zugeordnet werden können.

## Bedienung

Alle Reiter funktionieren gleich:

1. Beim Öffnen des Reiters zeigt die obere Tabelle die Einträge, die schon in der Datenbank stehen.
2. **„Datei laden“** liest eine CSV-Datei (Trennzeichen `;` oder `,`) oder eine `.dat`-Datei (Trennzeichen `|`). Die Spaltennamen sind unabhängig von Groß- und Kleinschreibung.
3. Die untere Tabelle zeigt die Zeilen der Datei mit einem Status:

| Status | Bedeutung |
|--------|-----------|
| **Bereit** | Wird beim Senden angelegt |
| **Vorhanden** | Der Eintrag steht schon in der Datenbank (Merkmal siehe Reiter). Die Zeile wird nicht gesendet. |
| **Fehler** | Pflichtangabe fehlt, ein Wert ist zu lang, ein Kürzel steht nicht im Landeskatalog oder ein Eintrag kommt in der Datei mehrfach vor. Die Meldung erscheint, wenn Sie mit der Maus auf den Status zeigen. |
| **Gesendet** | Der Eintrag wurde angelegt |

- Werte lassen sich direkt in der Tabelle ändern. Die Zeile wird danach neu geprüft.
- **„Alles senden“** legt alle Zeilen mit Status „Bereit“ an. Sind Zeilen angehakt, werden nur diese gesendet.
- **„Vorhandene entfernen“** blendet alle Zeilen mit Status „Vorhanden“ aus.
- Mit **„Stoppen“** brechen Sie das Senden nach der laufenden Zeile ab; bereits angelegte Einträge bleiben erhalten.
- Lehnt der Server eine Zeile ab, steht seine Meldung im Status.

Vorhandene Einträge werden nicht geändert. In allen Reitern sind außerdem diese Spalten möglich:

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `sortierung` | Optional, ganze Zahl; ohne Angabe 32000 | `1` |
| `sichtbar` | Optional, `J`/`N`, `ja`/`nein` oder `true`/`false`; ohne Angabe sichtbar | `J` |

Kürzel aus den **Landeskatalogen** (Statistik-Kürzel, Gliederungen, Fachklassen, Schulformen) werden gegen den Katalog des SVWS-Servers für das Schuljahr des aktuellen Abschnitts geprüft.

## Reiter „Förderschwerpunkte“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `kuerzel` | **Pflicht**, Statistik-Kürzel aus dem Landeskatalog | `LB` |
| `bezeichnung` | Optional, höchstens 50 Zeichen; ohne Angabe die Bezeichnung des Landeskatalogs | `Lernen` |

Statt `kuerzel` wird auch `kuerzelStatistik` oder `statistikkrz` erkannt. Gültige Kürzel sind u. a. `LB` (Lernen), `EZ` (Emotionale und soziale Entwicklung), `SB` (Sprache), `GB` (Geistige Entwicklung), `KB` (Körperliche und motorische Entwicklung), `GH`/`SG` (Hören und Kommunikation), `BL`/`SH` (Sehen) und `KR` (Klinikschule).

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank. Sie darf dort nur einmal vorkommen.

## Reiter „Fachklassen“

Der Reiter erscheint nur an Schulen der Schulform **BK** oder **SB**.

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `gliederung` | **Pflicht**, Kürzel der Schulgliederung des Berufskollegs | `A01` |
| `fachklasse` | **Pflicht**, Fachklassenschlüssel mit Anhang | `101-00` |
| `kuerzel` | Optional, ohne Leerzeichen, höchstens 100 Zeichen; muss eindeutig sein | `AM` |
| `bezeichnung` | Optional, höchstens 100 Zeichen | `Anlagenmechaniker` |
| `bezeichnungWeiblich` | Optional, höchstens 100 Zeichen | `Anlagenmechanikerin` |

- Die Fachklasse muss zur **Gliederung** passen: Jede Gliederung gehört zu einem BK-Index (z. B. A01 zum Index 10), und nur dessen Fachklassen sind zulässig. Der Schlüssel darf auch mit Index angegeben werden, z. B. `10-10100`.
- Leere Bezeichnungen sowie **Berufsebenen** und **DQR-Niveau** werden aus dem Landeskatalog übernommen.
- Statt `gliederung` wird auch `schulgliederung` erkannt, statt `fachklasse` auch `fks` oder `fachklassenschluessel`.

**Vorhanden:** Die Fachklasse steht in derselben Gliederung schon in der Datenbank.

## Reiter „Konfessionen“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `kuerzel` | **Pflicht**, Statistik-Kürzel der Religion | `KR` |
| `bezeichnung` | Optional, höchstens 30 Zeichen; ohne Angabe die Bezeichnung des Landeskatalogs | `römisch-katholisch` |
| `bezeichnungZeugnis` | Optional, Bezeichnung auf dem Zeugnis, höchstens 50 Zeichen | `katholisch` |

Gültige Kürzel: `AR` (alevitisch), `ER` (evangelisch), `HR` (jüdisch), `IR` (islamisch), `KR` (katholisch), `ME` (mennonitisch), `OH` (ohne Bekenntnis), `OR` (griechisch-orthodox), `SO` (syrisch-orthodox), `XO` (sonstige orthodoxe), `XR` (andere Religionen). Mehrere Konfessionen dürfen dasselbe Kürzel haben, z. B. „evangelisch“ und „evangelisch-reformiert“ mit `ER`.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank. Sie darf dort nur einmal vorkommen.

## Reiter „Erzieherarten“ und „Telefonarten“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | **Pflicht**, höchstens 30 Zeichen | `Eltern` bzw. `Mobilnummer` |

Statt `bezeichnung` wird auch `erzieherart` bzw. `telefonart` erkannt.

Die Importe der [Erzieherdaten und Telefonnummern](schuelerdaten-anlegen.md) ordnen die Arten über die Bezeichnung zu. Unbekannte Erzieherarten legt der Erzieher-Import beim Senden selbst an, bei unbekannten Telefonarten fragt der Telefon-Import nach. Hier legen Sie die Arten vorab mit Sortierung und Sichtbarkeit an, unabhängig von den Schülerdaten.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank. Sie darf dort nur einmal vorkommen.

## Reiter „Haltestellen“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | **Pflicht**, höchstens 30 Zeichen | `Hauptbahnhof` |
| `entfernung` | Optional, Entfernung zur Schule in km, Komma oder Punkt | `2,5` |

Statt `bezeichnung` wird auch `haltestelle` erkannt, statt `entfernung` auch `entfernungSchule`.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank.

## Reiter „Fahrschülerarten“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | **Pflicht**, höchstens 30 Zeichen | `Bus` |

Statt `bezeichnung` wird auch `fahrschuelerart` erkannt.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank.

## Reiter „Entlassgründe“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | **Pflicht**, höchstens 30 Zeichen | `Schulwechsel` |

Statt `bezeichnung` wird auch `entlassgrund` erkannt.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank. Sie darf dort nur einmal vorkommen.

## Reiter „Kindergärten“

Der Reiter erscheint nur an Schulen mit Primarstufe, also an Grundschulen (G), Volksschulen (V), PRIMUS-Schulen (PS), Förderschulen im Bereich Grund-/Hauptschule (S), Klinikschulen (KS) sowie Waldorf- und Hiberniaschulen (FW, WF, HI).

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | **Pflicht**, höchstens 100 Zeichen | `Marienkäfer` |
| `strassenname`, `hausNr`, `hausNrZusatz` | Optional, Anschrift | `Wiesenstraße`, `7`, `a` |
| `plz`, `ort` | Optional; Ort höchstens 30 Zeichen | `53842`, `Troisdorf` |
| `tel`, `email` | Optional | `02241 555010` |
| `bemerkung` | Optional, höchstens 50 Zeichen | `Familienzentrum` |

Statt `bezeichnung` wird auch `kindergarten` erkannt, statt `tel` auch `telefon`, statt `hausNr` auch `hausnummer`.

Der Import der [Schulbesuchsdaten](schuelerdaten-anlegen.md) ordnet den Kindergarten eines Schülers über die Bezeichnung zu und legt unbekannte Kindergärten nur mit Bezeichnung an. Legen Sie die Kindergärten hier vorab an, sind Anschrift und Kontakt gleich mit erfasst.

**Vorhanden:** Die Bezeichnung steht schon in der Datenbank. Sie darf dort nur einmal vorkommen.

## Reiter „Schulen“

### Aus der Landesschulliste übernehmen

Der SVWS-Server kennt die Schulen in NRW aus der Schuldatei des Landes. Diese **Landesschulliste** nutzen Sie auf zwei Wegen:

- **„Aus Landesschulliste“** öffnet die Liste. Suchen Sie nach Schulnummer, Name, PLZ oder Ort, haken Sie die gewünschten Schulen an und klicken Sie auf **„… übernehmen“**. Die Schulen erscheinen mit Name, Kurzbezeichnung, Schulform, Anschrift, Telefon und E-Mail als neue Zeilen in der Tabelle. Das Häkchen in der Kopfzeile wählt alle Schulen aus, die der Suche entsprechen.
- **Datei mit Schulnummern:** Beim Laden einer Datei werden leere Angaben zu Schulen, die in der Landesschulliste stehen, ergänzt. Eine Datei mit der Spalte `schulnummer` genügt also. Angaben aus der Datei haben Vorrang; die Anschrift wird nur übernommen, wenn in der Datei weder Straße noch Hausnummer stehen.

Schulen, die schon in der Datenbank oder in der Tabelle stehen, lassen sich in der Liste nicht auswählen. Ein **Kürzel** steht nicht in der Landesschulliste; vergeben Sie es bei Bedarf vor dem Senden in der Tabelle.

### Eigene Datei

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schulnummer` | **Pflicht**, sechsstellig: `1…` für Schulen in NRW, `9…` für sonstige Schulen | `199993` |
| `name` | **Pflicht**, höchstens 120 Zeichen; darf in der Datei fehlen, wenn die Schule in der Landesschulliste steht | `Städtisches Gymnasium Musterstadt` |
| `kurzbezeichnung` | Höchstens 40 Zeichen; ohne Angabe der Name, wenn er kurz genug ist | `Gymnasium Musterstadt` |
| `kuerzel` | Optional, ohne Leerzeichen, höchstens 10 Zeichen; muss eindeutig sein | `GY-MU` |
| `schulform` | Optional, Kürzel der Schulform | `GY` |
| `strassenname`, `hausnummer`, `zusatzHausnummer` | Optional, Anschrift | `Lindenallee`, `12`, `a` |
| `plz`, `ort` | Optional | `53840`, `Troisdorf` |
| `telefon`, `fax`, `email`, `schulleiter` | Optional | |

Bei Schulnummern mit `9…` wird die Schulform im Katalog der Herkunftsschulformen gesucht.

**Vorhanden:** Eine Schule mit dieser Schulnummer steht schon in der Datenbank.

## Siehe auch

- [Beispieldateien](beispieldateien.md#weitere-kataloge)
- [Schülerdaten anlegen](schuelerdaten-anlegen.md)

<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="../index.html">Inhaltsverzeichnis</a>
</nav>
