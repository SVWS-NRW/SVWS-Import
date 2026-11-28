# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Fächer anlegen


## Ziel

Den Fächerkatalog der Schule über eine CSV- oder XLSX-Datei in SVWS anlegen. Fächerkürzel werden in allen Unterrichtsimporten referenziert – dieser Import sollte deshalb früh erfolgen.

## Schritte (Kachel „Fächer“)

1. Öffnen Sie die Kachel **Fächer** im Import-Bereich.
2. Klicken Sie auf **„Datei laden"** und wählen Sie Ihre CSV- oder XLSX-Datei.
3. Prüfen Sie in der Vorschautabelle, ob die Spalten korrekt erkannt wurden.
4. Führen Sie das Spalten-Mapping durch: ordnen Sie die Quellspalten den SVWS-Feldern zu.
5. Korrigieren Sie rot markierte Pflichtfelder.
6. Klicken Sie auf **„Importieren"** und prüfen Sie das Ergebnis.

## Import mit dem Import-Assistenten

Fächer lassen sich auch über den **Import-Assistenten** (oben in der Navigationsleiste) anlegen. Er nimmt CSV, XLSX und den Schild-NRW-Export `Faecher.dat` an und überträgt auch die optionalen Felder dieser Seite.

- **Pflicht** sind Kürzel, Bezeichnung und **Statistik-Kürzel**. Der SVWS-Server lehnt Fächer ohne gültiges Statistik-Kürzel ab.
- **Kürzel und Bezeichnung** dürfen jeweils nur einmal vorkommen (Groß- und Kleinschreibung egal). Das und das Statistik-Kürzel prüft erst der Server beim Senden; die Meldung steht dann bei der Zeile. Prüfen Sie besonders Schild-Exporte vorher auf doppelte Bezeichnungen.
- **Unterrichtssprache:** `D`, `E`, `F`, `I`, `N`, `S`, `T`, `Z` oder der Sprachname, z. B. `Englisch`.
- **Ja/Nein-Felder:** `J`/`N`, `ja`/`nein` oder `true`/`false`.
- Ohne Angabe werden Fächer **sichtbar** angelegt und mit der Sortierung 32000 eingeordnet.
- Bei `Faecher.dat` wird `Sortierung S1` als Sortierung vorgeschlagen; `Sortierung S2` und `Gewichtung` werden nicht übertragen.
- Vorhandene Fächer werden nicht überschrieben.

## Aufbau der CSV-Datei

### Pflichtfelder

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `kuerzel` | Eindeutiges Fachkürzel | `D` |
| `bezeichnung` | Voller Fachname | `Deutsch` |

### Wichtige optionale Felder

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `kuerzelStatistik` | Kürzel für amtliche Statistik | `D` |
| `bezeichnungZeugnis` | Bezeichnung auf dem Zeugnis | `Deutsch` |
| `bezeichnungUeberweisungszeugnis` | Bezeichnung auf Überweisungszeugnis | `Deutsch` |
| `sortierung` | Anzeigereihenfolge (niedrig = weit oben) | `10` |
| `istSichtbar` | Im SVWS-Client anzeigen? (`true`/`false`) | `true` |
| `aufZeugnis` | Standardmäßig auf Zeugnis drucken? (`true`/`false`) | `true` |
| `istFremdsprache` | Ist das Fach eine Fremdsprache? (`true`/`false`) | `false` |
| `istOberstufenFach` | Für die Oberstufe relevant? (`true`/`false`) | `true` |
| `istPruefungsordnungsRelevant` | Prüfungsordnungsrelevant? (`true`/`false`) | `true` |
| `istNachpruefungErlaubt` | Nachprüfung zulässig? (`true`/`false`) | `true` |
| `istSchriftlichZK` | Schriftlich im Zentralabitur? (`true`/`false`) | `true` |
| `holeAusAltenLernabschnitten` | Noten aus alten Abschnitten übernehmen? (`true`/`false`) | `true` |

## Beispieldatei

Unter `examples/faecher.csv` finden Sie einen vollständigen Fächerkatalog. Ein Auszug:

```csv
"kuerzel";"kuerzelStatistik";"bezeichnung";"bezeichnungZeugnis";"sortierung";"istSichtbar";"aufZeugnis";"istFremdsprache";"istOberstufenFach"
"D";"D";"Deutsch";"Deutsch";"10";"true";"true";"false";"true"
"E";"E";"Englisch";"Englisch";"20";"true";"true";"true";"true"
"M";"M";"Mathematik";"Mathematik";"30";"true";"true";"false";"true"
```

## Häufige Fehler und Lösungen

| Fehlermeldung | Ursache | Lösung |
|---------------|---------|--------|
| Pflichtfeld `kuerzel` fehlt | Spalte nicht gemappt oder leer | Spalten-Mapping prüfen |
| Doppeltes Kürzel | Fach existiert bereits | Kürzel eindeutig machen oder Eintrag in SVWS prüfen |
| `true`/`false`-Feld nicht erkannt | Wert enthält Leerzeichen oder unbekannten Text | Wert exakt als `true` oder `false` schreiben |

## Nachkontrolle

- Fachkürzel sind eindeutig und stimmen mit den Kürzeln überein, die in Unterrichtsdateien verwendet werden
- Fremdsprachen sind als `istFremdsprache: true` markiert
- Oberstufenfächer haben `istOberstufenFach: true`


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="jahrgaenge-anlegen.html">« Jahrgänge anlegen</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="schuljahresabschnitte-laden.html">Schuljahresabschnitte laden »</a>
</nav>
