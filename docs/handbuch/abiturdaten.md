# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Abiturdaten

## Ziel

Abiturdaten übernehmen, wenn das Abitur nicht im SVWS-Client berechnet wird, vor allem für die
**Statistik**: je Schüler die Prüfungsfächer, die Abiturnote und ob er zugelassen ist, bestanden hat oder
zurückgetreten ist. Der SVWS-Client zeigt das unter **Statistik → Abitur**. Mit der CSV je Fach oder den
Delphi-Dateien übernehmen Sie darüber hinaus alle Fächer mit Halbjahresnoten, Prüfungsergebnissen und die
Ergebnisse beider Blöcke.

Die Kachel **Abiturdaten** erscheint nur bei den Schulformen GY, GE, SG, FW, WF, HI, BK, SB und WB.

Voraussetzungen:

- Der SVWS-Server bietet die Schnittstelle `/abitur` (ab Version 1.6.1).
- Ihr Benutzer hat die Kompetenz **Abiturdaten ändern**.

## Dateiformate

### CSV mit einer Zeile je Schüler

| Spalte | Beschreibung | Beispiel |
|--------|--------------|----------|
| `schuelerId` bzw. `nachname`, `vorname`, `geburtsdatum` | Pflicht, Zuordnung des Schülers | `Müller`, `Ursula`, `28.04.2008` |
| `ab1`, `ab2` | Pflicht, 1. und 2. Abiturfach (Leistungskurse); auch `LK1`, `LK2` | `D`, `PA` |
| `ab3`, `ab4` | Pflicht, 3. und 4. Abiturfach; auch `GKS`, `GKM` | `BI`, `E` |
| `ab5` | Optional, 5. Abiturfach | |
| `ab6` bis `ab8` | Nur Waldorfschulen: 6. bis 8. Abiturfach | |
| `note` | Optional, Abiturnote 1,0 bis 4,0; auch `Abiturnote` | `2,3` |
| `zugelassen`, `bestanden`, `zurueckgetreten` | Optional, `J`/`N`; leer = keine Angabe | `J` |

Beispieldatei: `examples/schueler-abitur.csv`

### CSV mit einer Zeile je Schüler und Fach

Für alle Angaben, die der SVWS-Server speichert. Beispieldatei: `examples/schueler-abitur-faecher.csv`.
Pflicht sind die Zuordnung des Schülers sowie die Spalten `fach` und `abiturfach`; alle anderen Spalten
dürfen fehlen. Auch hier müssen vier Fächer als `abiturfach` 1 bis 4 gekennzeichnet sein.

**Je Fach:**

| Spalte | Beschreibung |
|--------|--------------|
| `fach` | Fachkürzel der Schule, ersatzweise Statistikkürzel |
| `abiturfach` | 1 bis 5 (Waldorf bis 8); leer = kein Prüfungsfach |
| `kursart` | `LK`, `GK`, `ZK`, `PJK`, `VTF`; leer = bisherige, sonst `LK` für Abiturfach 1 und 2, `GK` für die übrigen |
| `lehrer` | Kürzel der Lehrkraft |
| `ef1_art`, `ef1_punkte`, `ef2_art`, `ef2_punkte` | Einführungsphase: Belegung `S` (schriftlich) oder `M` (mündlich), Notenpunkte `00` bis `15` oder `AT` |
| `q11_art`, `q11_punkte`, `q11_stunden`, `q11_markierung` | ebenso für `q12`, `q21`, `q22`; Markierung `+` (gewertet), `-` (nicht gewertet), `/` (nicht auf dem Zeugnis) |
| `zulassungpunkte`, `zulassungdurchschnitt` | Block I: Punktsumme und Durchschnitt des Faches |
| `pruefungpunkte` | Notenpunkte der Abiturprüfung |
| `pruefungzwischenstand`, `pruefunggesamt` | gewichtete Punkte ohne bzw. mit mündlicher Zusatzprüfung |
| `mdlabweichung`, `mdlbestehen`, `mdlfreiwillig` | mündliche Zusatzprüfung, `J`/`N` |
| `mdlreihenfolge`, `mdlpunkte` | Reihenfolge und Notenpunkte der mündlichen Prüfung |
| `fachfacharbeitpunkte`, `fachfacharbeitwertung` | Facharbeit im Fach (Berufliches Gymnasium) |

**Je Schüler** – diese Werte genügen in einer Zeile des Schülers; stehen sie in mehreren, müssen sie
übereinstimmen:

| Spalten | Inhalt |
|---------|--------|
| `note`, `zugelassen`, `bestanden`, `zurueckgetreten` | Ergebnis |
| `fehlstunden`, `fehlstunden_unentschuldigt` | Fehlstunden |
| `block1_kurse`, `block1_defizite`, `block1_defizite_lk`, `block1_defizite_0punkte` | Block I: Kurse und Defizite |
| `block1_punkte`, `block1_durchschnitt`, `block1_punkte_gk`, `block1_punkte_lk` | Block I: Punkte (`block1_punkte` ist die normierte Summe) |
| `block2_punkte`, `block2_defizite`, `block2_defizite_lk` | Block II |
| `gesamtpunkte`, `verbesserung_ab_punktzahl`, `verbesserung_punkte` | Gesamtergebnis |
| `bll_art` (`K` keine, `P` Projektkurs, `E` extern), `bll_punkte`, `bll_thema` | besondere Lernleistung |
| `projektkurs_thema`, `facharbeit_fach`, `facharbeit_punkte`, `fremdsprache_seki_geprueft` | Weiteres |

Diese Spalten werden auch in der CSV mit einer Zeile je Schüler gelesen.

Nicht möglich ist die Angabe des belegten Kurses.

### Delphi-Dateien

Wählen Sie **`SchuelerAbitur.dat`** und **`SchuelerAbiFaecher.dat`** gemeinsam aus. Die beiden Dateien
werden je Schüler zu einer Zeile zusammengeführt und **vollständig** übernommen:

- aus `SchuelerAbiFaecher.dat` alle Fächer mit Kursart, Halbjahresnoten und Prüfungsergebnissen; die Spalte
  `Abifach` bestimmt die Prüfungsfächer
- aus `SchuelerAbitur.dat` Zulassung (`R` = zurückgetreten), Bestanden, Gesamtnote und die Ergebnisse beider
  Blöcke, besondere Lernleistung, Projektkurs und Facharbeit

Nicht übernommen werden die Latinums- und Graecumsangaben (sie gehören zur Sprachenfolge), `Jahr`,
`Abschnitt` und die Sortierung. Schüler ohne Prüfungsfächer, Note und Zulassung werden nicht angezeigt.
Die Spalte **Fachangaben** zeigt, für wie viele Fächer Angaben vorliegen; in der Tabelle sind diese Angaben
nicht bearbeitbar.

## Vorhandene Abiturdaten

Mit **Überschreiben** bleiben Werte erhalten, zu denen die Datei nichts angibt, zum Beispiel Noten, wenn Sie
nur eine CSV-Datei importieren: Fächer, Halbjahre und Angaben, die die Datei nicht nennt, bleiben. Nennt die
CSV-Datei andere Prüfungsfächer, verlieren die bisherigen nur ihre Abiturfachnummer. Die Delphi-Dateien nennen
alle Fächer: dort nicht aufgeführte Fächer werden entfernt, die Halbjahre ersetzt.

Abiturdaten lassen sich nicht löschen, nur überschreiben.

## Prüfungen

- Die Schüler werden über die Schüler-ID oder über Name und Geburtsdatum zugeordnet.
- Die Fächer werden über das **Fachkürzel der Schule** zugeordnet, ersatzweise über das Statistikkürzel.
  Jedes Fach braucht ein Statistikkürzel, sonst erscheint es nicht in der Statistik.
- Die ersten vier Abiturfächer sind Pflicht, die Nummern lückenlos, kein Fach darf doppelt vorkommen.
- „Bestanden“ setzt die Zulassung voraus und schließt „zurückgetreten“ aus.

Der Server prüft beim Senden zusätzlich die Punktzahlen und ob das Statistikkürzel im Schuljahr und für die
Schulform gültig ist. Die Ergebnisse werden nicht nachgerechnet.

Die Spalte **Statistikkürzel** zeigt, wie die Fächer in der Statistik erscheinen.

## Abiturabschnitt

Die Abiturdaten werden dem letzten Lernabschnitt des Schülers **in einem 2. Halbjahr** zugeordnet (Q2.2),
am Weiterbildungskolleg dem letzten Semester. Die Spalte **Abiturabschnitt** zeigt ihn an. Eine Angabe in der
Datei ist nicht nötig.

Hat der Schüler schon Abiturdaten mit einem Abschnitt, bleibt dieser beim Überschreiben erhalten. Weicht er
vom letzten ab, etwa nach einer Wiederholung der Q2, zeigt die Spalte **Abiturabschnitt** beide, und über der
Tabelle erscheint ein Hinweis. Der Import verschiebt vorhandene Abiturdaten nicht, auch wenn Ihre Datei
einen neuen Prüfungsversuch beschreibt.

Hat der Schüler danach schon einen Lernabschnitt in einem höheren Jahrgang, etwa im 1. Halbjahr der Q2,
wird die Zeile abgelehnt: Sonst landeten die Abiturdaten in Q1.2.

Hintergrund: Die Statistik wird im Herbst geliefert. Die Abiturienten sind dann schon Abgänger, und die
Statistik wertet die Abiturdaten aus dem Abschnitt der letzten Versetzung aus (2. Halbjahr des Vorjahres).
Importieren Sie die Abiturdaten deshalb erst, wenn die Lernabschnitte des Abiturhalbjahres angelegt sind.
