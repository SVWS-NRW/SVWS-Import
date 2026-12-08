# <img src="../assets/svws-import-logo.svg" alt="SVWS-Import Logo" width="42" style="vertical-align: middle;" /> Statistik-Import

Der Statistik-Import ist für Schulen gedacht, deren Daten aus einem anderen Programm stammen. Das Programm
liefert alle Daten als CSV-Dateien in einem Ordner. SVWS-Import legt daraus eine komplette Schule als neues
Schema auf dem SVWS-Server an und übernimmt alle Dateien in einem Schritt.

## Aufruf

Der Statistik-Import beginnt in der Anmeldung, weil es das Schema der Schule noch nicht gibt:

1. **Server-URL** des SVWS-Servers eintragen.
2. Unter **Verbinden** auf **Neue Statistik-Datenbank aufbauen** klicken.

Es öffnet sich die Ansicht **Statistik-Datenbank aufbauen**. Schema, Benutzername und Passwort der Anmeldung
werden dafür nicht gebraucht. Mit dem Pfeil oben links geht es zurück zur Anmeldung.

---

## 1. Schule und Schema anlegen

| Feld | Bedeutung |
|------|-----------|
| Schulnummer | Sechsstellige Schulnummer; die Schule muss im Katalog der Schulen des SVWS-Servers stehen |
| Name des neuen Schemas | Wird aus der Schulnummer vorgeschlagen (`schule_173186`); nur Kleinbuchstaben, Ziffern und `_` |
| Datenbankbenutzer des Schemas | Benutzer, mit dem der SVWS-Server auf das neue Schema zugreift; Vorschlag: wie das Schema |
| Kennwort des Datenbankbenutzers | Mindestens 8 Zeichen |
| Kennwort für den SVWS-Benutzer „Admin“ | Empfohlen. Ohne Angabe hat „Admin“ im neuen Schema kein Kennwort |

Mit **Schema anlegen** fragt SVWS-Import nach dem **root-Zugang der MariaDB** (Benutzer, in der Regel `root`,
und Kennwort). Diese Angaben werden nur für diesen einen Vorgang verwendet und nicht gespeichert.

Danach laufen diese Schritte ab; ihr Stand erscheint unter dem Formular:

1. Zugang prüfen und Schema-Namen auf Belegung prüfen: Ein vorhandenes Schema wird nie verändert.
2. Schema in der Datenbank anlegen: Das kann einige Minuten dauern. Das Protokoll des Servers lässt sich aufklappen.
3. Schule mit der Schulnummer initialisieren: Name, Anschrift und Schulform kommen aus dem Katalog der Schulen.
4. Kennwort für „Admin“ setzen, wenn eines angegeben wurde.
5. Als „Admin“ am neuen Schema anmelden.
6. Den vorherigen Schuljahresabschnitt anlegen (bei 1. Halbjahr 2026/27 also 2. Halbjahr 2025/26). Die Statistik liegt im 1. Halbjahr; Schüler mit Status 8 (Abschluss) oder 9 (Abgang), die im 2. Halbjahr vor den Sommerferien die Schule verlassen haben, bekommen dort ihren Lernabschnitt mit Abschluss.

Danach sind die Eingaben gesperrt und die Kennwörter aus dem Formular gelöscht. Ein zweites Schema legen Sie
über die Anmeldung neu an.

## 2. Ordner mit den CSV-Dateien wählen und importieren

Dieser Abschnitt ist erst nach dem Anlegen des Schemas freigegeben.

Mit **Ordner wählen** lesen Sie den Ordner des Fremdprogramms ein. SVWS-Import zeigt, welche der erwarteten
Dateien gefunden wurden und wie viele Datenzeilen sie haben. Dateien in Unterordnern werden mit ihrem Pfad
erkannt, z. B. `kataloge/fachklassen.csv`. Dateien, die keinem Bereich zugeordnet werden können, stehen unter
der Tabelle und werden nicht übernommen.

Pflichtdateien sind mit `*` markiert: Schulstammdaten, Jahrgänge, Fächer, Lehrkräfte, Abschnittsdaten der
Lehrkräfte, Klassen, Schülerstammdaten und Lernabschnitte. Fehlt eine davon, lässt sich der Import nicht starten.

**Alle Dateien importieren** übernimmt die Dateien in der Reihenfolge der Tabelle. Jede Datei wird so geprüft
und gesendet wie im zugehörigen Import-Bereich. Der Schuljahresabschnitt kommt aus der Klassendatei
(Spalten Jahr und Abschnitt); ohne Klassendatei gilt der aktuelle Abschnitt der Schule.

Kursunterricht entsteht in zwei Dateien: `unterricht-kurse.csv` legt die Kurse an, `unterricht-schueler.csv`
weist danach die Schüler zu. Jede Zeile der zweiten Datei gibt einem Schüler das Fach mit Kurs, Lehrkraft,
Kursart und Wochenstunden. Hat der Schüler das Fach schon, z. B. aus dem Klassenunterricht, bleibt es unverändert.
Ein Fach gehört deshalb entweder in den Klassenunterricht oder in einen Kurs.

