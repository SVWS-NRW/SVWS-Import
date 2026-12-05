# Entwurf: REST-Endpunkt für Abiturdaten zur Statistik

Stand: 05.12.2026 · Status: Entwurf, mit dem SVWS-Team abzustimmen

## Anlass

Der neue Statistik-Reiter „Abitur“ (`StatistikAbitur.vue`, Daten aus
`SchuelerStatistikService.getSchuelerAbiturDaten`) liest die Tabellen `SchuelerAbitur` und
`SchuelerAbiturFaecher`. Schulen, die das Abitur **nicht** im SVWS-Client berechnen (BK, WBK, SB,
aber auch GY/GE mit Fremdprogramm), haben dort keine Daten und können die Abiturstatistik daher
nicht erstellen.

Bisher schreibt nur der Delphi-Import (Schild-NRW-Schnittstelle `SchuelerAbitur.dat` /
`SchuelerAbiFaecher.dat`) diese Tabellen, und zwar direkt in die Datenbank. Über die REST-API ist
das nicht möglich:

| Vorhandener Endpunkt | Warum er nicht reicht |
|---|---|
| `PATCH /gost/schueler/{id}/abiturdaten` | ändert nur vorhandene Datensätze; fehlen `SchuelerAbitur` oder die Fachzeilen, antwortet er mit 404 |
| `POST /gost/schueler/{id}/abiturdaten/uebertragen` | berechnet die Daten aus den GOSt-Leistungsdaten; nur GOSt und nur mit Leistungsdaten im SVWS |
| `GET /bk/gym/…` | nur lesend |

Der SVWS-Import (Browser-Anwendung, ausschließlich REST) braucht deshalb einen Endpunkt, der genau
die Angaben anlegt bzw. ersetzt, die die Statistik auswertet.

## Was die Statistik auswertet

| Statistik (`AbiturStatistikGesamt`) | Datenbank |
|---|---|
| `istZugelassen` | `SchuelerAbitur.BlockI_HatZulassung = '+'` |
| `istZurueckgetreten` | `SchuelerAbitur.BlockI_HatZulassung = 'R'` |
| `hatBestanden` | `SchuelerAbitur.Pruefung_hatBestanden` |
| `note` | `SchuelerAbitur.AbiturNote` |
| `abifach` | `SchuelerAbiturFaecher.AbiturFach` 1…n mit `Fach_ID` → `EigeneSchule_Faecher.StatistikKuerzel` |

Bedingungen in `getSchuelerAbiturDaten`, sonst erscheint der Schüler nicht:

- mindestens 4 Prüfungsfächer, lückenlos 1, 2, 3, 4 (, 5)
- jedes Prüfungsfach hat ein Statistikkürzel
- `SchuelerAbitur.Schuljahresabschnitts_ID` ist `null` oder der Abschnitt der letzten Versetzung

Die Statistik wird im Herbst geliefert (z. B. im Abschnitt 2026/1). Die Abiturienten haben das Abitur
vor den Sommerferien abgelegt und sind dann Abgänger; `getAndereSchueler` nimmt sie mit. Der Abschnitt
der letzten Versetzung ist das 2. Halbjahr des Vorjahres (am WB der vorige Abschnitt), also der letzte
Lernabschnitt der Abiturienten. Auch `DataGostAbiturdaten.persistAbiturdaten` legt die Abiturdaten auf
das Q2.2-Halbjahr.

## Vorschlag

### Datenklasse

`de.svws_nrw.core.data.schueler.SchuelerAbiturStatistikdaten` (`@TranspilerDTO`):

```java
public class SchuelerAbiturStatistikdaten {

	/** Die ID des Schülers. */
	public long idSchueler;

	/** Die ID des Schuljahresabschnitts des Abiturs: der Abschnitt des letzten Lernabschnitts des Schülers. */
	public long idSchuljahresabschnitt;

	/** Die Prüfungsfächer, sortiert nach der Nummer des Abiturfachs (4 oder 5 Einträge). */
	@ArraySchema(schema = @Schema(implementation = SchuelerAbiturStatistikFach.class))
	public @NotNull List<SchuelerAbiturStatistikFach> faecher = new ArrayList<>();

	/** Die Abiturnote, z. B. "2.3"; null, wenn (noch) keine Note vorliegt. */
	public String note;

	/** Gibt an, ob der Schüler zum Abitur zugelassen wurde. */
	public boolean istZugelassen;

	/** Gibt an, ob das Abitur bestanden wurde. */
	public boolean hatBestanden;

	/** Gibt an, ob der Schüler von der Abiturprüfung zurückgetreten ist. */
	public boolean istZurueckgetreten;
}

public class SchuelerAbiturStatistikFach {

	/** Die Nummer des Abiturfachs (1 bis 5); 1 und 2 sind die Leistungskurse. */
	public int abiturFach;

	/** Die ID des Fachs im Fächerkatalog der Schule. */
	public long idFach;
}
```

