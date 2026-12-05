# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Schule: Adressdaten, Teilstandorte und Merkmale

## Ziel

Die Stammdaten der eigenen Schule in SVWS setzen. Öffnen Sie dazu im Import-Bereich die Kachel **Schule**. Sie hat drei Reiter:

| Reiter | Inhalt |
|--------|--------|
| **Adressdaten** | Bezeichnung der Schule, Anschrift, Telefon, Fax, E-Mail und Homepage |
| **Teilstandorte** | Standorte der Schule mit Adressmerkmal und Anschrift |
| **Merkmale** | Merkmale für die amtliche Schulstatistik, z. B. Ganztag, bilingualer Unterricht, Talentschule |

Schulnummer und Schulform lassen sich nicht ändern.

## Bedienung

Die Reiter „Adressdaten“ und „Merkmale“ zeigen je Feld den **Wert in SVWS** und daneben den **neuen Wert**. Neue Werte kommen aus einer Datei, aus der Landesschulliste oder aus Ihrer Eingabe.

| Status | Bedeutung |
|--------|-----------|
| **wird geändert** | Der neue Wert weicht vom Wert in SVWS ab und wird beim Übernehmen gespeichert |
| **unverändert** | Der neue Wert stimmt mit dem Wert in SVWS überein |
| **Fehler** | Der Wert ist zu lang, steht nicht im Katalog oder ist an der Schulform nicht zulässig |

- **„Datei laden“** liest eine CSV-Datei (Formate siehe unten). Leere Werte in der Datei ändern nichts.
- Werte lassen sich direkt in der Tabelle ändern. Ein geleertes Textfeld wird beim Übernehmen in SVWS geleert, außer bei Bezeichnung 1. Mit ↶ verwerfen Sie den neuen Wert eines Feldes.
- **„Übernehmen“** speichert alle Änderungen des Reiters ohne Fehler auf einmal. Danach werden die Stammdaten neu geladen.
- **„Verwerfen“** löscht alle neuen Werte des Reiters.

Eine Datei darf Adressdaten und Merkmale zusammen enthalten. Die Werte erscheinen dann in beiden Reitern; übernehmen Sie jeden Reiter einzeln.

## Dateiformate

**Eine Zeile:** Kopfzeile mit den Feldnamen und genau eine Datenzeile, z. B. `examples/schule-stammdaten.csv`:

```csv
"bezeichnung1";"bezeichnung2";"strassenname";"hausnummer";"plz";"ort";"telefon";"email"
"Städt. Gesamtschule";"Schule der Sekundarstufe I und II";"Lindenallee";"12";"53840";"Troisdorf";"02241 123470";"gesamtschule@musterstadt.example"
```

**Feld und Wert:** zwei Spalten `feld` und `wert`, eine Zeile je Feld, z. B. `examples/schule-merkmale.csv`:

```csv
"feld";"wert"
"gebundenerGanztag";"1"
"konfessionelleKooperation";"J"
```

Unbekannte Spalten bzw. Felder werden gemeldet und übergangen.

## Reiter „Adressdaten“

| Feld | Beschreibung |
|------|--------------|
| `bezeichnung1`, `bezeichnung2`, `bezeichnung3` | Je höchstens 50 Zeichen; Bezeichnung 1 darf nicht leer sein |
| `strassenname`, `hausnummer`, `hausnummerZusatz` | Höchstens 55, 10 bzw. 30 Zeichen |
| `plz`, `ort` | Höchstens 10 bzw. 50 Zeichen |
| `telefon`, `fax` | Je höchstens 20 Zeichen |
| `email`, `webAdresse` | Je höchstens 100 Zeichen |

Statt `strassenname` wird auch `strasse` erkannt, statt `webAdresse` auch `homepage`.

**„Aus Landesschulliste“** übernimmt Bezeichnungen, Anschrift, Telefon, Fax und E-Mail der eigenen Schulnummer aus der Schuldatei des Landes. Die Anschrift wird dabei in Straße und Hausnummer geteilt, Vorwahl und Rufnummer werden zusammengesetzt. Leere Angaben der Landesschulliste ändern nichts. Die Homepage steht nicht in der Landesschulliste.

## Reiter „Teilstandorte“

Teilstandorte legen Sie wie die [weiteren Kataloge](weitere-kataloge.md) an: Oben stehen die Teilstandorte in SVWS, darunter die zu importierenden. **„Datei laden“** liest eine CSV-Datei, z. B. `examples/schule-teilstandorte.csv`:

