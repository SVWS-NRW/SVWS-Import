# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Teilleistungen

## Ziel

Den Katalog der **Teilleistungsarten** (z. B. Klassenarbeit, Klausur, Projektarbeit) der Schule verwalten. Öffnen Sie dazu im Import-Bereich die Kachel **Teilleistungen**.

> **Schüler-Teilleistungen** können noch nicht importiert werden: Der SVWS-Server bietet keine Endpunkte, um Teilleistungen zu den Fächern eines Lernabschnitts anzulegen und zu ändern. Der gleichnamige Reiter ist dafür vorgesehen.

## Katalog verwalten

| Aktion | Vorgehen |
|--------|----------|
| Anlegen | Bezeichnung, Sortierung und „sichtbar“ eintragen und **„Anlegen“** wählen |
| Ändern | Wert direkt in der Tabelle bearbeiten – die Änderung wird **sofort gespeichert** |
| Löschen | Zeilen auswählen, **„Löschen“** wählen und bestätigen |

- Eine Bezeichnung darf höchstens 50 Zeichen lang sein und nur einmal vorkommen.
- Verwendete Teilleistungsarten (Spalte „Verwendet“) löscht der Server nicht. Sie können sie stattdessen auf nicht sichtbar setzen.

## Teilleistungsarten importieren

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `bezeichnung` | Pflicht | `1. Klausur` |
| `sortierung` | Optional, ganze Zahl; leer = 32000 | `4` |
| `sichtbar` | Optional, `J`/`N`; leer = sichtbar | `J` |

Beispieldatei: `examples/teilleistungsarten.csv`

Auch der Schild-NRW-Export **`SchuelerTeilleistungen.dat`** lässt sich laden. Daraus werden **nur die verschiedenen Werte der Spalte `Teilleistung`** übernommen. Angaben zu Schülern und Noten werden nicht gespeichert oder übertragen.

Bereits vorhandene Teilleistungsarten (gleiche Bezeichnung, Groß- und Kleinschreibung egal) werden als **„Bereits vorhanden“** angezeigt und nicht gesendet. Sie werden beim Import nicht geändert.

<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="../index.html">Inhaltsverzeichnis</a>
</nav>
