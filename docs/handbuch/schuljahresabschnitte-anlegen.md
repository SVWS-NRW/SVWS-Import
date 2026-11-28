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

## Schritte

1. Öffnen Sie die Kachel **Schuljahresabschnitte**.
2. Wählen Sie die **Position**.
3. Geben Sie die **Anzahl Abschnitte** ein. Unter dem Feld sehen Sie, welche Abschnitte voraussichtlich entstehen.
4. Klicken Sie auf **Anlegen** und bestätigen Sie die Rückfrage.
5. Prüfen Sie die Erfolgsmeldung und die Liste.

Bei mehreren Abschnitten werden diese nacheinander angelegt. Tritt ein Fehler auf, bricht der Vorgang ab. Bereits angelegte Abschnitte bleiben erhalten und werden in der Erfolgsmeldung genannt.


<nav style="display:flex;justify-content:space-between;margin-top:2rem;padding-top:1rem;border-top:1px solid var(--vp-c-divider)">
  <a href="schuljahresabschnitte-laden.html">« Schuljahresabschnitte laden</a>
  <a href="../index.html">Inhaltsverzeichnis</a>
  <a href="floskeln-anzeigen.html">Floskeln anzeigen »</a>
</nav>
