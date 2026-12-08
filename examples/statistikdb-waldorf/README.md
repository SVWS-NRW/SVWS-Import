# Musterdaten für den Statistik-Import: Freie Waldorfschule

Vollständiger Satz CSV-Dateien, wie ihn ein Fremdprogramm für den Statistik-Import liefert.

- Schule: **164112, Freie Waldorfschule Wuppertal** („Testschule aus generierten Daten“), Friedrich Engels Allee 123,
  42287 Wuppertal (Schulform FW)
- 200 aktive Schüler in den Jahrgängen 1 bis 13, einzügig; 26 Lehrkräfte
- Schuljahr 2026/27, 1. Halbjahr (Abschnitt `2026` / `1`)
- Zusätzlich 12 ehemalige Schüler mit Status `abschluss` (10) oder `abgang` (2). Sie haben ihren Lernabschnitt und
  eine Entlassung vor den Sommerferien 2026 im vorherigen Abschnitt (2025/2); die Klassen dieses Abschnitts
  (1, 2, 10, 12 und 13) stehen in `klassen.csv`.
- **Alle Daten sind erfunden.** Nur die Schulnummer stammt aus dem Katalog der Schulen; dort gehört sie zu einer
  Schule in Krefeld, weil das Schema mit einer Nummer aus dem Katalog angelegt werden muss. Rufnummern beginnen mit
  `01234`, Domains enden auf `.example`.

Alle Dateien: UTF-8, Semikolon als Trennzeichen, Werte in Anführungszeichen. Reihenfolge und Import-Bereiche
wie beim Berufskolleg (`../statistikdb-bk/README.md`).

## Besonderheiten der Schulform

| Bereich | Werte |
|---------|-------|
| Schulgliederung | `***` (Standard für diese Schulform) |
| Organisationsform / Klassenart | `1` (Halbtag) / `RK` (Regelklasse) |
| Statistikfächer | Fremdsprachen `E` und `F`, alle anderen Fächer `XX` |
| Kursart | `PUT`, auch im Klassenunterricht (`PUK` ist an der Schulform FW nicht vorgesehen) |
| Abschlüsse der Ehemaligen | Abitur (`K`), Zeugnis der Waldorfschule (`W`), ohne Abschluss (`A`) |

Fachklassen gibt es nicht, deshalb fehlt `kataloge/fachklassen.csv`.

## Schuleingangsphase und Übergangsempfehlung

- EP-Jahre der Klassen 1–4 kommen aus `schueler-lernabschnitte.csv` (Spalte `epJahre`). Sie stehen nur in Abschnitten
  der Klassen 1 und 2; ab Klasse 3 ist das Feld schreibgeschützt und der Server schreibt den Wert fort.
- Normalfall: 1 im ersten, 2 im zweiten Jahr. Wer in Klasse 1 oder 2 wiederholt, hat den Wert 3
  (zwei Kinder in jedem der Klassen 1–4).
- Dafür enthält die Datei Abschnitte aus 2025/2 und, für die heutige Klasse 4, aus 2024/2. Der Statistik-Import
  legt die fehlenden Schuljahresabschnitte an.
- Die Zeilen stehen zeitlich sortiert (älteste zuerst). Erst die Änderung eines späteren Abschnitts schreibt die
  EP-Jahre fort.
- Ab Klasse 5 und bei den Ehemaligen: EP-Jahre `2` im Schulbesuch (`schueler-schulbesuch.csv`,
  Spalte `grundschuleJahreEingangsphase`)
- Klasse 5: Übergangsempfehlung der Grundschule im Schulbesuch

## Kursunterricht

Religionsunterricht ist Kursunterricht je Stufe (`U` Klassen 1–4, `M` 5–8, `O` 9–13): `KR-…` (katholisch),
`ER-…` (evangelisch) und `FR-…` (freier christlicher Religionsunterricht, für alle anderen Schüler). Dazu kommen
Chor (`CHOR-M`, `CHOR-O`) und Orchester (`ORCH-MO`, 30 Schüler ab Klasse 5).

## Praktika

`betriebe.csv`, `ansprechpartner.csv` und `schueler-betriebe.csv` enthalten das Landwirtschaftspraktikum
(Klasse 9), das Betriebspraktikum (Klasse 10) und das Sozialpraktikum (Klasse 11).
