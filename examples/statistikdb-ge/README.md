# Musterdaten für den Statistik-Import: Gesamtschule

Vollständiger Satz CSV-Dateien für eine Gesamtschule mit Sekundarstufe I und II.

- Schule: **189066, Gesamtschule Wuppertal** („Testschule aus generierten Daten“), Friedrich Engels Allee 123,
  42287 Wuppertal (Schulform GE). Die Schulnummer gehört im Katalog der Schulen zu einer echten Gesamtschule in
  Wuppertal, weil das Schema mit einer Nummer aus dem Katalog angelegt werden muss.
- **Alle Daten sind erfunden.** Rufnummern beginnen mit `01234`, Domains enden auf `.example`.
- Schuljahr 2026/27, 1. Halbjahr; Abgänger im 2. Halbjahr 2025/26 (Abschnitt `2025` / `2`)
- 1350 aktive Schüler, 96 Lehrkräfte

| Jahrgang | Klassen | Schüler |
|----------|---------|---------|
| 05 bis 10 | je sechs (A–F) | 168 je Jahrgang |
| EF, Q1, Q2 | je eine Jahrgangsstufe | 130, 112, 100 |

Alle Dateien: UTF-8, Semikolon als Trennzeichen, Werte in Anführungszeichen.

## Abgänger 2025/26

154 Schüler mit Status `abschluss` oder `abgang`. Sie haben ihren Lernabschnitt in 2025/2 (Klassen `10A`–`10F`
und `Q2` stehen dafür in `klassen.csv`) und im Schulbesuch Entlassdatum, Entlassjahrgang, Entlassgrund und
Abschluss (Spalte `entlassungAbschlussart`).

| Entlassjahrgang | Schlüssel | Abschluss | Anzahl |
|-----------------|-----------|-----------|--------|
| 10 | `A` | ohne Abschluss | 4 |
| 10 | `B` | Erster Schulabschluss ohne Berechtigung für Klasse 10 Typ B | 3 |
| 10 | `C` | Erster Schulabschluss | 8 |
| 10 | `D` | Erweiterter Erster Schulabschluss | 14 |
| 10 | `F` | Mittlerer Schulabschluss | 21 |
| 10 | `G`, `I` | Mittlerer Schulabschluss mit Berechtigung (gymnasiale Oberstufe) | 8, 6 |
| Q2 | `K` | Abitur | 84 |
| Q2 | `H` | Fachhochschulreife, schulischer Teil | 6 |

## Abiturdaten (zweiter Schritt)

`schueler-abitur-faecher.csv` gehört **nicht** zum Statistik-Import. Dieser meldet die Datei als nicht
zugeordnet. Importieren Sie sie danach unter **Abiturdaten**; die Zuordnung zum Abschnitt 2025/2 ergibt sich aus
den Lernabschnitten.

- 90 Abgänger der Q2 mit je zehn Fächern, Halbjahresnoten EF.1 bis Q2.2 und den Ergebnissen beider Blöcke
- 84 bestanden, 4 nicht bestanden, 2 nicht zugelassen
- Block I: 38 gewertete Kurse (Leistungskurse doppelt); vier Prüfungsfächer, Block II mit fünffacher Wertung

## Unterricht 2026/27

| Bereich | Umsetzung |
|---------|-----------|
| Klassenunterricht (`PUK`) | Jahrgänge 05 bis 10 |
| Religion, Praktische Philosophie | Kurse je Jahrgang (`PUT`) |
| Fachleistungsdifferenzierung | E- und G-Kurse: Englisch und Mathematik ab 07, Deutsch ab 08, Chemie ab 09 |
| Wahlpflichtbereich I (`WPI`) | ab 07: Französisch, Naturwissenschaften, Technik, Sozialwissenschaften |
| Oberstufe | alles in Kursen; EF `GKS`/`GKM`, Q1 und Q2 zusätzlich `LK1`/`LK2` und Abiturfächer |

Wochenstunden und Einsatz der Lehrkräfte sind nicht zu einem realistischen Deputat ausgeglichen.

Dazu kommen Praktikumsbetriebe mit Ansprechpartnern für das Betriebspraktikum im Jahrgang 09.