```csv
"adrMerkmal";"kuerzel";"strassenname";"hausNr";"hausNrZusatz";"plz";"ort";"bemerkung"
"A";"Haupt";"Lindenallee";"12";"";"53840";"Troisdorf";"Hauptstandort"
"B";"Sport";"Am Sportpark";"3";"";"53840";"Troisdorf";"Sporthalle und Fachräume"
```

| Spalte | Beschreibung |
|--------|--------------|
| `adrMerkmal` | Pflicht. Adressmerkmal `A` bis `H`, je Teilstandort ein anderes. Über das Merkmal ordnen Klassen sich einem Teilstandort zu (Spalte `teilstandort` in [Klassen anlegen](klassen-anlegen.md)). Statt `adrMerkmal` wird auch `merkmal` oder `teilstandort` erkannt. |
| `kuerzel` | Höchstens 30 Zeichen |
| `strassenname`, `hausNr`, `hausNrZusatz` | Höchstens 55, 10 bzw. 30 Zeichen |
| `plz`, `ort` | Höchstens 10 bzw. 50 Zeichen |
| `bemerkung` | Höchstens 50 Zeichen |

**„Aus Schuldatei“** übernimmt die Standorte der eigenen Schulnummer aus der Schuldatei des Landes, gültig im Schuljahr des aktuellen Abschnitts. Der Hauptstandort kommt zuerst, die übrigen folgen nach Liegenschaft. Jeder Standort bekommt das erste freie Adressmerkmal, die Bemerkung „Hauptstandort“ bzw. „Liegenschaft …“ und eine in Straße und Hausnummer geteilte Anschrift. Standorte, deren Anschrift schon in SVWS oder in der Tabelle steht, werden übergangen. Prüfen Sie Merkmal und Kürzel vor dem Senden.

**„Alles senden“** legt die fehlerfreien Teilstandorte an. Teilstandorte, deren Merkmal schon in SVWS vergeben ist, werden als „Vorhanden“ markiert und nicht gesendet. Vorhandene Teilstandorte ändert SVWS-Import nicht.

## Reiter „Merkmale“

Angezeigt werden nur die Merkmale, die es an der Schulform der Schule gibt (wie im SVWS-Client). Merkmale einer Datei, die es an der Schulform nicht gibt, werden gemeldet und nicht übernommen.

| Feld | Schulformen | Werte |
|------|-------------|-------|
| `gebundenerGanztag` | alle außer BK, SB, WB | `0` ohne Ganztagsbetrieb, `1` genehmigte Ganztagsschule, `2` Ganztagsbetrieb ohne Genehmigung, `3` erweiterter Ganztagsbetrieb |
| `offenerGanztag` | G, V, S, PS, FW, HI, WF, KS | J/N |
| `formOffenerGanztag` | G, V, S, PS, FW, HI, WF, KS | `0` an der eigenen Schule, `1` an einer anderen Schule, `2` nicht angeboten |
| `bilingualerUnterricht` | G, R, PS, SK, GE, GY, BK, SR, SG | `0` nicht erteilt, `1` nur innerhalb, `2` nur außerhalb, `3` innerhalb und außerhalb eines Bildungsgangs |
| `hauptschulbildungsgang` | R | J/N, Hauptschulbildungsgang nach § 15 Abs. 5 SchulG |
| `konfessionelleKooperation` | alle | J/N |
| `talentschule` | H, R, SK, GE, GY, BK | `0` keine, `1` Talentschule, `2` auslaufend |
| `reformpaedagogik` | alle außer BK, SB, WB, FW, HI, WF | `*` ohne, `C` Freinet, `J` Korczak, `M` Montessori, `P` Petersen/Jena-Plan, `S` sonstige |
| `jva` | BK, SB | J/N, Unterricht in einer Justizvollzugsanstalt |

Katalogwerte können als Schlüssel (z. B. `1`) oder als Text (z. B. `Genehmigte Ganztagsschule`) angegeben werden. Die Werte werden gegen die Kataloge des SVWS-Servers für das Schuljahr des aktuellen Abschnitts geprüft. Einige Formen der Reformpädagogik sind nur an bestimmten Schulformen zulässig, z. B. Freinet nur an G, GY und PS.

Statt der kurzen Feldnamen werden auch die Namen aus SVWS erkannt, z. B. `idGebundenerGanztag` oder `hatKonfessionelleKooperation`.

## Siehe auch

- [Weitere Kataloge](weitere-kataloge.md)
- [Beispieldateien](beispieldateien.md#schule)

<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="../index.html">Inhaltsverzeichnis</a>
</nav>
