# ADR 0017: Statistik-Import mit einmaligem root-Zugang zur Datenbank

## Status

Accepted

## Kontext

Schulen, deren Daten aus einem Fremdprogramm stammen, liefern für die amtliche Schulstatistik alle Daten
als CSV-Dateien in einem Ordner. Daraus soll in einem Schritt eine komplette Schule entstehen: ein neues
Schema, initialisiert mit der Schulnummer und befüllt mit den Dateien.

Bevor das Schema existiert, gibt es nichts, woran man sich anmelden könnte. Der Vorgang kann deshalb nicht
hinter der SVWS-Anmeldung liegen, sondern braucht nur die Adresse des Servers.

Ein Schema legt der SVWS-Server nur über die privilegierte Schnittstelle an
(`POST /api/schema/root/create/{schema}`). Sie verlangt als Basic Auth einen Datenbankbenutzer mit
root-Rechten auf der MariaDB. Das ist ein anderer und deutlich mächtigerer Zugang als die
SVWS-Anmeldung, mit der SVWS-Import sonst arbeitet (ADR 0011).

In einem neuen Schema legt der Server den SVWS-Benutzer „Admin“ ohne Kennwort an. Mit ihm wird die Schule
über `POST /db/{schema}/schule/init/{schulnummer}` aus dem Katalog der Schulen initialisiert.

## Entscheidung

### Einstieg und Ablauf

* Der Vorgang beginnt in der Anmeldung: Die Schaltfläche **Neue Statistik-Datenbank aufbauen** unter
  „Verbinden“ übernimmt nur die Server-URL und öffnet die eigene View `/statistik-import`
  (`views/StatistikImportView.vue`). Die Route braucht keine Anmeldung und zeigt keine Navigation
  (`meta.ohneNavigation`).
* Schritt 1 legt das Schema an, initialisiert die Schule und meldet sich danach als „Admin“ am neuen Schema
  an – über die normale Anmeldung (`auth.connect`, ADR 0011).
* Danach legt Schritt 1 den Schuljahresabschnitt vor dem aktuellen an (`POST /schule/schuljahresabschnitte/vor-erstem`),
  falls er fehlt. Die Statistik liegt im 1. Halbjahr; Abschlüsse von Schülern mit Status 8 und 9, die im
  2. Halbjahr vor den Sommerferien gegangen sind, gehören in den vorherigen Abschnitt. Die Dateien
  `schueler-lernabschnitte.csv` und `schueler-schulbesuch.csv` können sie dort über `schuljahr`/`abschnitt` ablegen. Beim Anlegen eines Schülers mit Status 8 oder 9 übergibt der Import den vorherigen Abschnitt; der Server legt den Lernabschnitt im Abschnitt des Requests an, die Schule muss dafür nicht umgestellt werden. `klassen.csv` darf Klassen mehrerer Abschnitte enthalten; jede Zeile wird im Abschnitt ihrer Spalten `schuljahr`/`abschnitt` angelegt, der jüngste gilt als Abschnitt der übrigen Dateien.
* Schritt 2 liest den Ordner ein und importiert alle Dateien mit dieser Anmeldung. Jede Datei läuft über den
  Store ihres Import-Bereichs (`composables/gesamtimportSchritte.ts`); es gibt keine zweite Importlogik.
  Logik, die bisher nur in einer View lag, wird dafür in einen Service verschoben
  (`services/klassenunterrichtService.ts`).
* Der Import lässt sich wiederholen. Jeder Schritt erkennt Einträge, die es in der Datenbank schon gibt, und
  legt sie nicht noch einmal an.

### root-Zugang

* Der root-Zugang wird erst beim Start des Vorgangs in einem Dialog abgefragt
  (`components/statistik/RootZugangDialog.vue`).
* Benutzer und Kennwort werden nur als Parameter an die Aufrufe in `services/schemaService.ts`
  übergeben. Für jeden Aufruf entsteht ein eigener Axios-Client (`createEinmalClient` in
  `services/apiClient.ts`), der nirgends abgelegt wird.
* Weder Pinia-Store noch LocalStorage noch der API-Client der Sitzung enthalten den root-Zugang. Das
  Kennwortfeld des Dialogs wird beim Schließen und nach der Übergabe geleert.
* Gleiches gilt für das Kennwort des Datenbankbenutzers des neuen Schemas und das neue Kennwort für
  „Admin“: Sie bleiben in der View und werden nach dem Anlegen geleert. Das Admin-Kennwort wird vorher
  nur noch für die Anmeldung am neuen Schema gebraucht; danach hält es wie jede Anmeldung der API-Client
  der Sitzung (ADR 0011).
* Ein vorhandenes Schema wird nie verändert: Vor dem Anlegen prüft
  `GET /api/schema/root/exists/{schema}` den Namen und zugleich den root-Zugang.
* Wird ein Kennwort für „Admin“ angegeben, setzt SVWS-Import es direkt nach der Initialisierung
  (`POST /db/{schema}/benutzer/{id}/password`).

## Begründung

* Der root-Zugang erlaubt Zugriff auf alle Schemata des Servers; er darf die Dauer eines Vorgangs nicht
  überleben.
* Ein eigener Client je Vorgang verhindert, dass der root-Zugang versehentlich für andere Aufrufe der
  Sitzung verwendet wird.
* Die Prüfung auf ein vorhandenes Schema schützt vor dem Überschreiben echter Schuldaten.
* Der Einstieg in der Anmeldung entspricht der Lage: Vor dem Anlegen gibt es kein Schema, nach dem Anlegen
  ist man daran angemeldet und kann ohne zweite Anmeldung importieren und nacharbeiten.
* Die Stores der Import-Bereiche zu nutzen hält Prüfungen und Fehlermeldungen gleich, egal ob eine Datei
  einzeln oder im Statistik-Import übernommen wird. Fehlerhafte Zeilen stehen danach im Bereich bereit.
* Ein wiederholbarer Import erlaubt, Dateien zu korrigieren und neu einzulesen, ohne das Schema neu anzulegen.

## Alternativen

* root-Zugang bei der Anmeldung abfragen und in der Sitzung halten → unnötig lange gültig
* Schema vorab im SVWS-Admin-Client anlegen lassen → kein Import „in einem Schritt“
* Backend-Dienst mit hinterlegtem root-Zugang → widerspricht ADR 0002 und ADR 0004
* Statistik-Import als Bereich in der Navigation → setzt eine Anmeldung an einem Schema voraus, das es noch
  nicht gibt
* Ordner vor dem Anlegen wählen und Anlegen und Import in einem Klick → ein Fehler beim Import lässt sich
  nicht ohne neues Schema wiederholen

## Konsequenzen

* Der Benutzer muss das root-Kennwort für jeden Anlagevorgang erneut eingeben.
* Die privilegierte Schnittstelle muss im Browser erreichbar sein (CORS wie bei ADR 0004).
* Das Anlegen dauert je nach Server einige Minuten; der Aufruf hat deshalb einen eigenen, längeren Timeout.
* Neue Import-Bereiche für Dateien des Statistik-Imports brauchen einen Eintrag in `STATISTIK_DATEIEN`
  (`models/StatistikImport.ts`) und einen Schritt in `GESAMTIMPORT_SCHRITTE`, der vorhandene Einträge erkennt.
* Wird ein vorhandener Eintrag als „vorhanden“ erkannt, ändert ihn ein erneuter Import nicht (Ausnahme:
  Bereiche, die ohnehin nur ändern, z. B. Schulstammdaten und Lernabschnitte).
