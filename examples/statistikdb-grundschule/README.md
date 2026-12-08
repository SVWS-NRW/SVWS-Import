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

EP-Jahre stehen in `schueler-lernabschnitte.csv` (Spalte `epJahre`), nur in Abschnitten der Jahrgänge 1 und 2.
In den Jahrgängen 3 und 4 ist das Feld schreibgeschützt, der Server schreibt den Wert aus den früheren
Abschnitten fort.

- Normalfall: im Jahrgang 1 der Wert 1, im Jahrgang 2 der Wert 2.
- Wer im Jahrgang 1 oder 2 wiederholt, hat den Wert 3: je drei Kinder in allen vier heutigen Jahrgängen.
- Dafür enthält die Datei Abschnitte aus früheren Jahren: 2025/2, für die heutigen 4. Klassen 2024/2 und für die
  Abgänger 2023/2. Der Statistik-Import legt die fehlenden Schuljahresabschnitte an.
- Die Zeilen stehen zeitlich sortiert (älteste zuerst). Erst die Änderung eines späteren Abschnitts schreibt die
  EP-Jahre in die Jahrgänge 3 und 4 fort.
