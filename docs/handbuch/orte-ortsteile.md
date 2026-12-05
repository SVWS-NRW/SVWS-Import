# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Orte und Ortsteile

## Ziel

Den **Ortskatalog** (Postleitzahl und Ort) und die **Ortsteile** in SVWS füllen. Öffnen Sie dazu im Import-Bereich die Kachel **Orte und Ortsteile**. Sie hat zwei Reiter: **Orte** und **Ortsteile**.

Wohnorte von Schülerinnen und Schülern, Lehrkräften, Erziehungsberechtigten und Betrieben verweisen auf den Ortskatalog. Steht eine Kombination aus PLZ und Ort dort nicht, kann sie beim Import dieser Daten nicht zugeordnet werden. Füllen Sie den Katalog deshalb **vor** dem Import von Personen und Betrieben.

**Reihenfolge:** erst Orte, dann Ortsteile. Ein Ortsteil gehört immer zu einem Ort, der schon im Katalog stehen muss.

## Reiter „Orte“

### Eigene Datei

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `plz` | **Pflicht**, ohne Leerzeichen, höchstens 10 Zeichen | `53840` |
| `ort` | **Pflicht**, höchstens 50 Zeichen | `Troisdorf` |
| `kreis` | Optional, Kfz-Kennzeichen des Kreises, höchstens 3 Zeichen | `SU` |

Statt `plz` wird auch `postleitzahl` erkannt, statt `ort` auch `ortsname` oder `gemeinde`. Beispieldatei: `examples/orte/orte.csv`

Neue Orte werden dem Bundesland Nordrhein-Westfalen zugeordnet.

### Alle Orte in NRW aus der GeoNames-Datei

Die Datei `examples/orte/DE.zip` enthält alle Postleitzahlen Deutschlands. Sie stammt von GeoNames und darf mit Quellenangabe frei genutzt werden (Lizenz CC BY 4.0, Quelle: geonames.org). Eine aktuelle Fassung erhalten Sie unter download.geonames.org/export/zip/DE.zip.

1. `DE.zip` entpacken.
2. Im Reiter **Orte** auf **„Datei laden“** klicken und die enthaltene **`DE.txt`** auswählen.
3. Die Anwendung erkennt die Datei und meldet, wie viele Orte übernommen wurden.

Dabei gilt:

- Übernommen werden **nur Orte in Nordrhein-Westfalen**, jede Kombination aus PLZ und Ort einmal (rund 870 Einträge).
- **Großkunden-Postleitzahlen** von Ämtern, Gerichten, Banken und Firmen werden übersprungen. Sie sind keine Orte.
- Der **Kreis** wird automatisch als Kfz-Kennzeichen gesetzt, z. B. `SU` für den Rhein-Sieg-Kreis oder `HSK` für den Hochsauerlandkreis.

### Prüfen und senden

Nach dem Laden zeigt die obere Tabelle die Orte, die schon in der Datenbank stehen. Die untere Tabelle enthält die Zeilen der Datei mit einem Status:

| Status | Bedeutung |
|--------|-----------|
| **Bereit** | Wird beim Senden angelegt |
| **Vorhanden** | Ein Ort mit gleicher PLZ und gleichem Namen (Groß- und Kleinschreibung egal) steht schon in der Datenbank. Die Zeile wird nicht gesendet. |
| **Fehler** | Pflichtangabe fehlt, ein Wert ist zu lang oder PLZ und Ort kommen in der Datei mehrfach vor. Die Meldung erscheint, wenn Sie mit der Maus auf den Status zeigen. |
| **Gesendet** | Der Ort wurde angelegt |

- Werte lassen sich direkt in der Tabelle ändern. Die Zeile wird danach neu geprüft.
- **„Vorhandene entfernen“** blendet alle Zeilen mit Status „Vorhanden“ aus. Das ist bei der GeoNames-Datei hilfreich, wenn der Katalog schon weitgehend gefüllt ist.
- **„Alles senden“** legt alle Zeilen mit Status „Bereit“ an. Sind Zeilen angehakt, werden nur diese gesendet.
- Während des Sendens zeigt die Schaltfläche den Fortschritt. Mit **„Stoppen“** brechen Sie nach der laufenden Zeile ab; bereits angelegte Orte bleiben erhalten.
- Lehnt der Server eine Zeile ab, steht seine Meldung im Status. Korrigieren Sie die Zeile und senden Sie erneut.

Vorhandene Orte werden beim Import nicht geändert.

## Reiter „Ortsteile“

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `ortsteil` | **Pflicht**, höchstens 30 Zeichen | `Friedrichstadt` |
| `plz` | **Pflicht**, PLZ des Ortes | `40215` |
| `ort` | **Pflicht**, Name des Ortes | `Düsseldorf` |

Statt `ortsteil` wird auch `stadtteil` erkannt. Es werden CSV-Dateien und `.dat`-Dateien (Trennzeichen `|`) angenommen.

- Über **PLZ und Ort** sucht die Anwendung beim Senden den passenden Eintrag im Ortskatalog. Fehlt der Ort dort, meldet die Zeile „Ort nicht im Katalog gefunden“. Legen Sie den Ort dann im Reiter **Orte** an und senden Sie erneut.
- Die Schreibweise des Ortes muss mit dem Katalog übereinstimmen; Groß- und Kleinschreibung spielt keine Rolle.
- Die obere Tabelle zeigt die Ortsteile, die schon in der Datenbank stehen.

Fertige Ortsteil-Dateien für NRW-Großstädte (u. a. Bielefeld, Dortmund, Düsseldorf, Essen, Köln, Wuppertal) liegen in `examples/ortsteile/`.

## Siehe auch

- [Beispieldateien](beispieldateien.md#orte-und-ortsteile)
- [Schülerdaten anlegen](schuelerdaten-anlegen.md) – nutzt Ort und Ortsteil der Wohnadresse
- [Betriebe anlegen](betriebe-anlegen.md)

<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="../index.html">Inhaltsverzeichnis</a>
</nav>