Die Stammschule einer Lehrkraft (Abschnittsdaten, Spalte `stammschulnummer`) nimmt der Server nur an, wenn die
Schule im Schulenkatalog des Schemas steht. In einem neuen Schema fehlt dort auch die eigene Schule. Fehlende
Stammschulen übernimmt SVWS-Import deshalb vor dem Import der Abschnittsdaten aus der Landesschulliste.

### Ergebnis

Je Datei zeigt die Tabelle:

| Spalte | Bedeutung |
|--------|-----------|
| Neu | Angelegte Einträge |
| Geändert | Geänderte Einträge, z. B. Schulstammdaten oder Lernabschnitte |
| Vorhanden | Einträge, die es in der Datenbank schon gab; sie werden nicht noch einmal angelegt |
| Fehler | Zeilen, die nicht übernommen wurden |

Unter einer Datei mit Fehlern stehen die häufigsten Ursachen mit ihrer Anzahl. Hängt ein Bereich von einem
anderen ab, setzen sich Fehler fort: Fehlen z. B. die Jahrgänge, werden keine Schüler angelegt, und alle
Schülerdateien danach melden „Schüler nicht gefunden“. Beheben Sie deshalb den ersten Fehler zuerst.

### Fehler beheben und erneut importieren

Korrigieren Sie die Dateien und lesen Sie den Ordner erneut ein. **Import erneut starten** übernimmt dann alle
Dateien noch einmal. Was schon angelegt ist, zählt als „Vorhanden“ und entsteht nicht doppelt. Erkannt wird
das je Bereich an diesen Angaben:

| Bereich | Gilt als vorhanden bei gleichem … |
|---------|-----------------------------------|
| Jahrgänge, Fächer, Lehrkräfte | Kürzel |
| Klassen | Kürzel im selben Schuljahresabschnitt |
| Betriebe | Namen |
| Ansprechpartner | Betrieb, Namen und Rufnamen |
| Orte, Kataloge, Teilstandorte, Teilleistungsarten | Schlüssel wie im jeweiligen Import-Bereich |
| Kurse | Kürzel, Fach, Kursart und Jahrgängen im selben Schuljahresabschnitt |
| Schüler, Erzieher, Telefonnummern, Schüler-Betriebe, Klassen- und Schülerunterricht | wie im jeweiligen Import-Bereich mit „Überspringen“ |

Ein vorhandener Eintrag aus diesen Bereichen wird nicht geändert. Wer z. B. die Bezeichnung einer Klasse
ändern will, tut das im SVWS-Client.

Diese Angaben werden bei jedem Import neu gesendet und überschreiben die vorhandenen Werte: Schulstammdaten,
Merkmale, Lernabschnitte, Schulbesuch sowie Personaldaten, Abschnittsdaten, Lehrämter, Unterrichtsfächer,
Anrechnungen und Funktionen der Lehrkräfte.

Einzelne Zeilen lassen sich auch in den Import-Bereichen nacharbeiten: **Weiter in SVWS-Import** öffnet die
Startseite, angemeldet als „Admin“ am neuen Schema.

## Beispiele: Berufskolleg, Freie Waldorfschule, Klinikschule und Grundschule

Im Programmverzeichnis liegt unter `examples/statistikdb-bk` ein vollständiger Satz Musterdateien für ein
Berufskolleg (Schulnummer 173186, Berufskolleg am Haspel in Wuppertal). Die Personen- und Betriebsdaten
darin sind erfunden. Aufbau und Reihenfolge der Dateien beschreibt die Datei `README.md` in diesem Ordner.

Unter `examples/statistikdb-waldorf` liegt ein zweiter Satz für eine Freie Waldorfschule (Schulnummer 164112,
erfundene „Freie Waldorfschule Wuppertal“) mit 200 Schülern in den Jahrgängen 1 bis 13.

Unter `examples/statistikdb-klinik` liegt ein dritter Satz für eine Klinikschule (Schulnummer 185036,
erfundene „Klinikschule Wuppertal“) mit 50 Schülern in jahrgangsübergreifenden Lerngruppen.

Unter `examples/statistikdb-grundschule` liegt ein vierter Satz für eine Grundschule (Schulnummer 105983,
erfundene „Grundschule Wuppertal“) mit 220 Schülern in zehn Klassen.

Unter `examples/statistikdb-ge` liegt ein fünfter Satz für eine Gesamtschule (Schulnummer 189066,
erfundene „Gesamtschule Wuppertal“) mit 1350 Schülern in den Jahrgängen 05 bis Q2 und den Abgängern der Klasse 10
und der Q2. Die Abiturdaten (`schueler-abitur-faecher.csv`) importieren Sie danach unter **Abiturdaten**.

Nennt `schueler-lernabschnitte.csv` Abschnitte, die vor dem ersten vorhandenen liegen (etwa die Schuleingangsphase
der heutigen 4. Klassen), legt der Import die fehlenden Schuljahresabschnitte an.
