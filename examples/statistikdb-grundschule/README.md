# Beispieldaten Grundschule

Erfundene Daten für den [Statistik-Import](../../docs/handbuch/statistik-import.md), Schuljahr 2026/27, 1. Halbjahr.

- Schule: **105983, Grundschule Wuppertal** („Testschule aus generierten Daten“), Friedrich Engels Allee 123,
  42287 Wuppertal. Die Schulnummer gehört im Katalog der Schulen zu einer echten städtischen Gemeinschaftsgrundschule
  in Wuppertal. Alle Daten hier sind erfunden. Name und Anschrift ersetzt der Import durch die Angaben aus
  `schule-stammdaten.csv`.
- 220 Schüler in den Klassen 1A–1C, 2A–2C, 3A, 3B, 4A und 4B (je 22), dazu 12, die zum Ende von 2025/26 zur
  weiterführenden Schule gewechselt sind.
- 16 Lehrkräfte.
- Namen, Anschriften, Rufnummern, E-Mail-Adressen und Kindergärten sind erfunden.

## Besonderheiten der Grundschule

- Offener Ganztag: etwa die Hälfte der Schüler hat die Organisationsform `4`.
- Schulbesuch: Einschulungsjahr, Einschulungsart (`51`, `52`, `53`), Dauer des Kindergartenbesuchs und
  Kindergarten; für einen Teil der Erstklässler der Sprachförderkurs.
- Kurse: Religion und Praktische Philosophie je Jahrgang, Förderunterricht (Kursart `FUT`) und
  Arbeitsgemeinschaften im Ganztag (Kursart `AGGT`).
- Keine Praktikumsbetriebe.

## Schuleingangsphase

- EP-Jahre stehen in `schueler-lernabschnitte.csv` (Spalte `epJahre`): Jahrgang 1 mit 1, Jahrgang 2 mit 2,
  drei Kinder im Jahrgang 2 mit 3.
- Für die heutigen Jahrgänge 2 und 3 gibt es zusätzlich den Abschnitt 2025/2.
- Der Jahrgang 4 hat keine EP-Jahre: Der Server lässt sie nur in Abschnitten der Jahrgänge 1 und 2 ändern, und
  ein so weit zurückliegender Abschnitt wird nicht angelegt.
