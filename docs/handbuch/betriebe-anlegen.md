# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Betriebe anlegen

## Ziel

Ausbildungsbetriebe und Praktikumsstellen in SVWS anlegen – über die Kachel **Betriebe** im Import-Bereich oder über den **Import-Assistenten**. Diese Seite beschreibt den Assistenten.

## Import mit dem Import-Assistenten

Er nimmt CSV, XLSX und den Schild-NRW-Export `Adressen.dat` an. Beispieldatei: `examples/betriebe.csv`.

| Spalte | Schild-Spalte | Hinweis |
|--------|---------------|---------|
| `name` | `Name1` | **Pflicht**, höchstens 50 Zeichen; jeder Name nur einmal |
| `nameZusatz` | `Name2` | höchstens 50 Zeichen |
| `branche` | `Branche` | höchstens 50 Zeichen |
| `bemerkungen` | `Bemerkungen` | höchstens 255 Zeichen |
| `strasse`, `hausnummer`, `hausnummerZusatz` | `Straße` | höchstens 55, 10 und 30 Zeichen |
| `plz`, `ort` | `PLZ`, `Ort` | nur zusammen; müssen im Ortskatalog stehen |
| `telefon1`, `telefon2`, `fax` | `Telefonnr. 1`, `Telefonnr. 2`, `Fax` | je höchstens 20 Zeichen |
| `email` | `E-Mail` | höchstens 100 Zeichen |
| `ausbildungsbetrieb`, `massnahmentraeger`, `belehrungNachISGErforderlich`, `erweitertesFuehrungszeugnis`, `praktikumsplaetze` | – | `J`/`N`, `ja`/`nein` oder `true`/`false`; leer = nein |

- **Hausnummer:** Fehlt die eigene Spalte und steht die Nummer in der Straße, wird sie abgetrennt. Das Ergebnis sehen und ändern Sie im Schritt „Prüfen“.
- **PLZ und Ort:** Steht die Kombination nicht im Ortskatalog, ist die Zeile fehlerhaft. Korrigieren Sie die Schreibweise oder leeren Sie **beide** Felder, um den Betrieb ohne Ort anzulegen. (Die Kachel „Betriebe“ legt solche Betriebe ohne Ort an; sie meldet fehlende Orte nach dem Laden der Datei.)
- **Fehlende Orte anlegen:** In beiden Wegen – Kachel und Assistent – werden PLZ und Ort nach dem Laden gegen den Ortskatalog geprüft. Über **„Fehlende Orte prüfen“** legen Sie fehlende Orte an oder ersetzen sie durch vorhandene, siehe [Orte und Ortsteile](orte-ortsteile.md#fehlende-orte-beim-import-von-personen-und-betrieben).
- **`Adressen.dat`:** Die Spalte `Adress-Art` wird nicht übertragen. Die Datei kann auch andere Adressen als Betriebe enthalten, z. B. eine Kammer. Löschen Sie solche Zeilen im Schritt „Prüfen“, wenn sie nicht als Betrieb angelegt werden sollen.
- **Doppelte Namen** prüft erst der Server beim Senden. Vorhandene Betriebe werden nicht überschrieben.
- Adresse und Ort werden nach dem Anlegen gesetzt. Schlägt nur das fehl, meldet die Zeile „Betrieb angelegt, Adresse/Ort fehlgeschlagen“. Sie wird **nicht erneut gesendet**; ergänzen Sie die Angaben im SVWS-Client.
- **Ansprechpartner** importieren Sie in der Kachel **Betriebe**.

<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="../index.html">Inhaltsverzeichnis</a>
</nav>
