# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Klassen anlegen


## Ziel

Klassenstammdaten für einen Schuljahresabschnitt über eine CSV- oder XLSX-Datei in SVWS anlegen. Klassen müssen vor dem [Klassenunterricht-Import](unterricht-klassenunterricht.md) vorhanden sein.

## Voraussetzungen

- Jahrgänge sind bereits in SVWS angelegt (Kürzel werden referenziert)
- Lehrkräfte sind bereits angelegt (Kürzel des Klassenlehrers wird referenziert)
- Der Schuljahresabschnitt ist vorhanden

## Schritte

1. Öffnen Sie die Kachel **Klassen** im Import-Bereich.
2. Klicken Sie auf **„Datei laden"** und wählen Sie Ihre CSV- oder XLSX-Datei.
3. Prüfen Sie die Vorschautabelle auf korrekte Spaltenerkennung.
4. Führen Sie das Spalten-Mapping durch.
5. Korrigieren Sie rot markierte Pflichtfelder.
6. Klicken Sie auf **„Importieren"** und prüfen Sie das Ergebnis.

## Aufbau der CSV-Datei

### Pflichtfelder

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `schuljahr` | Schuljahr als vierstellige Jahreszahl | `2025` |
| `abschnitt` | Halbjahr (1 oder 2) | `2` |
| `kuerzel` | Eindeutiges Klassenkürzel | `5a` |
| `jahrgang` | Zugehöriges Jahrgangs-Kürzel (muss in SVWS existieren) | `05` |

### Wichtige optionale Felder

Leere Zellen werden nicht gesendet; dann gelten die Vorgaben des SVWS-Servers.

| Spaltenname | Beschreibung | Beispiel |
|-------------|-------------|----------|
| `beschreibung` | Langbezeichnung der Klasse | `Klasse 5a` |
| `klassenlehrer` | Kürzel der Klassenlehrkraft | `BIES` |
| `parallelitaet` | Ein Buchstabe von A bis Z | `A` |
| `sortierung` | Anzeigereihenfolge, ganze Zahl ab 0 | `10` |
| `teilstandort` | Kürzel des Teilstandorts, genau ein Zeichen; muss in SVWS vorhanden sein. Leer = erster Teilstandort | `A` |
| `noteneingabeGesperrt` | Noteneingabe gesperrt? (`J`/`N`, `ja`/`nein` oder `true`/`false`) | `N` |
| `verwendungAnkreuzkompetenzen` | Werden Ankreuzkompetenzen verwendet? (`J`/`N`, `ja`/`nein` oder `true`/`false`) | `N` |
| `beginnSommersemester` | Beginn im Sommersemester? (`J`/`N`, `ja`/`nein` oder `true`/`false`) | `N` |

### Nicht übertragene Spalten

| Spaltenname | Grund |
|-------------|-------|
| `folgeklasse`, `vorgaengerklasse` | Der Server verlangt die IDs der Klassen im Nachbarabschnitt; SVWS-Import ermittelt sie noch nicht |
| `pruefungsordnung` | Beim Anlegen einer Klasse vom Server nicht vorgesehen |
| `orgform`, `klassenart`, `gliederung`, `fachklasse`, `statistikbez` | Müssten erst über Kataloge in IDs übersetzt werden |

Diese Angaben müssen Sie bei Bedarf im SVWS-Client ergänzen. In der Importtabelle sind nur angezeigte Spalten grau.

## Beispieldatei

Unter `examples/klassen.csv` finden Sie eine vollständige Klassenliste. Ein Auszug:

```csv
"schuljahr";"abschnitt";"kuerzel";"beschreibung";"jahrgang";"parallelitaet";"folgeklasse";"sortierung";"klassenlehrer"
"2025";"2";"5a";"5a";"05";"A";"6a";"10";"BIES"
"2025";"2";"10a";"10a";"10";"A";"EF";"60";"FRIT"
```

## Häufige Fehler und Lösungen

| Fehlermeldung | Ursache | Lösung |
|---------------|---------|--------|
| Jahrgang nicht gefunden | Jahrgangs-Kürzel in der CSV stimmt nicht mit SVWS überein | Jahrgänge zuerst importieren, Kürzel prüfen |
| Lehrkraft nicht gefunden | Lehrerkürzel unbekannt | Lehrerdaten zuerst importieren |
| Klasse bereits vorhanden | Klasse für diesen Abschnitt existiert bereits | Duplikat aus CSV entfernen oder Eintrag in SVWS löschen |
| Abschnitt nicht gefunden | Schuljahr/Halbjahr-Kombination existiert nicht | Schuljahresabschnitt zuerst anlegen |

## Qualitätscheck nach dem Import

- Alle Klassen in der gewünschten Anzahl vorhanden
- Klassenlehrkräfte korrekt zugeordnet
- Folgeklassen im SVWS-Client prüfen und ergänzen (werden nicht importiert)


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="import-assistent.html">« Import-Assistent nutzen</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="jahrgaenge-anlegen.html">Jahrgänge anlegen »</a>
</nav>
