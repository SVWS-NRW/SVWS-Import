# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Import-Assistent nutzen (Schritt für Schritt)


## Ziel

Sie führen einen geführten Import in klaren Schritten durch.

## Aufruf

Den Assistenten erreichen Sie über **„Import-Assistent“** oben in der Navigationsleiste, neben „Export“.

## Verfügbare Module

Nutzbar sind **Schüler-** und **Lehrerstammdaten** sowie **[Fächer](faecher-anlegen.md)**, **[Jahrgänge](jahrgaenge-anlegen.md)** und **[Klassen](klassen-anlegen.md)**. Betriebe sind als **„In Vorbereitung“** gekennzeichnet und noch nicht wählbar. Verwenden Sie dafür die gleichnamigen Kacheln im Import-Bereich.

## Schrittfolge im Assistenten

1. Importmodul wählen und Datei hochladen
2. Rohdatenvorschau kontrollieren
3. Spalten-Mapping anpassen
4. Validierung prüfen und Fehler korrigieren
5. Import senden und Ergebnis auswerten

## Hinweise zur Nutzung

- **Ja/Nein-Angaben** werden in allen Importen gleich gelesen: `J`, `ja`, `true`, `1`, `x` bedeuten Ja, `N`, `nein`, `false`, `0` bedeuten Nein (Groß- und Kleinschreibung egal). Andere Werte werden als Fehler gemeldet.

- Bei unklaren Fehlern zuerst die Quelldatei prüfen.
- Kritische Felder immer manuell kontrollieren.
- Bei großen Datenmengen mit Testausschnitt starten.

## Screenshots

![Schritt 1 – Modulauswahl und Datei hochladen](../assets/assistent-schritt1-modulauswahl.png)

![Schritt 3 – Spalten-Mapping: Quellspalten den SVWS-Feldern zuordnen](../assets/assistent-schritt3-mapping.png)

![Schritt 4 – Validierung: fehlerhafte Zeilen sind rot markiert, Details per Tooltip](../assets/assistent-schritt4-validierung.png)

![Schritt 5 – Importergebnis mit Anzahl erfolgreicher und fehlerhafter Datensätze](../assets/assistent-schritt5-ergebnis.png)


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="lehrerdaten-anlegen.html">« Lehrerdaten anlegen</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="klassen-anlegen.html">Klassen anlegen »</a>
</nav>
