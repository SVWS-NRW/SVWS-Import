# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Abiturdaten

## Ziel

Die Abiturdaten für die **Statistik** übernehmen, wenn das Abitur nicht im SVWS-Client berechnet wird:
je Schüler die Prüfungsfächer, die Abiturnote und ob er zugelassen ist, bestanden hat oder zurückgetreten ist.
Der SVWS-Client zeigt diese Daten unter **Statistik → Abitur**.

Die Kachel **Abiturdaten** erscheint nur an Gymnasien, Gesamtschulen, Berufskollegs, Weiterbildungskollegs
und Schulen für Kranke (Schulformen GY, GE, BK, WB, SB).

> **Senden ist noch nicht möglich.** Der SVWS-Server bietet noch keinen Endpunkt, um Abiturdaten zu
> speichern. Sie können die Dateien bereits laden und prüfen.

## Dateiformate

### CSV mit einer Zeile je Schüler

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuelerId` bzw. `nachname`, `vorname`, `geburtsdatum` | Pflicht, Zuordnung des Schülers | `Müller`, `Ursula`, `28.04.2008` |
| `ab1`, `ab2` | Pflicht, 1. und 2. Abiturfach (Leistungskurse); auch `LK1`, `LK2` | `D`, `PA` |
| `ab3`, `ab4` | Pflicht, 3. und 4. Abiturfach; auch `GKS`, `GKM` | `BI`, `E` |
| `ab5` | Optional, 5. Abiturfach | |
| `note` | Optional, Abiturnote 1,0 bis 4,0; auch `Abiturnote` | `2,3` |
| `zugelassen`, `bestanden`, `zurueckgetreten` | Optional, `J`/`N`; leer = nein | `J` |

Beispieldatei: `examples/schueler-abitur.csv`

### Delphi-Dateien

Wählen Sie **`SchuelerAbitur.dat`** und **`SchuelerAbiFaecher.dat`** gemeinsam aus. Die beiden Dateien
werden je Schüler zu einer Zeile zusammengeführt:

- aus `SchuelerAbiFaecher.dat` die Fächer mit einer Nummer in der Spalte `Abifach`
- aus `SchuelerAbitur.dat` die Spalten `Zugelassen` (`R` = zurückgetreten), `Bestanden` und `Gesamtnote`

Schüler ohne Prüfungsfächer, Note und Zulassung werden nicht angezeigt.

## Prüfungen

- Die Schüler werden über die Schüler-ID oder über Name und Geburtsdatum zugeordnet.
- Die Fächer werden über das **Fachkürzel der Schule** zugeordnet, ersatzweise über das Statistikkürzel.
  Jedes Fach braucht ein Statistikkürzel, sonst erscheint es nicht in der Statistik.
- Die ersten vier Abiturfächer sind Pflicht, kein Fach darf doppelt vorkommen.
- „Bestanden“ setzt die Zulassung voraus und schließt „zurückgetreten“ aus.

Die Spalte **Statistikkürzel** zeigt, wie die Fächer in der Statistik erscheinen.

## Abiturabschnitt

Die Abiturdaten werden dem **letzten Lernabschnitt** des Schülers zugeordnet, also dem Halbjahr, in dem er
das Abitur abgelegt hat (Q2.2, am Weiterbildungskolleg das letzte Semester). Die Spalte **Abiturabschnitt**
zeigt ihn an. Eine Angabe in der Datei ist nicht nötig.

Hintergrund: Die Statistik wird im Herbst geliefert. Die Abiturienten sind dann schon Abgänger, und die
Statistik wertet die Abiturdaten aus dem Abschnitt der letzten Versetzung aus (2. Halbjahr des Vorjahres).
Importieren Sie die Abiturdaten deshalb erst, wenn die Lernabschnitte des Abiturhalbjahres angelegt sind.
