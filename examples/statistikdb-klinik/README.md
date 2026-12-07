# Beispieldaten Klinikschule

Erfundene Daten für den [Statistik-Import](../../docs/handbuch/statistik-import.md), Schuljahr 2026/27, 1. Halbjahr.

- Schule: **185036, Klinikschule Wuppertal** („Testschule aus generierten Daten“), Friedrich Engels Allee 123,
  42287 Wuppertal. Die Schulnummer gehört im Katalog der Schulen zur Christophorusschule, Städtische Klinikschule
  in Krefeld. Alle Daten hier sind erfunden. Name und Anschrift ersetzt der Import durch die Angaben aus
  `schule-stammdaten.csv`.
- 50 Schüler in den Jahrgängen 1–10, dazu 6, die zum Ende von 2025/26 an ihre Stammschule zurückgekehrt sind.
- 12 Lehrkräfte.
- Namen, Anschriften, Rufnummern, E-Mail-Adressen und Betriebe sind erfunden.

## Besonderheiten der Klinikschule

- Schulgliederung `AB` (allgemeinbildend), Jahrgänge 01–10.
- Die fünf Lerngruppen `PR`, `U`, `M`, `O` und `AMB` sind jahrgangsübergreifend und haben daher keinen
  Klassenjahrgang. Der Jahrgang steht beim einzelnen Schüler.
- Klassenart `PG` (Präsenzgruppe), in der Gruppe `AMB` die Klassenart `AM` (ambulante Maßnahmen).
- Die meisten Schüler sind erst seit Beginn des Schuljahres 2026/27 hier. Die Jahrgänge 2 und 3 und die
  zurückgekehrten Schüler waren schon im 2. Halbjahr 2025/26 da.
- Kurse: Religion und Praktische Philosophie, Französisch, Förderunterricht (Kursart `FU`) in Deutsch und
  Mathematik.
- Praktikum der Gruppe `O` bei drei Betrieben.

## Schuleingangsphase und Übergangsempfehlung

- EP-Jahre der Jahrgänge 1 und 2 stehen in `schueler-lernabschnitte.csv` (Spalte `epJahre`), für die heutigen
  Jahrgänge 2 und 3 auch im Abschnitt 2025/2.
- Ab Jahrgang 5 stehen sie in `schueler-schulbesuch.csv` (`grundschuleJahreEingangsphase`).
- Die Übergangsempfehlung ist für den Jahrgang 5 eingetragen.

## Nicht enthalten

- Förderschwerpunkte: Der Statistik-Import legt den Katalog der Förderschwerpunkte nicht an.
- Herkunftsschulen (Stammschulen), damit keine erfundenen Patienten mit echten Schulen verknüpft werden.
