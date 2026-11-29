# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Neue Schuljahresabschnitte anlegen


## Ziel

Fehlende Schuljahresabschnitte in SVWS anlegen, zum Beispiel das kommende Halbjahr oder vergangene Schuljahre für den Import älterer Lernabschnittsdaten.

## Voraussetzungen

- SVWS-Server ab Version 1.6. Bei älteren Servern ist das Formular deaktiviert; vorhandene Abschnitte werden weiterhin angezeigt.
- Der angemeldete Benutzer darf Schuljahresabschnitte anlegen.

> **Achtung:** Angelegte Schuljahresabschnitte können nicht wieder gelöscht werden.

## So legt der Server Abschnitte an

Schuljahr und Abschnitt lassen sich nicht frei wählen. Der Server ergänzt immer lückenlos an einem der beiden Enden:

| Position | Wirkung | Grenze |
|---|---|---|
| **Nach dem letzten Abschnitt** | Hängt Abschnitte in Richtung Zukunft an | höchstens 3 Abschnitte hinter dem aktuellen |
| **Vor dem ersten Abschnitt** | Ergänzt Abschnitte in Richtung Vergangenheit | höchstens 40 je Durchgang |

## Klassen und Abteilungen übernehmen

Klassen und Abteilungen gehören in SVWS zu genau einem Abschnitt. Ein neuer Abschnitt ist deshalb zunächst leer. Enthält der letzte Abschnitt Klassen oder Abteilungen, können Sie diese beim Anlegen **nach dem letzten Abschnitt** übernehmen. Beide Optionen sind vorausgewählt.

| Was | Übernahme |
|---|---|
| Klassen | Gleiche Klassenliste mit Jahrgang, Parallelität, Sortierung, Teilstandort, Gliederung, Klassenart, Organisationsform, Fachklasse und weiteren Einstellungen. Die Noteneingabe ist nicht gesperrt. Die Prüfungsordnung wird nicht übernommen. |
| Klassenleitung, 1. → 2. Halbjahr | bleibt bei der Klasse |
| Klassenleitung, neues Schuljahr | wandert laut **Folgeklasse** mit: Ist bei `05a` die Folgeklasse `06a` gepflegt, erhält die neue `06a` die Leitung der `05a`. Ohne eindeutige Vorgängerklasse (zum Beispiel neue `05a`) bleibt die Leitung leer. |
| Abteilungen | mit Leitung, Raum, Kontaktdaten und den Zuordnungen zu den übernommenen Klassen. Ohne Klassenübernahme werden sie ohne Zuordnungen angelegt. |

Am Weiterbildungskolleg gilt jeder neue Abschnitt als Klassenwechsel.

**Schüler werden nicht zugeordnet.**

> **Hinweis zu Folgeklassen:** Eine Folgeklasse lässt sich erst speichern, wenn die Klasse im folgenden Abschnitt existiert. In einem neu angelegten 2. Halbjahr fehlen die Folgeklassen deshalb. Beim anschließenden Schuljahreswechsel geht dann keine Klassenleitung mit.

Bei mehreren Abschnitten übernimmt jeder aus seinem direkten Vorgänger. Schlägt eine Übernahme fehl, werden keine weiteren Abschnitte angelegt.

**Vergangene Abschnitte** erhalten keine Übernahme. Bauen Sie die Vergangenheit über Importe auf, zum Beispiel den [Klassenimport](klassen-anlegen.md).

## Schritte

1. Öffnen Sie die Kachel **Schuljahresabschnitte**.
2. Wählen Sie die **Position**.
3. Geben Sie die **Anzahl Abschnitte** ein. Unter dem Feld sehen Sie, welche Abschnitte voraussichtlich entstehen.
4. Wählen Sie bei Bedarf aus, ob Klassen und Abteilungen übernommen werden.
5. Klicken Sie auf **Anlegen** und bestätigen Sie die Rückfrage.
6. Prüfen Sie die Erfolgsmeldung, mögliche Hinweise und die Liste.

Bei mehreren Abschnitten werden diese nacheinander angelegt. Tritt ein Fehler auf, bricht der Vorgang ab. Bereits angelegte Abschnitte bleiben erhalten und werden in der Erfolgsmeldung genannt.


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="schuljahresabschnitte-laden.html">« Schuljahresabschnitte laden</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="floskeln-anzeigen.html">Floskeln anzeigen »</a>
</nav>