Die Fächer werden über die **ID des Schulfachs** übergeben, nicht über das Statistikkürzel:
`SchuelerAbiturFaecher` speichert `Fach_ID`, und mehrere Schulfächer können dasselbe Statistikkürzel
haben.

### Endpunkte

| Methode | Pfad (unter `/db/{schema}`) | Wirkung | Antwort |
|---|---|---|---|
| `GET` | `/schueler/{id}/abiturstatistik` | liefert die Daten des jüngsten Abschnitts | 200 `SchuelerAbiturStatistikdaten`, 404 ohne `SchuelerAbitur`-Satz |
| `PUT` | `/schueler/{id}/abiturstatistik` | legt an oder ersetzt | 204 |
| `DELETE` | `/schueler/{id}/abiturstatistik` | optional: setzt die Angaben zurück | 204 |

- Kompetenzen: `ABITUR_AENDERN_ALLGEMEIN`, `ABITUR_AENDERN_FUNKTIONSBEZOGEN` (lesen:
  `ABITUR_ANSEHEN_ALLGEMEIN`, `ABITUR_ANSEHEN_FUNKTIONSBEZOGEN`), wie bei `PATCH /gost/schueler/{id}/abiturdaten`
- Schulformen: wie `RouteStatistikAbitur` (GY, GE, SG, WB, BK, SB, FW, WF, HI), sonst 409
- zunächst `ServerMode.DEV`, wie der Statistik-Reiter
- `idSchueler` im Body muss zur ID im Pfad passen (sonst 400)

### Prüfungen beim `PUT` (400 bei Verstoß)

1. 4 oder 5 Fächer; `abiturFach` lückenlos 1…n, keine Nummer doppelt
2. jede `idFach` existiert im Fächerkatalog, kein Fach doppelt, jedes Fach hat ein Statistikkürzel
3. `note`: dieselbe Prüfung wie bei `DataGostAbiturdaten.mapAttribute("note")`
   (1,0 bis 4,0, eine Nachkommastelle, bei 4 nur „.0“)
4. `hatBestanden` setzt `istZugelassen` voraus
5. `hatBestanden` und `istZurueckgetreten` schließen sich aus
6. der Schüler hat in `idSchuljahresabschnitt` einen Lernabschnitt

### Schreiben (eine Transaktion)

`SchuelerAbitur` (Auswahl des Satzes wie in `DataGostAbiturdaten.persistAbiturdaten`):

- genutzt wird der Satz mit `Schuljahresabschnitts_ID = idSchuljahresabschnitt`, sonst der Satz mit
  `Schuljahresabschnitts_ID = null`; gibt es keinen, wird er mit `new DTOSchuelerAbitur(nextId, idSchueler)` angelegt
- gesetzt werden nur `Schuljahresabschnitts_ID`, `AbiturNote`, `Pruefung_hatBestanden` und
  `BlockI_HatZulassung`: `'R'` bei Rücktritt, sonst `'+'`/`'-'` nach `istZugelassen`
- alle übrigen Spalten bleiben unverändert

`SchuelerAbiturFaecher`:

- für jedes übergebene Fach wird die vorhandene Zeile mit dieser `Fach_ID` genutzt oder mit
  `new DTOSchuelerAbiturFach(nextId, idSchueler, idFach)` angelegt (dazu `FachKuerzel`
  und `FachSortierung` aus dem Fach); gesetzt wird `AbiturFach = GostAbiturFach.fromID(abiturFach)`
- bei allen anderen Zeilen des Schülers wird `AbiturFach` auf `null` gesetzt; die Zeilen selbst und
  die Noten bleiben erhalten

Damit können Daten, die im SVWS-Client berechnet wurden, nur die Prüfungsfächer und die vier
Statusangaben verlieren, nicht die Noten der Fachbelegungen. Soll das ausgeschlossen sein, kann der
Server stattdessen mit 409 antworten, wenn der Schüler zur GOSt gehört und Abiturdaten mit Noten
hat. Diese Entscheidung liegt beim SVWS-Team.

### `DELETE` (optional)

Setzt `AbiturFach` aller Fachzeilen auf `null` und `AbiturNote`, `Pruefung_hatBestanden`,
`BlockI_HatZulassung` auf `null`. Damit verschwindet der Schüler aus der Statistik.

## Nutzung im SVWS-Import

Die Kachel „Abiturdaten“ (Schulformen GY, GE, BK, SB, WB) liest eine CSV-Datei mit einer Zeile je
Schüler oder die beiden Delphi-Dateien `SchuelerAbitur.dat` und `SchuelerAbiFaecher.dat`, ordnet die
Schüler und Fächer zu, bestimmt den Abiturabschnitt aus dem letzten Lernabschnitt
(`GET /schueler/{id}/lernabschnitte`) und sendet je Schüler:

- `GET` zur Erkennung vorhandener Daten (Modus „überspringen“ oder „überschreiben“)
- `PUT` mit `SchuelerAbiturStatistikdaten`

Solange der Endpunkt fehlt, prüft die Kachel nur und sendet nicht
(`ABITURSTATISTIK_ENDPUNKT_VORHANDEN` in `src/services/svwsService.ts`).
