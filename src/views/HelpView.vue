<template>
  <div class="help-view">
    <div class="help-header">
      <Button
        icon="pi pi-arrow-left"
        label="Zurück"
        severity="secondary"
        text
        @click="router.back()"
      />
      <h2>Hilfe – Dateiformate &amp; Import</h2>
      <p class="subtitle">Übersicht aller unterstützten CSV/XLSX-Formate und Import-Typen</p>
    </div>

    <nav class="toc-nav">
      <button @click="scrollTo('wege')">Importwege</button>
      <button @click="scrollTo('hinweise')">Allgemeine Hinweise</button>
      <button @click="scrollTo('schueler')">Schüler Stammdaten</button>
      <button @click="scrollTo('schulbesuch')">Schulbesuch</button>
      <button @click="scrollTo('erzieher')">Erzieherdaten</button>
      <button @click="scrollTo('telefone')">Telefone</button>
      <button @click="scrollTo('lernabschnitte')">Lernabschnittsdaten</button>
      <button @click="scrollTo('kaoa')">KAoA</button>
      <button @click="scrollTo('sprachen')">Sprachen</button>
      <button @click="scrollTo('vermerke')">Vermerke</button>
      <button @click="scrollTo('schueler-betriebe')">Schüler Betriebe</button>
      <button @click="scrollTo('zustimmungen')">Einwilligungen &amp; Lernplattformen</button>
      <button @click="scrollTo('lehrer')">Lehrkräfte</button>
      <button @click="scrollTo('klassen')">Klassen</button>
      <button @click="scrollTo('faecher')">Fächer</button>
      <button @click="scrollTo('jahrgaenge')">Jahrgänge</button>
      <button @click="scrollTo('betriebe')">Betriebe</button>
      <button @click="scrollTo('teilleistungen')">Teilleistungsarten</button>
      <button @click="scrollTo('abitur')">Abiturdaten</button>
      <button @click="scrollTo('unterricht')">Unterricht</button>
      <button @click="scrollTo('floskeln')">Floskeln</button>
      <button @click="scrollTo('ankreuz')">Ankreuzkompetenzen</button>
      <button @click="scrollTo('orte')">Orte</button>
      <button @click="scrollTo('ortsteile')">Ortsteile</button>
    </nav>

    <!-- ── Importwege ─────────────────────────────────────────────────────── -->
    <div id="wege" class="format-section">
      <h3><i class="pi pi-directions section-icon" /> Zwei Importwege</h3>
      <p class="section-desc">Die Anwendung bietet zwei gleichwertige Wege. Beide werden aktiv weiterentwickelt.</p>
      <div class="path-grid">
        <div class="path-card">
          <div class="path-header">
            <i class="pi pi-sparkles path-icon" />
            <strong>Import-Assistent (Wizard)</strong>
          </div>
          <p>Geführter 5-Schritte-Ablauf mit automatischer Spaltenerkennung. Ideal für den Einstieg oder unbekannte Dateistrukturen. Spaltenbezeichnungen müssen nicht exakt stimmen — das System erkennt viele Alternativen automatisch.</p>
          <p class="path-supports"><i class="pi pi-check" /> Schüler Stammdaten · Lehrkräfte Stammdaten · Fächer · Jahrgänge · Klassen · Betriebe</p>
          <p class="path-route"><code>/#/wizard</code></p>
        </div>
        <div class="path-card">
          <div class="path-header">
            <i class="pi pi-list path-icon" />
            <strong>Direktimport</strong>
          </div>
          <p>Entitätsspezifische Ansichten für alle Import-Typen. Für erfahrene Nutzer mit bekannten Datenstrukturen. Bietet Zugriff auf spezialisierte Funktionen, die der Assistent noch nicht abdeckt.</p>
          <p class="path-supports"><i class="pi pi-check" /> Alle Import-Typen dieser Hilfe</p>
          <p class="path-route"><code>/#/import</code></p>
        </div>
      </div>
    </div>

    <!-- ── Allgemeine Hinweise ────────────────────────────────────────────── -->
    <div id="hinweise" class="format-section notes-section">
      <h3><i class="pi pi-info-circle section-icon" /> Allgemeine Hinweise</h3>
      <div class="notes-grid">
        <div class="note-card">
          <strong>Dateiformat</strong>
          <p>Unterstützt werden <code>.csv</code>, <code>.xlsx</code> und <code>.xls</code>. Die erste Zeile muss die Spaltenüberschriften enthalten.</p>
        </div>
        <div class="note-card">
          <strong>Trennzeichen (CSV)</strong>
          <p>Semikolon <code>;</code> oder Komma <code>,</code>. Semikolon wird empfohlen, da es besser mit deutschen Sonderzeichen harmoniert.</p>
        </div>
        <div class="note-card">
          <strong>Spaltennamen</strong>
          <p>Groß-/Kleinschreibung wird ignoriert. Viele Spalten werden unter alternativen Bezeichnungen erkannt. Leerzeichen am Rand werden automatisch entfernt.</p>
        </div>
        <div class="note-card">
          <strong>Zeichenkodierung</strong>
          <p>UTF-8 wird empfohlen. UTF-8 with BOM (wie von Excel erzeugt) wird ebenfalls akzeptiert.</p>
        </div>
        <div class="note-card">
          <strong>Datumsformat</strong>
          <p><code>TT.MM.JJJJ</code> (z.&nbsp;B. <code>15.03.2005</code>) und <code>JJJJ-MM-TT</code> (z.&nbsp;B. <code>2005-03-15</code>) werden gleichwertig akzeptiert.</p>
        </div>
        <div class="note-card">
          <strong>Geschlecht-Kodierung</strong>
          <p>
            Kurzform: <code>m</code>, <code>w</code>, <code>d</code>, <code>x</code><br>
            Langform: <code>männlich</code>, <code>weiblich</code>, <code>divers</code>, <code>ohne Angabe</code><br>
            Numerisch: <code>3</code>, <code>4</code>, <code>5</code>, <code>6</code>
          </p>
        </div>
        <div class="note-card">
          <strong>Boolesche Werte</strong>
          <p><code>true</code> / <code>false</code> oder <code>ja</code> / <code>nein</code> werden gleichwertig akzeptiert.</p>
        </div>
        <div class="note-card">
          <strong>Maximale Dateigröße</strong>
          <p>Die Datei darf maximal <strong>10 MB</strong> groß sein. Bei größeren Datenmengen bitte aufteilen.</p>
        </div>
      </div>
    </div>

    <!-- ── Schüler Stammdaten ─────────────────────────────────────────────── -->
    <div id="schueler" class="format-section">
      <h3>
        <i class="pi pi-users section-icon" /> Schüler Stammdaten
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Pflichtfelder sind mit <span class="required-badge">Pflicht</span> gekennzeichnet.
        Beispieldatei: <code>schueler-stammdaten.csv</code>.
        Im Direktimport kann gewählt werden, ob bereits vorhandene Schüler übersprungen, überschrieben oder neu angelegt werden.
        Abgeglichen wird über die optionale Spalte <code>Schüler-ID</code>, sonst über Nachname, Vorname und Geburtsdatum.
      </p>
      <table class="field-table">
        <thead>
          <tr>
            <th>Spaltenname</th>
            <th>Kategorie</th>
            <th>Typ</th>
            <th>Hinweis / Erlaubte Werte</th>
          </tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Personaldaten</td></tr>
          <tr>
            <td><code>Nachname</code> <span class="required-badge">Pflicht</span></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Name</code>, <code>Familienname</code></td>
          </tr>
          <tr>
            <td><code>Vorname</code> <span class="required-badge">Pflicht</span></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Rufname</code>, <code>Firstname</code></td>
          </tr>
          <tr>
            <td><code>AlleVornamen</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Alle Vornamen</code>, <code>Vornamen</code></td>
          </tr>
          <tr>
            <td><code>Geburtsname</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Mädchenname</code>, <code>Geburtsname / Mädchenname</code></td>
          </tr>
          <tr>
            <td><code>Geburtsort</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td></td>
          </tr>
          <tr>
            <td><code>Geschlecht</code></td>
            <td>Personaldaten</td><td>Auswahl</td>
            <td><code>m</code> / <code>männlich</code> · <code>w</code> / <code>weiblich</code> · <code>d</code> / <code>divers</code> · <code>x</code> / <code>ohne Angabe</code></td>
          </tr>
          <tr>
            <td><code>Geburtsdatum</code></td>
            <td>Personaldaten</td><td>Datum</td>
            <td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td>
          </tr>
          <tr>
            <td><code>Staatsangehörigkeit</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Numerischer Schlüssel (z.&nbsp;B. <code>000</code>) oder ISO-3 (z.&nbsp;B. <code>DEU</code>). Alias: <code>1. Staatsang.</code></td>
          </tr>
          <tr>
            <td><code>Konfession</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Religionsbezeichnung im Klartext (z.&nbsp;B. <code>römisch-katholisch</code>, <code>islamisch</code>). Alias: <code>Religionszugehörigkeit</code></td>
          </tr>
          <tr>
            <td><code>KonfessionKuerzel</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Amtliches Kürzel (z.&nbsp;B. <code>KR</code>, <code>ER</code>, <code>IS</code>). Wird gegenüber dem Klartextfeld bevorzugt. Alias: <code>konfessionskuerzel</code>, <code>Statistikkrz Konfession</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Herkunft / Migration</td></tr>
          <tr>
            <td><code>Geburtsland</code></td>
            <td>Herkunft / Migration</td><td>Text</td>
            <td>Numerischer Schlüssel oder ISO-3 (z.&nbsp;B. <code>TUR</code>, <code>POL</code>)</td>
          </tr>
          <tr>
            <td><code>Geburtsland Vater</code></td>
            <td>Herkunft / Migration</td><td>Text</td>
            <td>Numerischer Schlüssel oder ISO-3. Alias: <code>GeburtslandVater</code></td>
          </tr>
          <tr>
            <td><code>Geburtsland Mutter</code></td>
            <td>Herkunft / Migration</td><td>Text</td>
            <td>Numerischer Schlüssel oder ISO-3. Alias: <code>GeburtslandMutter</code></td>
          </tr>
          <tr>
            <td><code>Verkehrssprache Familie</code></td>
            <td>Herkunft / Migration</td><td>Text</td>
            <td>z.&nbsp;B. <code>Türkisch</code>, <code>Arabisch</code>. Alias: <code>Familiensprache</code>, <code>Muttersprache</code></td>
          </tr>
          <tr>
            <td><code>Zuzugsjahr</code></td>
            <td>Herkunft / Migration</td><td>Text/Zahl</td>
            <td>Vierstellige Jahreszahl, z.&nbsp;B. <code>2015</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Adresse</td></tr>
          <tr>
            <td><code>Straße</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Strasse</code>, <code>Strassenname</code>, <code>Adresse</code></td>
          </tr>
          <tr>
            <td><code>Hausnummer</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Hnr</code>, <code>Nr</code></td>
          </tr>
          <tr>
            <td><code>PLZ</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Postleitzahl</code></td>
          </tr>
          <tr>
            <td><code>Ort</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Wohnort</code>, <code>Stadt</code></td>
          </tr>
          <tr>
            <td><code>Ortsteil</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Muss zum Wohnort im Ortsteilkatalog stehen, sonst wird die Zeile nicht importiert. Alias: <code>Stadtteil</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Kontakt</td></tr>
          <tr>
            <td><code>Telefon</code></td>
            <td>Kontakt</td><td>Text</td>
            <td>Alias: <code>Festnetz</code>, <code>Tel</code></td>
          </tr>
          <tr>
            <td><code>Mobil</code></td>
            <td>Kontakt</td><td>Text</td>
            <td>Alias: <code>Mobiltelefon</code>, <code>Handy</code></td>
          </tr>
          <tr>
            <td><code>E-Mail</code></td>
            <td>Kontakt</td><td>E-Mail</td>
            <td>Private E-Mail-Adresse. Alias: <code>Email</code>, <code>Emailadresse</code></td>
          </tr>
          <tr>
            <td><code>E-Mail Schule</code></td>
            <td>Kontakt</td><td>E-Mail</td>
            <td>Schulische E-Mail-Adresse. Alias: <code>EmailSchule</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Schulbezogen</td></tr>
          <tr>
            <td><code>Status</code></td>
            <td>Schulbezogen</td><td>Auswahl</td>
            <td>
              <code>aktiv</code> (Standard) · <code>aufnahme</code> · <code>warteliste</code> ·
              <code>beurlaubt</code> · <code>extern</code> · <code>abschluss</code> ·
              <code>abgang</code> · <code>ehemalige</code>
            </td>
          </tr>
          <tr>
            <td><code>Anmeldedatum</code></td>
            <td>Schulbezogen</td><td>Datum</td>
            <td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td>
          </tr>
          <tr>
            <td><code>Aufnahmedatum</code></td>
            <td>Schulbezogen</td><td>Datum</td>
            <td>Alias: <code>Einschulung</code>, <code>Schulbeginn</code></td>
          </tr>
          <tr>
            <td><code>BeginnBildungsgang</code></td>
            <td>Schulbezogen</td><td>Datum</td>
            <td>Alias: <code>Beginn Bildungsgang</code></td>
          </tr>
          <tr>
            <td><code>Klasse</code></td>
            <td>Schulbezogen</td><td>Text</td>
            <td>Muss im gewählten Schuljahresabschnitt vorhanden sein, sonst wird die Zeile nicht importiert. Alias: <code>Klasse/Kurs</code>, <code>Lerngruppe</code></td>
          </tr>
          <tr>
            <td><code>Jahrgang</code></td>
            <td>Schulbezogen</td><td>Text</td>
            <td>Muss in SVWS vorhanden sein, sonst wird die Zeile nicht importiert. Alias: <code>Jahrgangsstufe</code>, <code>Stufe</code>, <code>Jg</code></td>
          </tr>
          <tr>
            <td><code>Schulgliederung</code></td>
            <td>Schulbezogen</td><td>Text</td>
            <td>Kürzel aus dem Katalog, im Schuljahr des Zielabschnitts gültig, z.&nbsp;B. <code>GY8</code>, <code>GY9</code>, <code>***</code>. Ein unbekanntes Kürzel verhindert den Import der Zeile. Alias: <code>Bildungsgang</code></td>
          </tr>
          <tr>
            <td><code>Beruf</code></td>
            <td>Schulbezogen</td><td>Text</td>
            <td>Ausbildungsberuf</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ── Schüler Schulbesuch ────────────────────────────────────────────── -->
    <div id="schulbesuch" class="format-section">
      <h3>
        <i class="pi pi-history section-icon" /> Schüler Schulbesuch
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Daten zum Bildungsweg: vorherige Schule, Entlassung, Kindergarten, Grundschule.
        Schüler werden anhand von <code>Nachname</code>, <code>Vorname</code> und <code>Geburtsdatum</code> zugeordnet.
        Beispieldateien: <code>schueler-schulbesuch.csv</code>, <code>Kindergarten-neu.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr>
            <th>Spaltenname</th>
            <th>Kategorie</th>
            <th>Typ</th>
            <th>Hinweis</th>
          </tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Schüler-Identifikation</td></tr>
          <tr><td><code>Nachname</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>Text</td><td>Zum Abgleich mit vorhandenem Schüler</td></tr>
          <tr><td><code>Vorname</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>Text</td><td></td></tr>
          <tr><td><code>Geburtsdatum</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>Datum</td><td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td></tr>
          <tr class="cat-row"><td colspan="4">Vorherige Schule</td></tr>
          <tr><td><code>vorherigeSchule</code></td><td>Vorherige Schule</td><td>Text</td><td>Schulnummer (z.&nbsp;B. <code>999000</code>)</td></tr>
          <tr><td><code>vorigeAllgHerkunft</code></td><td>Vorherige Schule</td><td>Text</td><td>Wirkung je nach <code>vorherigeSchule</code>: <strong>Sonstige Schule</strong> (Schulnummer beginnt mit 9): deren Schulform, z.&nbsp;B. <code>GY</code>. <strong>Leer</strong>: Herkunft ohne Schulbesuch (<code>AS</code>, <code>ES</code>, <code>HU</code>, <code>UN</code>, <code>WZ</code>, <code>XB</code>, <code>XS</code>); eine gespeicherte vorherige Schule wird dabei entfernt. <strong>Andere Schule</strong>: wird nicht übertragen, die Schulform ergibt sich aus der Schule. Alias: <code>herkunft</code>, <code>schulformvorher</code></td></tr>
          <tr><td><code>vorigeEntlassdatum</code></td><td>Vorherige Schule</td><td>Datum</td><td></td></tr>
          <tr><td><code>vorigeEntlassjahrgang</code></td><td>Vorherige Schule</td><td>Text</td><td>z.&nbsp;B. <code>04</code>, <code>10</code></td></tr>
          <tr><td><code>vorigeArtLetzteVersetzung</code></td><td>Vorherige Schule</td><td>Text</td><td>Kürzel (z.&nbsp;B. <code>Versetzung</code>, <code>Vorversetzung in höheren Jahrgang</code>), eindeutiger Schlüssel (z.&nbsp;B. <code>03</code>, <code>3R</code>) oder Katalog-ID aus <code>Herkunftsarten</code>. <code>11</code> gilt als Versetzung. Gültig ist der Stand des Schuljahres von <code>vorigeEntlassdatum</code>, ohne Datum der aktuelle. Alias: <code>versetzungsart</code>, <code>letzteversetzung</code>, <code>herkunftsart</code></td></tr>
          <tr><td><code>vorigeEntlassgrund</code></td><td>Vorherige Schule</td><td>Text</td><td>Bezeichnung oder ID aus dem Katalog der Entlassgründe</td></tr>
          <tr><td><code>vorigeBemerkung</code></td><td>Vorherige Schule</td><td>Text</td><td></td></tr>
          <tr><td><code>vorigeAbschlussartAllgemeinbildend</code></td><td>Vorherige Schule</td><td>Text</td><td>Schlüssel des allgemeinbildenden Abschlusses, z.&nbsp;B. <code>A</code>, <code>B</code></td></tr>
          <tr><td><code>vorigeAbschlussartBerufsbildend</code></td><td>Vorherige Schule</td><td>Text</td><td>Wird nicht übertragen: Die SVWS-API hat dafür kein Feld</td></tr>
          <tr class="cat-row"><td colspan="4">Entlassung (aktuelle Schule)</td></tr>
          <tr><td><code>entlassungDatum</code></td><td>Entlassung</td><td>Datum</td><td></td></tr>
          <tr><td><code>entlassjahrgang</code></td><td>Entlassung</td><td>Text</td><td></td></tr>
          <tr><td><code>entlassungGrund</code></td><td>Entlassung</td><td>Text</td><td>Bezeichnung oder ID aus dem Katalog der Entlassgründe</td></tr>
          <tr><td><code>entlassungAbschlussart</code></td><td>Entlassung</td><td>Text</td><td>Gleicher Wert wie <code>schluesselHoechsterSchulabschluss</code> (siehe Abschluss); nur eine der Spalten ist nötig</td></tr>
          <tr class="cat-row"><td colspan="4">Aufnehmende Schule</td></tr>
          <tr><td><code>aufnehmendeSchule</code></td><td>Aufnehmende Schule</td><td>Text</td><td>Schulnummer</td></tr>
          <tr><td><code>aufnehmendWechseldatum</code></td><td>Aufnehmende Schule</td><td>Datum</td><td></td></tr>
          <tr><td><code>aufnehmendBestaetigt</code></td><td>Aufnehmende Schule</td><td>Boolean</td><td><code>true</code> / <code>false</code></td></tr>
          <tr class="cat-row"><td colspan="4">Grundschule</td></tr>
          <tr><td><code>grundschuleEinschulungsjahr</code></td><td>Grundschule</td><td>Zahl</td><td>Vierstellige Jahreszahl</td></tr>
          <tr><td><code>grundschuleEinschulungsart</code></td><td>Grundschule</td><td>Text</td><td>Schlüsselwert</td></tr>
          <tr><td><code>grundschuleJahreEingangsphase</code></td><td>Grundschule</td><td>Zahl</td><td>Anzahl Jahre in der Eingangsphase</td></tr>
          <tr><td><code>kuerzelGrundschuleUebergangsempfehlung</code></td><td>Grundschule</td><td>Text</td><td><code>H</code>, <code>H/R</code>, <code>R</code>, <code>R/GY</code>, <code>GY</code>, <code>OHNE</code></td></tr>
          <tr class="cat-row"><td colspan="4">Sek I / Sek II</td></tr>
          <tr><td><code>sekIWechsel</code></td><td>Bildungsweg</td><td>Zahl</td><td>Jahr des Wechsels in Sek I</td></tr>
          <tr><td><code>sekIErsteSchulform</code></td><td>Bildungsweg</td><td>Text</td><td>z.&nbsp;B. <code>GE</code>, <code>GY</code></td></tr>
          <tr><td><code>sekIIWechsel</code></td><td>Bildungsweg</td><td>Zahl</td><td>Jahr des Wechsels in Sek II</td></tr>
          <tr class="cat-row"><td colspan="4">Kindergarten / Kita</td></tr>
          <tr><td><code>dauerKindergartenbesuch</code></td><td>Kindergarten</td><td>Zahl</td><td>Dauer in Jahren</td></tr>
          <tr><td><code>kindergarten</code></td><td>Kindergarten</td><td>Text</td><td>Name der Einrichtung</td></tr>
          <tr><td><code>verpflichtungSprachfoerderkurs</code></td><td>Kindergarten</td><td>Boolean</td><td><code>true</code> / <code>false</code></td></tr>
          <tr><td><code>teilnahmeSprachfoerderkurs</code></td><td>Kindergarten</td><td>Boolean</td><td><code>true</code> / <code>false</code></td></tr>
          <tr class="cat-row"><td colspan="4">Abschluss</td></tr>
          <tr><td><code>schluesselHoechsterSchulabschluss</code></td><td>Abschluss</td><td>Text</td><td>Höchster Abschluss an dieser Schule. Buchstabe = allgemeinbildend, optional davor eine Ziffer = berufsbildend, z.&nbsp;B. <code>K</code>, <code>3D</code>. Ohne Ziffer bleibt ein gespeicherter berufsbildender Abschluss erhalten.</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Schüler Erzieherdaten ──────────────────────────────────────────── -->
    <div id="erzieher" class="format-section">
      <h3>
        <i class="pi pi-users section-icon" /> Schüler Erzieherdaten
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Erziehungsberechtigte zu vorhandenen Schülern. Eine Zeile ist ein Erzieher-Eintrag mit bis zu zwei Personen
        und gemeinsamer Adresse; mehrere Zeilen pro Schüler sind möglich. Schüler werden anhand von
        <code>Nachname</code>, <code>Vorname</code> und <code>Geburtsdatum</code> zugeordnet — oder, falls vorhanden,
        über die <code>Schüler-ID</code> (z.&nbsp;B. aus dem Erzieher-Export).
        Unterstützt wird auch der Schild-NRW-Export <code>SchuelerErzieher.dat</code> (Spalten wie <code>Nachname 1.Person</code>).
        Beispieldatei: <code>schueler-erzieher.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Schüler-Identifikation</td></tr>
          <tr><td><code>schuelerId</code> / <code>Schüler-ID</code></td><td>Identifikation</td><td>Zahl</td><td>Optional. Hat Vorrang vor Name + Geburtsdatum; sind diese zusätzlich angegeben, müssen sie zum Schüler passen</td></tr>
          <tr><td><code>nachname</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Text</td><td>Zum Abgleich mit vorhandenem Schüler — *nicht Pflicht, wenn eine Schüler-ID angegeben ist</td></tr>
          <tr><td><code>vorname</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Text</td><td></td></tr>
          <tr><td><code>geburtsdatum</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Datum</td><td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td></tr>
          <tr class="cat-row"><td colspan="4">Erzieher-Eintrag</td></tr>
          <tr><td><code>erzieherart</code></td><td>Eintrag</td><td>Text</td><td>z.&nbsp;B. <code>Eltern</code>, <code>Mutter</code>, <code>Schüler ist volljährig</code> — unbekannte Arten werden im Katalog angelegt</td></tr>
          <tr><td><code>anrede1</code>, <code>titel1</code></td><td>1. Person</td><td>Text</td><td>z.&nbsp;B. <code>Frau</code>, <code>Dr.</code></td></tr>
          <tr><td><code>nachname1</code> / <code>vorname1</code> <span class="required-badge">Pflicht</span></td><td>1. Person</td><td>Text</td><td>Mindestens einer der beiden Namen</td></tr>
          <tr><td><code>email1</code></td><td>1. Person</td><td>Text</td><td></td></tr>
          <tr><td><code>staatsangehoerigkeit1</code></td><td>1. Person</td><td>Text</td><td>ISO-3-Code (<code>DEU</code>), DEStatis-Schlüssel (<code>000</code>), Bezeichnung (<code>deutsch</code>) oder Katalog-ID aus <code>allinone.json</code></td></tr>
          <tr><td><code>anrede2</code>, <code>titel2</code>, <code>nachname2</code>, <code>vorname2</code>, <code>email2</code>, <code>staatsangehoerigkeit2</code></td><td>2. Person</td><td>Text</td><td>Optional — leer lassen, wenn es nur eine Person gibt</td></tr>
          <tr class="cat-row"><td colspan="4">Gemeinsame Adresse</td></tr>
          <tr><td><code>strasse</code></td><td>Adresse</td><td>Text</td><td>Ohne Spalte <code>hausnummer</code> wird die Hausnummer automatisch abgetrennt</td></tr>
          <tr><td><code>hausnummer</code>, <code>hausnummerzusatz</code></td><td>Adresse</td><td>Text</td><td></td></tr>
          <tr><td><code>plz</code>, <code>ort</code></td><td>Adresse</td><td>Text</td><td>Muss im Ortskatalog vorhanden sein, sonst ohne Wohnort gespeichert. Fehlende Orte werden nach dem Laden gemeldet und können über „Fehlende Orte prüfen“ angelegt werden</td></tr>
          <tr><td><code>ortsteil</code></td><td>Adresse</td><td>Text</td><td>Ortsteil des Wohnorts aus dem Ortsteil-Katalog</td></tr>
          <tr><td><code>anschreiben</code></td><td>Eintrag</td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code></td></tr>
          <tr><td><code>bemerkungen</code></td><td>Eintrag</td><td>Text</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Schüler Lernabschnittsdaten ────────────────────────────────────── -->
    <div id="lernabschnitte" class="format-section">
      <h3>
        <i class="pi pi-calendar section-icon" /> Schüler Lernabschnittsdaten
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Daten eines Schülers zu einem Schuljahresabschnitt (Klasse, Jahrgang, Versetzung, Fehlstunden …).
        Schüler werden anhand von <code>Nachname</code>, <code>Vorname</code> und <code>Geburtsdatum</code>
        oder über die <code>Schüler-ID</code> zugeordnet. Unterstützt wird auch der Schild-NRW-Export
        <code>SchuelerLernabschnittsdaten.dat</code>. Beispieldatei: <code>schueler-lernabschnitte.csv</code>
      </p>
      <p class="section-desc">
        Der Schuljahresabschnitt muss im SVWS-Server vorhanden sein (unter „Schuljahresabschnitte“ anlegbar).
        Hat der Schüler dort noch keinen Lernabschnitt, wird er angelegt. Dafür braucht die Zeile einen
        <code>jahrgang</code> oder eine <code>klasse</code> mit zugeordnetem Jahrgang; andere leere Angaben werden
        nicht aus der Klasse übernommen. Lernabschnitte mit WechselNr größer 0 lassen sich nur ändern.
        Leere Zellen ändern an vorhandenen Lernabschnitten nichts. Abschlüsse werden nicht übertragen.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Schüler-Identifikation</td></tr>
          <tr><td><code>schuelerId</code> / <code>Schüler-ID</code></td><td>Identifikation</td><td>Zahl</td><td>Optional. Hat Vorrang vor Name + Geburtsdatum</td></tr>
          <tr><td><code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Text / Datum</td><td>*nicht Pflicht, wenn eine Schüler-ID angegeben ist</td></tr>
          <tr class="cat-row"><td colspan="4">Abschnitt</td></tr>
          <tr><td><code>schuljahr</code> / <code>Jahr</code> <span class="required-badge">Pflicht</span></td><td>Abschnitt</td><td>Zahl</td><td>z.&nbsp;B. <code>2026</code> für 2026/27</td></tr>
          <tr><td><code>abschnitt</code> <span class="required-badge">Pflicht</span></td><td>Abschnitt</td><td>Zahl</td><td><code>1</code> oder <code>2</code> — muss im SVWS-Server vorhanden sein</td></tr>
          <tr><td><code>wechselnr</code></td><td>Abschnitt</td><td>Zahl</td><td>Nur bei Klassenwechsel im Abschnitt; leer = aktueller Lernabschnitt</td></tr>
          <tr class="cat-row"><td colspan="4">Zuordnung</td></tr>
          <tr><td><code>jahrgang</code>, <code>klasse</code></td><td>Zuordnung</td><td>Text</td><td>Kürzel; die Klasse muss im Abschnitt existieren</td></tr>
          <tr><td><code>tutor</code> / <code>Klassenlehrer</code></td><td>Zuordnung</td><td>Text</td><td>Lehrer-Kürzel</td></tr>
          <tr><td><code>schulgliederung</code>, <code>organisationsform</code> / <code>OrgForm</code>, <code>klassenart</code></td><td>Zuordnung</td><td>Text</td><td>Kürzel, geprüft gegen den im Schuljahr gültigen Katalog</td></tr>
          <tr><td><code>epJahre</code> / <code>eingangsphase</code></td><td>Zuordnung</td><td>Zahl</td><td>Besuchsjahre in der Schuleingangsphase: <code>1</code>–<code>3</code>; nur in den Jahrgängen 1 und 2 änderbar</td></tr>
          <tr class="cat-row"><td colspan="4">Förderung</td></tr>
          <tr><td><code>foerderschwerpunkt</code>, <code>foerderschwerpunkt2</code></td><td>Förderung</td><td>Text</td><td>Kürzel aus dem Förderschwerpunkt-Katalog der Schule</td></tr>
          <tr><td><code>schwerbehinderung</code> / <code>Schwerstbehinderung</code></td><td>Förderung</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
          <tr class="cat-row"><td colspan="4">Bewertung</td></tr>
          <tr><td><code>gewertet</code> / <code>Wertung</code>, <code>wiederholung</code></td><td>Bewertung</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
          <tr><td><code>versetzung</code></td><td>Bewertung</td><td>Text</td><td>Kürzel des Versetzungsvermerks: <code>V</code>, <code>VN</code>, <code>VV</code>, <code>FR</code>, <code>N</code>, <code>NP</code>, <code>A</code>, <code>BE</code>, <code>BS</code>, <code>VP</code> (je nach Schulform)</td></tr>
          <tr><td><code>abschlussart</code> / <code>Abschluss</code></td><td>Bewertung</td><td>Zahl</td><td></td></tr>
          <tr><td><code>konferenzdatum</code>, <code>zeugnisdatum</code></td><td>Bewertung</td><td>Datum</td><td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td></tr>
          <tr><td><code>zeugnisart</code></td><td>Bewertung</td><td>Text</td><td>Höchstens 5 Zeichen</td></tr>
          <tr class="cat-row"><td colspan="4">Fehlstunden und Zeitraum</td></tr>
          <tr><td><code>fehlstunden</code> / <code>SummeFehlstd</code>, <code>fehlstundenunentschuldigt</code></td><td>Fehlstunden</td><td>Zahl</td><td></td></tr>
          <tr><td><code>fehlstundengrenzwert</code></td><td>Fehlstunden</td><td>Zahl</td><td>Berufskolleg</td></tr>
          <tr><td><code>datumvon</code>, <code>datumbis</code></td><td>Zeitraum</td><td>Datum</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Teilleistungsarten ─────────────────────────────────────────────── -->
    <div id="teilleistungen" class="format-section">
      <h3>
        <i class="pi pi-percentage section-icon" /> Teilleistungsarten
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Katalog verwalten und importieren. Beispieldatei: <code>teilleistungsarten.csv</code>. Aus dem Schild-Export
        <code>SchuelerTeilleistungen.dat</code> werden nur die verschiedenen Teilleistungsarten übernommen.
        Die Teilleistungen der Schüler folgen später.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>bezeichnung</code> <span class="required-badge">Pflicht</span></td><td>Katalog</td><td>Text</td><td>Höchstens 50 Zeichen</td></tr>
          <tr><td><code>sortierung</code></td><td>Katalog</td><td>Zahl</td><td>Leer = 32000</td></tr>
          <tr><td><code>sichtbar</code></td><td>Katalog</td><td>Boolean</td><td><code>J</code>/<code>N</code>; leer = sichtbar</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Abiturdaten ────────────────────────────────────────────────────── -->
    <div id="abitur" class="format-section">
      <h3>
        <i class="pi pi-graduation-cap section-icon" /> Abiturdaten
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Abiturdaten, wenn das Abitur nicht im SVWS-Client berechnet wird. Die Kachel gibt es nur bei den
        Schulformen GY, GE, SG, FW, WF, HI, BK, SB und WB. Beispieldatei: <code>schueler-abitur.csv</code> (eine
        Zeile je Schüler, Tabelle unten). Für alle Fächer mit Halbjahresnoten und Prüfungsergebnissen:
        <code>schueler-abitur-faecher.csv</code> mit einer Zeile je Schüler und Fach (Spalten <code>fach</code>,
        <code>abiturfach</code>, <code>kursart</code>, <code>q11_art</code>, <code>q11_punkte</code> …; alle Spalten im
        Handbuch). Alternativ die Delphi-Dateien <code>SchuelerAbitur.dat</code> und <code>SchuelerAbiFaecher.dat</code>
        gemeinsam auswählen; sie werden vollständig mit allen Fächern und Noten übernommen.
      </p>
      <p class="section-desc">
        Die Abiturdaten werden dem letzten Lernabschnitt des Schülers in einem 2. Halbjahr zugeordnet (am
        Weiterbildungskolleg dem letzten Semester). Beim Überschreiben bleiben ein vorhandener Abschnitt und die Werte
        erhalten, zu denen die Datei nichts angibt.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> bzw. <code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>verschieden</td><td></td></tr>
          <tr><td><code>ab1</code> bis <code>ab4</code> <span class="required-badge">Pflicht</span></td><td>Prüfungsfächer</td><td>Fachkürzel</td><td>Auch <code>LK1</code>, <code>LK2</code>, <code>GKS</code>, <code>GKM</code>; ersatzweise Statistikkürzel</td></tr>
          <tr><td><code>ab5</code></td><td>Prüfungsfächer</td><td>Fachkürzel</td><td></td></tr>
          <tr><td><code>ab6</code> bis <code>ab8</code></td><td>Prüfungsfächer</td><td>Fachkürzel</td><td>Nur Waldorfschulen</td></tr>
          <tr><td><code>note</code></td><td>Ergebnis</td><td>Text</td><td>1,0 bis 4,0; auch <code>Abiturnote</code></td></tr>
          <tr><td><code>zugelassen</code>, <code>bestanden</code>, <code>zurueckgetreten</code></td><td>Ergebnis</td><td>Boolean</td><td><code>J</code>/<code>N</code>; <code>zugelassen</code> = <code>R</code> heißt zurückgetreten</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Telefone ───────────────────────────────────────────────────────── -->
    <div id="telefone" class="format-section">
      <h3>
        <i class="pi pi-phone section-icon" /> Schüler Telefone
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Eine Zeile entspricht einer Telefonnummer. Beispieldatei: <code>schueler-telefonnummern.csv</code>; auch
        <code>SchuelerTelefonnummern.dat</code> aus Schild kann geladen werden. Über Telefonarten, die nicht im
        Katalog der Schule stehen, entscheiden Sie vor dem Senden. Ob eine Nummer bereits vorhanden ist, wird an
        der Nummer erkannt.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> bzw. <code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>verschieden</td><td></td></tr>
          <tr><td><code>telefonart</code> / <code>Art</code> <span class="required-badge">Pflicht</span></td><td>Telefon</td><td>Text</td><td>Nicht nötig, wenn <code>idTelefonart</code> angegeben ist</td></tr>
          <tr><td><code>idTelefonart</code></td><td>Telefon</td><td>Zahl</td><td>Hat Vorrang vor dem Namen</td></tr>
          <tr><td><code>telefonnummer</code> / <code>Telefonnr.</code> <span class="required-badge">Pflicht</span></td><td>Telefon</td><td>Text</td><td>Höchstens 20 Zeichen</td></tr>
          <tr><td><code>bemerkung</code></td><td>Telefon</td><td>Text</td><td>Höchstens 50 Zeichen</td></tr>
          <tr><td><code>gesperrt</code></td><td>Telefon</td><td>Boolean</td><td><code>J</code>/<code>N</code>; für die Weitergabe gesperrt</td></tr>
          <tr><td><code>sortierung</code></td><td>Telefon</td><td>Zahl</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Schüler Betriebe ───────────────────────────────────────────────── -->
    <div id="schueler-betriebe" class="format-section">
      <h3>
        <i class="pi pi-building section-icon" /> Schüler Betriebe
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Eine Zeile entspricht einem Ausbildungs- oder Praktikumsbetrieb eines Schülers. Beispieldatei:
        <code>schueler-betriebe.csv</code>. Automatisch zugeordnet wird nur über die ID oder den gleichen Namen.
        Bei anderen Namen oder abweichender PLZ entscheiden Sie vor dem Senden; Vorschläge beruhen auf
        Telefonnummer, Adresse und Name. Ob ein Eintrag bereits vorhanden ist, wird an Betrieb und
        Vertragsbeginn erkannt.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> bzw. <code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>verschieden</td><td></td></tr>
          <tr><td><code>betrieb</code> <span class="required-badge">Pflicht</span></td><td>Betrieb</td><td>Text</td><td>Nicht nötig, wenn <code>idBetrieb</code> angegeben ist; zum Anlegen höchstens 50 Zeichen</td></tr>
          <tr><td><code>idBetrieb</code></td><td>Betrieb</td><td>Zahl</td><td>Hat Vorrang vor dem Namen</td></tr>
          <tr><td><code>strasse</code>, <code>hausnummer</code>, <code>plz</code>, <code>ort</code>, <code>telefon</code></td><td>Betrieb</td><td>Text</td><td>Zum Vergleichen und Anlegen</td></tr>
          <tr><td><code>ansprechpartner</code></td><td>Eintrag</td><td>Text</td><td>Muss beim Betrieb vorhanden sein</td></tr>
          <tr><td><code>betreuungslehrer</code></td><td>Eintrag</td><td>Text</td><td>Kürzel der Lehrkraft</td></tr>
          <tr><td><code>beschaeftigungsart</code></td><td>Eintrag</td><td>Text</td><td>Bezeichnung aus dem Katalog</td></tr>
          <tr><td><code>ausbilder</code></td><td>Eintrag</td><td>Text</td><td>Höchstens 30 Zeichen</td></tr>
          <tr><td><code>vertragsbeginn</code>, <code>vertragsende</code></td><td>Eintrag</td><td>Datum</td><td></td></tr>
          <tr><td><code>praktikum</code>, <code>erhaeltAnschreiben</code></td><td>Eintrag</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── KAoA ───────────────────────────────────────────────────────────── -->
    <div id="kaoa" class="format-section">
      <h3>
        <i class="pi pi-compass section-icon" /> Schüler KAoA
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Einträge zu „Kein Abschluss ohne Anschluss“. Der Schüler braucht im Abschnitt einen Lernabschnitt; daraus
        wird der Jahrgang übernommen. Beispieldatei: <code>schueler-kaoa.csv</code>
      </p>
      <p class="section-desc">
        Von <code>anschlussoption</code>, <code>berufsfeld</code>, <code>ebene4</code> und <code>bemerkung</code> darf
        höchstens eine Spalte gefüllt sein. Welche, bestimmt das Zusatzmerkmal.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> bzw. <code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht</span></td><td>Identifikation</td><td>verschieden</td><td></td></tr>
          <tr><td><code>schuljahr</code>, <code>abschnitt</code> <span class="required-badge">Pflicht</span></td><td>Abschnitt</td><td>Zahl</td><td>z.&nbsp;B. <code>2026</code>, <code>2</code></td></tr>
          <tr><td><code>zusatzmerkmal</code> <span class="required-badge">Pflicht</span></td><td>KAoA</td><td>Text</td><td>z.&nbsp;B. <code>SBO 10.7.8</code></td></tr>
          <tr><td><code>anschlussoption</code></td><td>Wert</td><td>Text</td><td>z.&nbsp;B. <code>GY</code></td></tr>
          <tr><td><code>berufsfeld</code></td><td>Wert</td><td>Text</td><td>z.&nbsp;B. <code>ITC</code></td></tr>
          <tr><td><code>ebene4</code></td><td>Wert</td><td>Text</td><td>z.&nbsp;B. <code>SBO 6.5.1.1</code></td></tr>
          <tr><td><code>bemerkung</code></td><td>Wert</td><td>Text</td><td>Höchstens 255 Zeichen</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Sprachen ───────────────────────────────────────────────────────── -->
    <div id="sprachen" class="format-section">
      <h3>
        <i class="pi pi-globe section-icon" /> Schüler Sprachen
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Der Tab hat zwei Ansichten. In die <strong>Sprachenfolge</strong> gehören nur regulär belegte Sprachen
        (z.&nbsp;B. <code>E</code>, <code>L</code>, <code>T</code>), in die <strong>Sprachprüfungen</strong> der
        herkunftssprachliche Unterricht und Feststellungsprüfungen (z.&nbsp;B. <code>TM</code>).
        Beispieldateien: <code>schueler-sprachenfolge.csv</code>, <code>schueler-sprachpruefungen.csv</code>
      </p>
      <p class="section-desc">
        <strong>Alte Schild-Exporte:</strong> <code>SchuelerSprachenfolgen.dat</code> passt nur bedingt. Rot markierte
        Kürzel (z.&nbsp;B. <code>RQ</code>, <code>VF</code>) werden nicht automatisch umgesetzt.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Ansicht</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>sprache</code> / <code>Fach</code> <span class="required-badge">Pflicht</span></td><td>beide</td><td>Text</td><td>Kürzel oder Sprachname</td></tr>
          <tr><td><code>reihenfolge</code></td><td>Sprachenfolge</td><td>Zahl</td><td>0–9</td></tr>
          <tr><td><code>jahrgangVon</code>, <code>abschnittVon</code>, <code>jahrgangBis</code>, <code>abschnittBis</code></td><td>Sprachenfolge</td><td>Text / Zahl</td><td>Abschnitt 1 oder 2</td></tr>
          <tr><td><code>latinum</code>, <code>kleinesLatinum</code>, <code>graecum</code>, <code>hebraicum</code>, <code>nachweis</code></td><td>Sprachenfolge</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
          <tr><td><code>referenzniveau</code> / <code>GeR-Niveau</code></td><td>beide</td><td>Text</td><td>z.&nbsp;B. <code>B1</code>, <code>B1/B2</code></td></tr>
          <tr><td><code>pruefungsart</code> <span class="required-badge">Pflicht</span></td><td>Prüfungen</td><td>Text</td><td><code>HSU</code> oder <code>FSP</code></td></tr>
          <tr><td><code>jahrgang</code>, <code>pruefungsdatum</code>, <code>anspruchsniveau</code>, <code>note</code>, <code>zeugnisbezeichnung</code></td><td>Prüfungen</td><td>verschieden</td><td>Note 1–6</td></tr>
          <tr><td><code>ersetztErsteFremdsprache</code>, <code>ersetztZweiteFremdsprache</code>, <code>ersetztWahlpflichtFremdsprache</code></td><td>Prüfungen</td><td>Boolean</td><td>Nur bei <code>FSP</code></td></tr>
          <tr><td><code>alsFortgefuehrteSprache</code></td><td>Prüfungen</td><td>Boolean</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Vermerke ───────────────────────────────────────────────────────── -->
    <div id="vermerke" class="format-section">
      <h3>
        <i class="pi pi-comment section-icon" /> Schüler Vermerke
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Eine Zeile entspricht einem Vermerk. Beispieldatei: <code>schueler-vermerke.csv</code>.
        Ob ein Vermerk bereits vorhanden ist, wird an Vermerkart und Text erkannt.
      </p>
      <p class="section-desc">
        <strong>Einschränkung:</strong> Datum und Verfasser setzt der SVWS-Server selbst (Tag des Imports,
        angemeldeter Benutzer).
      </p>
      <p class="section-desc">
        <strong>Datenschutz:</strong> Vermerke sind Freitext. Importieren Sie nur Inhalte, die Ihre Schule
        speichern darf. Neue Vermerkarten (höchstens 30 Zeichen) werden nie automatisch angelegt: Über
        „Prüfen“ lassen sie sich einer vorhandenen zuordnen oder nach Bestätigung des Datenschutzhinweises anlegen.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> / <code>Schüler-ID</code></td><td>Identifikation</td><td>Zahl</td><td>Optional. Hat Vorrang vor Name + Geburtsdatum</td></tr>
          <tr><td><code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Text / Datum</td><td>*nicht Pflicht, wenn eine Schüler-ID angegeben ist</td></tr>
          <tr><td><code>idVermerkart</code></td><td>Vermerk</td><td>Zahl</td><td>Optional. Hat Vorrang vor der Bezeichnung; ist diese zusätzlich angegeben, muss sie zur ID passen</td></tr>
          <tr><td><code>vermerkart</code> <span class="required-badge">Pflicht*</span></td><td>Vermerk</td><td>Text</td><td>Bezeichnung aus dem Katalog der Schule — *nicht Pflicht mit ID</td></tr>
          <tr><td><code>vermerk</code> / <code>bemerkung</code> <span class="required-badge">Pflicht</span></td><td>Vermerk</td><td>Text</td><td></td></tr>
          <tr><td><code>datum</code></td><td>Vermerk</td><td>Datum</td><td>Nur Anzeige, wird nicht übertragen</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Einwilligungen und Lernplattformen ─────────────────────────────── -->
    <div id="zustimmungen" class="format-section">
      <h3>
        <i class="pi pi-check-square section-icon" /> Schüler Einwilligungen und Lernplattformen
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Zwei getrennte Tabs der Schüler-Ansicht. Eine Zeile entspricht einem Schüler und einer Einwilligungsart
        bzw. Lernplattform. Beispieldateien: <code>schueler-einwilligungen.csv</code>,
        <code>schueler-lernplattformen.csv</code>
      </p>
      <p class="section-desc">
        <strong>Einschränkung:</strong> Übertragen werden nur „Abgefragt“ und „Zugestimmt“. Benutzername und
        Initialkennwort der Lernplattformen können noch nicht importiert werden. Leere Zellen ändern nichts.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuelerId</code> / <code>Schüler-ID</code></td><td>Identifikation</td><td>Zahl</td><td>Optional. Hat Vorrang vor Name + Geburtsdatum</td></tr>
          <tr><td><code>nachname</code>, <code>vorname</code>, <code>geburtsdatum</code> <span class="required-badge">Pflicht*</span></td><td>Identifikation</td><td>Text / Datum</td><td>*nicht Pflicht, wenn eine Schüler-ID angegeben ist</td></tr>
          <tr><td><code>idEinwilligung</code> / <code>idEinwilligungsart</code></td><td>Einwilligungen</td><td>Zahl</td><td>Optional. Hat Vorrang vor dem Namen; ist dieser zusätzlich angegeben, muss er zur ID passen</td></tr>
          <tr><td><code>einwilligungsart</code> <span class="required-badge">Pflicht*</span></td><td>Einwilligungen</td><td>Text</td><td>Bezeichnung oder Schlüssel aus dem Katalog der Schule — *nicht Pflicht mit ID</td></tr>
          <tr><td><code>idLernplattform</code></td><td>Lernplattformen</td><td>Zahl</td><td>Optional. Hat Vorrang vor dem Namen; ist dieser zusätzlich angegeben, muss er zur ID passen</td></tr>
          <tr><td><code>lernplattform</code> <span class="required-badge">Pflicht*</span></td><td>Lernplattformen</td><td>Text</td><td>Bezeichnung aus dem Katalog der Schule — *nicht Pflicht mit ID</td></tr>
          <tr><td><code>abgefragt</code>, <code>zugestimmt</code></td><td>Status</td><td>Boolean</td><td><code>J</code>/<code>N</code>; mindestens eine Spalte muss gefüllt sein. Bei Lernplattformen ist <code>zugestimmt</code> die Einwilligung zur Nutzung</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Lehrkräfte: Personaldaten, Einwilligungen, Lernplattformen ────── -->
    <div class="format-section">
      <h3>
        <i class="pi pi-id-card section-icon" /> Lehrkräfte: Personaldaten, Abschnittsdaten, Befähigungen, Einwilligungen
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Diese Reiter unter <strong>Lehrerdaten</strong> ändern nur vorhandene Lehrkräfte (CSV-Dateien).
        Zugeordnet wird über die <code>Lehrer-ID</code>, sonst über das <code>kuerzel</code>, sonst über
        <code>nachname</code> und <code>vorname</code>. Leere Zellen ändern nichts. Beispieldateien:
        <code>lehrer-personaldaten.csv</code>, <code>lehrer-abschnittsdaten.csv</code>, <code>lehrer-stunden-funktionen.csv</code>, <code>lehrer-lehraemter.csv</code>, <code>lehrer-unterrichtsfaecher.csv</code>, <code>lehrer-einwilligungen.csv</code>, <code>lehrer-lernplattformen.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Kategorie</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Personaldaten</td></tr>
          <tr><td><code>identNrTeil1</code>, <code>identNrTeil2SerNr</code></td><td>Identifikation</td><td>Text</td><td>Höchstens 10 bzw. 5 Zeichen</td></tr>
          <tr><td><code>personalaktennummer</code>, <code>lbvPersonalnummer</code></td><td>Identifikation</td><td>Text</td><td>Höchstens 20 bzw. 15 Zeichen</td></tr>
          <tr><td><code>lbvVerguetungsschluessel</code></td><td>Identifikation</td><td>Text</td><td>1 Zeichen</td></tr>
          <tr><td><code>zugangsdatum</code>, <code>abgangsdatum</code></td><td>Zu-/Abgang</td><td>Datum</td><td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td></tr>
          <tr><td><code>zugangsgrund</code></td><td>Zu-/Abgang</td><td>Text</td><td><code>NEU</code>, <code>AndBuLand</code>, <code>WECHSEL</code>, <code>WIEDER</code>, <code>SONSTIG</code></td></tr>
          <tr><td><code>abgangsgrund</code></td><td>Zu-/Abgang</td><td>Text</td><td><code>RUHEST</code>, <code>UNFÄHIGK</code>, <code>TOD</code>, <code>AndBuLand</code>, <code>WECHSEL</code>, <code>BEFRIST</code>, <code>SONSTIG</code></td></tr>
          <tr class="cat-row"><td colspan="4">Abschnittsdaten sowie Stunden und Funktionen</td></tr>
          <tr><td><code>schuljahr</code>, <code>abschnitt</code> <span class="required-badge">Pflicht</span></td><td>Abschnitt</td><td>Zahl</td><td>Der Abschnitt muss im SVWS-Server vorhanden sein</td></tr>
          <tr><td><code>pflichtstundensoll</code></td><td>Abschnittsdaten</td><td>Zahl</td><td>z.&nbsp;B. <code>25,5</code></td></tr>
          <tr><td><code>rechtsverhaeltnis</code>, <code>beschaeftigungsart</code>, <code>einsatzstatus</code></td><td>Abschnittsdaten</td><td>Text</td><td>Schlüssel, im Schuljahr gültig, z.&nbsp;B. <code>L</code>, <code>V</code>, <code>*</code></td></tr>
          <tr><td><code>stammschulnummer</code></td><td>Abschnittsdaten</td><td>Text</td><td>Aus dem Schulenkatalog</td></tr>
          <tr><td><code>art</code></td><td>Stunden und Funktionen</td><td>Text</td><td><code>Anrechnung</code>, <code>Mehrleistung</code>, <code>Minderleistung</code>, <code>Funktion</code></td></tr>
          <tr><td><code>grund</code> / <code>funktion</code></td><td>Stunden und Funktionen</td><td>Text</td><td>Schlüssel des Grunds bzw. Bezeichnung der schulinternen Funktion; optional <code>idFunktion</code></td></tr>
          <tr><td><code>anzahl</code></td><td>Stunden</td><td>Zahl</td><td>Vorhandene Einträge mit gleichem Grund werden überschrieben, vorhandene Funktionen übersprungen</td></tr>
          <tr class="cat-row"><td colspan="4">Lehrämter</td></tr>
          <tr><td><code>lehramt</code> <span class="required-badge">Pflicht</span></td><td>Lehramt</td><td>Text</td><td>Schlüssel, z.&nbsp;B. <code>27</code>; ein fehlendes Lehramt wird angelegt</td></tr>
          <tr><td><code>art</code>, <code>schluessel</code></td><td>Lehramt</td><td>Text</td><td><code>Lehramt</code> (Schlüssel leer), <code>Lehrbefähigung</code> oder <code>Fachrichtung</code></td></tr>
          <tr><td><code>anerkennung</code></td><td>Lehramt</td><td>Text</td><td>Optional; vorhandene Einträge werden nur bei abweichendem Grund geändert</td></tr>
          <tr class="cat-row"><td colspan="4">Unterrichtsfächer</td></tr>
          <tr><td><code>fach</code> bzw. <code>idFach</code></td><td>Fach</td><td>Text / Zahl</td><td>Fach der Schule (Kürzel oder Bezeichnung); je Lehrkraft ein Eintrag</td></tr>
          <tr><td><code>sek1</code>, <code>sek2</code></td><td>Fach</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
          <tr><td><code>bemerkung</code>, <code>gueltigVon</code>, <code>gueltigBis</code></td><td>Fach</td><td>Text / Datum</td><td>Bemerkung höchstens 255 Zeichen</td></tr>
          <tr class="cat-row"><td colspan="4">Einwilligungen und Lernplattformen</td></tr>
          <tr><td><code>einwilligungsart</code> bzw. <code>lernplattform</code></td><td>Eintrag</td><td>Text</td><td>Aus dem Katalog der Schule; Einwilligungsarten für Lehrkräfte</td></tr>
          <tr><td><code>idEinwilligung</code> bzw. <code>idLernplattform</code></td><td>Eintrag</td><td>Zahl</td><td>Optional, hat Vorrang vor dem Namen</td></tr>
          <tr><td><code>abgefragt</code>, <code>zugestimmt</code></td><td>Status</td><td>Boolean</td><td><code>J</code>/<code>N</code></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Lehrkräfte ────────────────────────────────────────────────────── -->
    <div id="lehrer" class="format-section">
      <h3>
        <i class="pi pi-id-card section-icon" /> Lehrkräfte Stammdaten
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Pflichtfelder sind mit <span class="required-badge">Pflicht</span> gekennzeichnet.
        Beispieldatei: <code>lehrkraefte.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr>
            <th>Spaltenname</th>
            <th>Kategorie</th>
            <th>Typ</th>
            <th>Hinweis / Erlaubte Werte</th>
          </tr>
        </thead>
        <tbody>
          <tr class="cat-row"><td colspan="4">Identifikation</td></tr>
          <tr>
            <td><code>Kuerzel</code> <span class="required-badge">Pflicht</span></td>
            <td>Identifikation</td><td>Text</td>
            <td>Alias: <code>Kürzel</code>, <code>InternKrz</code>, <code>KZ</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Personaldaten</td></tr>
          <tr>
            <td><code>Nachname</code> <span class="required-badge">Pflicht</span></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Name</code>, <code>Familienname</code></td>
          </tr>
          <tr>
            <td><code>Vorname</code> <span class="required-badge">Pflicht</span></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Alias: <code>Rufname</code>, <code>Firstname</code></td>
          </tr>
          <tr>
            <td><code>Anrede</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>z.&nbsp;B. <code>Herr</code>, <code>Frau</code>. Alias: <code>Titel/Anrede</code></td>
          </tr>
          <tr>
            <td><code>Titel</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>z.&nbsp;B. <code>Dr.</code>, <code>Prof. Dr.</code></td>
          </tr>
          <tr>
            <td><code>Amtsbezeichnung</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>z.&nbsp;B. <code>STD</code>, <code>OSTD</code>. Alias: <code>Funktion</code>, <code>Dienstbezeichnung</code></td>
          </tr>
          <tr>
            <td><code>Geschlecht</code></td>
            <td>Personaldaten</td><td>Auswahl</td>
            <td><code>m</code> / <code>männlich</code> · <code>w</code> / <code>weiblich</code> · <code>d</code> / <code>divers</code> · <code>x</code> / <code>ohne Angabe</code></td>
          </tr>
          <tr>
            <td><code>Geburtsdatum</code></td>
            <td>Personaldaten</td><td>Datum</td>
            <td><code>TT.MM.JJJJ</code> oder <code>JJJJ-MM-TT</code></td>
          </tr>
          <tr>
            <td><code>Staatsangehörigkeit</code></td>
            <td>Personaldaten</td><td>Text</td>
            <td>Numerischer Schlüssel (z.&nbsp;B. <code>000</code>) oder ISO-3 (z.&nbsp;B. <code>DEU</code>). Alias: <code>Staatsangehoerigkeit</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Beschäftigung</td></tr>
          <tr>
            <td><code>PersonalTyp</code></td>
            <td>Beschäftigung</td><td>Auswahl</td>
            <td>
              <code>LEHRKRAFT</code> (Standard) · <code>PERSONAL</code> (Verwaltung/Technik) · <code>SONSTIGE</code>
            </td>
          </tr>
          <tr>
            <td><code>Rechtsverhältnis</code></td>
            <td>Beschäftigung</td><td>Text</td>
            <td>z.&nbsp;B. <code>Beamter</code>, <code>Angestellter</code></td>
          </tr>
          <tr>
            <td><code>Beschaeftigungsart</code></td>
            <td>Beschäftigung</td><td>Text</td>
            <td>Alias: <code>Beschäftigungsart</code>, <code>Vertrag</code></td>
          </tr>
          <tr>
            <td><code>Pflichtstunden</code></td>
            <td>Beschäftigung</td><td>Zahl</td>
            <td>Alias: <code>Sollstunden</code>, <code>Wochenstunden</code></td>
          </tr>
          <tr>
            <td><code>istSichtbar</code></td>
            <td>Beschäftigung</td><td>Boolean</td>
            <td>Standard: <code>true</code></td>
          </tr>
          <tr>
            <td><code>istRelevantFuerStatistik</code></td>
            <td>Beschäftigung</td><td>Boolean</td>
            <td>Standard: <code>true</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Adresse</td></tr>
          <tr>
            <td><code>Strassenname</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Straße</code>, <code>Strasse</code></td>
          </tr>
          <tr>
            <td><code>Hausnummer</code></td>
            <td>Adresse</td><td>Text</td>
            <td></td>
          </tr>
          <tr>
            <td><code>HausnummerZusatz</code></td>
            <td>Adresse</td><td>Text</td>
            <td>z.&nbsp;B. <code>a</code>, <code>b</code>. Alias: <code>Zusatz</code></td>
          </tr>
          <tr>
            <td><code>PLZ</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Postleitzahl</code></td>
          </tr>
          <tr>
            <td><code>Ort</code></td>
            <td>Adresse</td><td>Text</td>
            <td>Alias: <code>Wohnort</code>, <code>Stadt</code></td>
          </tr>
          <tr class="cat-row"><td colspan="4">Kontakt</td></tr>
          <tr>
            <td><code>Telefon</code></td>
            <td>Kontakt</td><td>Text</td>
            <td>Festnetz. Alias: <code>Festnetz</code>, <code>Tel</code></td>
          </tr>
          <tr>
            <td><code>TelefonMobil</code></td>
            <td>Kontakt</td><td>Text</td>
            <td>Alias: <code>Mobil</code>, <code>Handy</code>, <code>Mobiltelefon</code></td>
          </tr>
          <tr>
            <td><code>EmailPrivat</code></td>
            <td>Kontakt</td><td>E-Mail</td>
            <td>Alias: <code>Privatmail</code>, <code>E-Mail privat</code></td>
          </tr>
          <tr>
            <td><code>EmailDienstlich</code></td>
            <td>Kontakt</td><td>E-Mail</td>
            <td>Alias: <code>Email</code>, <code>SchulEmail</code>, <code>Dienstliche Email</code></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ── Klassen ───────────────────────────────────────────────────────── -->
    <div id="klassen" class="format-section">
      <h3>
        <i class="pi pi-sitemap section-icon" /> Klassen
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Klassen für ein bestimmtes Schuljahr und einen Abschnitt anlegen.
        Beispieldatei: <code>klassen.csv</code>
      </p>
      <p class="section-desc">
        <strong>Import-Assistent:</strong> auch für <code>Klassen.dat</code>. Jahrgänge und Lehrkräfte müssen
        vorhanden sein; unbekannte Kürzel sind Fehler. Den Zielabschnitt wählen Sie vor dem Senden.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuljahr</code></td><td>Zahl</td><td>Vierstellig, z.&nbsp;B. <code>2025</code></td></tr>
          <tr><td><code>abschnitt</code></td><td>Zahl</td><td><code>1</code> (1. Halbjahr) oder <code>2</code> (2. Halbjahr)</td></tr>
          <tr><td><code>kuerzel</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Klassenbezeichnung, z.&nbsp;B. <code>10a</code></td></tr>
          <tr><td><code>beschreibung</code></td><td>Text</td><td>Vollständige Beschreibung der Klasse</td></tr>
          <tr><td><code>jahrgang</code></td><td>Text</td><td>Jahrgangskürzel, z.&nbsp;B. <code>10</code></td></tr>
          <tr><td><code>parallelitaet</code></td><td>Text</td><td>Ein Buchstabe von A bis Z</td></tr>
          <tr><td><code>folgeklasse</code></td><td>Text</td><td>Wird nicht übertragen</td></tr>
          <tr><td><code>vorgaengerklasse</code></td><td>Text</td><td>Wird nicht übertragen</td></tr>
          <tr><td><code>sortierung</code></td><td>Zahl</td><td>Ganze Zahl ab 0</td></tr>
          <tr><td><code>teilstandort</code></td><td>Text</td><td>Genau ein Zeichen; muss in SVWS vorhanden sein</td></tr>
          <tr><td><code>noteneingabeGesperrt</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code></td></tr>
          <tr><td><code>verwendungAnkreuzkompetenzen</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code></td></tr>
          <tr><td><code>pruefungsordnung</code></td><td>Text</td><td>Wird nicht übertragen</td></tr>
          <tr><td><code>beginnSommersemester</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code></td></tr>
          <tr><td><code>klassenlehrer</code></td><td>Text</td><td>Kürzel der Klassenlehrkraft</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Fächer ─────────────────────────────────────────────────────────── -->
    <div id="faecher" class="format-section">
      <h3>
        <i class="pi pi-book section-icon" /> Fächer
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Fächerkatalog anlegen oder aktualisieren.
        Beispieldatei: <code>faecher.csv</code>
      </p>
      <p class="section-desc">
        <strong>Import-Assistent:</strong> legt neue Fächer an, auch aus <code>Faecher.dat</code>. Dort ist neben
        Kürzel und Bezeichnung das Statistik-Kürzel Pflicht. Kürzel und Bezeichnung müssen eindeutig sein.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>kuerzel</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Fachkürzel, z.&nbsp;B. <code>D</code>, <code>M</code>, <code>E</code></td></tr>
          <tr><td><code>kuerzelStatistik</code></td><td>Text</td><td>Amtliches Statistikkürzel</td></tr>
          <tr><td><code>bezeichnung</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Vollständige Fachbezeichnung</td></tr>
          <tr><td><code>bezeichnungZeugnis</code></td><td>Text</td><td>Bezeichnung für das Zeugnis</td></tr>
          <tr><td><code>bezeichnungUeberweisungszeugnis</code></td><td>Text</td><td>Bezeichnung für das Überweisungszeugnis</td></tr>
          <tr><td><code>sortierung</code></td><td>Zahl</td><td>Anzeigereihenfolge</td></tr>
          <tr><td><code>istSichtbar</code></td><td>Boolean</td><td>Standard: <code>true</code></td></tr>
          <tr><td><code>aufZeugnis</code></td><td>Boolean</td><td>Erscheint auf dem Zeugnis</td></tr>
          <tr><td><code>istFremdsprache</code></td><td>Boolean</td><td></td></tr>
          <tr><td><code>aufgabenfeld</code></td><td>Text</td><td>Aufgabenfeld in der Oberstufe</td></tr>
          <tr><td><code>bilingualeSprache</code></td><td>Text</td><td>Sprache bei bilingualem Fach</td></tr>
          <tr><td><code>istOberstufenFach</code></td><td>Boolean</td><td></td></tr>
          <tr><td><code>istPruefungsordnungsRelevant</code></td><td>Boolean</td><td></td></tr>
          <tr><td><code>istMoeglichAlsNeueFremdspracheInSekII</code></td><td>Boolean</td><td></td></tr>
          <tr><td><code>istNachpruefungErlaubt</code></td><td>Boolean</td><td></td></tr>
          <tr><td><code>istSchriftlichZK</code></td><td>Boolean</td><td>Schriftlich im Zentralabitur</td></tr>
          <tr><td><code>istSchriftlichBA</code></td><td>Boolean</td><td>Schriftlich bei Besonderer Abiturprüfung</td></tr>
          <tr><td><code>istFHRFach</code></td><td>Boolean</td><td>Fachholschulreife-Fach</td></tr>
          <tr><td><code>holeAusAltenLernabschnitten</code></td><td>Boolean</td><td>Noten aus Vorjahr übernehmen</td></tr>
          <tr><td><code>maxZeichenInFachbemerkungen</code></td><td>Zahl</td><td>Zeichenbegrenzung für Fachbemerkungen</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Jahrgänge ─────────────────────────────────────────────────────── -->
    <div id="jahrgaenge" class="format-section">
      <h3>
        <i class="pi pi-calendar section-icon" /> Jahrgänge
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Jahrgangsstufen anlegen.
        Beispieldatei: <code>jahrgaenge.csv</code>
      </p>
      <p class="section-desc">
        <strong>Import-Assistent:</strong> auch für <code>Jahrgaenge.dat</code>. Pflicht sind Kürzel und
        Statistik-Kürzel; eine fehlende Bezeichnung wird aus dem ASD-Katalog eingetragen.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>kuerzel</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>z.&nbsp;B. <code>05</code>, <code>EF</code>, <code>Q1</code></td></tr>
          <tr><td><code>kurzbezeichnung</code></td><td>Text</td><td>Kurze Anzeigenbezeichnung, max. 2 Zeichen, z.&nbsp;B. <code>05</code></td></tr>
          <tr><td><code>kuerzelStatistik</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Kürzel des ASD-Jahrgangs aus dem Katalog, z.&nbsp;B. <code>05</code>, <code>EF</code></td></tr>
          <tr><td><code>bezeichnung</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Vollständige Bezeichnung, z.&nbsp;B. <code>Jahrgang 5</code></td></tr>
          <tr><td><code>sortierung</code></td><td>Zahl</td><td>Anzeigereihenfolge</td></tr>
          <tr><td><code>kuerzelSchulgliederung</code></td><td>Text</td><td>Kürzel der Schulgliederung aus dem Katalog, z.&nbsp;B. <code>***</code></td></tr>
          <tr><td><code>istSichtbar</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>; Standard: sichtbar</td></tr>
          <tr><td><code>anzahlRestabschnitte</code></td><td>Zahl</td><td>Verbleibende Schulabschnitte bis zum Abschluss (0–41)</td></tr>
          <tr><td><code>idBildungsstufe</code></td><td>Zahl</td><td>Interne ID der Bildungsstufe</td></tr>
          <tr><td><code>idFolgejahrgang</code></td><td>Zahl</td><td>Interne ID des Folgejahrgangs</td></tr>
          <tr><td><code>gueltigVon</code></td><td>Zahl</td><td>ID des ersten gültigen Schuljahresabschnitts</td></tr>
          <tr><td><code>gueltigBis</code></td><td>Zahl</td><td>ID des letzten gültigen Schuljahresabschnitts</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Betriebe ──────────────────────────────────────────────────────── -->
    <div id="betriebe" class="format-section">
      <h3>
        <i class="pi pi-building section-icon" /> Betriebe
        <span class="path-badge wizard">Wizard</span>
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Ausbildungsbetriebe anlegen. Trennzeichen: Komma <code>,</code>.
        Beispieldatei: <code>betriebe.csv</code>
      </p>
      <p class="section-desc">
        <strong>Import-Assistent:</strong> auch für <code>Adressen.dat</code>. PLZ und Ort müssen zusammen im
        Ortskatalog stehen, sonst ist die Zeile fehlerhaft. Ansprechpartner werden in der Kachel importiert.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>name</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Firmenname / Betriebsname</td></tr>
          <tr><td><code>nameZusatz</code></td><td>Text</td><td>Zusatz zum Firmennamen (z.&nbsp;B. Filialbezeichnung)</td></tr>
          <tr><td><code>branche</code></td><td>Text</td><td>Branchenbezeichnung</td></tr>
          <tr><td><code>plz</code></td><td>Text</td><td>Postleitzahl</td></tr>
          <tr><td><code>ort</code></td><td>Text</td><td>Ortsname</td></tr>
          <tr><td><code>strasse</code></td><td>Text</td><td>Straßenname</td></tr>
          <tr><td><code>hausnummer</code></td><td>Text</td><td>Hausnummer</td></tr>
          <tr><td><code>hausnummerZusatz</code></td><td>Text</td><td>Hausnummernzusatz, z.&nbsp;B. <code>a</code></td></tr>
          <tr><td><code>telefon1</code></td><td>Text</td><td>Haupttelefonnummer</td></tr>
          <tr><td><code>telefon2</code></td><td>Text</td><td>Zweite Telefonnummer</td></tr>
          <tr><td><code>fax</code></td><td>Text</td><td>Faxnummer</td></tr>
          <tr><td><code>email</code></td><td>E-Mail</td><td>Allgemeine Kontakt-E-Mail</td></tr>
          <tr><td><code>ausbildungsbetrieb</code></td><td>Boolean</td><td><code>ja</code> / <code>nein</code></td></tr>
          <tr><td><code>massnahmentraeger</code></td><td>Boolean</td><td><code>ja</code> / <code>nein</code></td></tr>
          <tr><td><code>belehrungNachISGErforderlich</code></td><td>Boolean</td><td>Belehrung nach Infektionsschutzgesetz erforderlich</td></tr>
          <tr><td><code>erweitertesFuehrungszeugnis</code></td><td>Boolean</td><td>Erweitertes Führungszeugnis erforderlich</td></tr>
          <tr><td><code>praktikumsplaetze</code></td><td>Boolean</td><td>Bietet Praktikumsplätze an</td></tr>
          <tr><td><code>bemerkungen</code></td><td>Text</td><td>Freitext-Bemerkungen</td></tr>
        </tbody>
      </table>

      <h4 class="subsection-title"><i class="pi pi-user section-icon-sm" /> Betriebe: Ansprechpartner</h4>
      <p class="section-desc">
        Ansprechpartner zu bestehenden Betrieben zuordnen.
        Beispieldatei: <code>ansprechpartner.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>betriebname</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Muss exakt mit dem Betriebsnamen übereinstimmen</td></tr>
          <tr><td><code>anrede</code></td><td>Text</td><td>z.&nbsp;B. <code>Herr</code>, <code>Frau</code></td></tr>
          <tr><td><code>name</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Nachname des Ansprechpartners</td></tr>
          <tr><td><code>rufname</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Vorname / Rufname</td></tr>
          <tr><td><code>telefon</code></td><td>Text</td><td>Direkte Telefonnummer</td></tr>
          <tr><td><code>email</code></td><td>E-Mail</td><td>Direkte E-Mail-Adresse</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Unterricht ─────────────────────────────────────────────────────── -->
    <div id="unterricht" class="format-section">
      <h3>
        <i class="pi pi-book section-icon" /> Unterricht
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Unterrichtsdaten in drei Varianten: Klassenunterricht, Kursunterricht und Schüler-Lernabschnitte.
      </p>

      <h4 class="subsection-title">Unterricht – Klassen</h4>
      <p class="section-desc">Beispieldatei: <code>unterricht-klassen.csv</code></p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuljahr</code></td><td>Zahl</td><td>z.&nbsp;B. <code>2025</code></td></tr>
          <tr><td><code>abschnitt</code></td><td>Zahl</td><td><code>1</code> oder <code>2</code></td></tr>
          <tr><td><code>klasse</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Klassenbezeichnung, z.&nbsp;B. <code>5a</code></td></tr>
          <tr><td><code>lehrerKuerzel</code></td><td>Text</td><td>Kürzel der unterrichtenden Lehrkraft</td></tr>
          <tr><td><code>kursart</code></td><td>Text</td><td>z.&nbsp;B. <code>PUK</code> (Pflichtunterricht Klasse)</td></tr>
          <tr><td><code>fach</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Fachkürzel, z.&nbsp;B. <code>D</code>, <code>M</code></td></tr>
          <tr><td><code>wochenstunden</code></td><td>Zahl</td><td>Stunden pro Woche</td></tr>
          <tr><td><code>aufszeugnis</code></td><td>Boolean</td><td>Erscheint auf dem Zeugnis; <code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>. Leer: beim Überschreiben unverändert, neu = ja</td></tr>
        </tbody>
      </table>

      <h4 class="subsection-title">Unterricht – Kurse</h4>
      <p class="section-desc">Beispieldatei: <code>unterricht-kurse.csv</code></p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>schuljahr</code></td><td>Zahl</td><td>z.&nbsp;B. <code>2025</code></td></tr>
          <tr><td><code>abschnitt</code></td><td>Zahl</td><td><code>1</code> oder <code>2</code></td></tr>
          <tr><td><code>kuerzel</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Kursbezeichnung, z.&nbsp;B. <code>ER-05</code></td></tr>
          <tr><td><code>lehrerkuerzel</code></td><td>Text</td><td>Kürzel der Kurslehrkraft</td></tr>
          <tr><td><code>kursart</code></td><td>Text</td><td>z.&nbsp;B. <code>PUT</code> (Pflichtunterricht für Teile von Klassen); <code>PUK</code> (Klassenverband) ist für Kurse nicht zulässig</td></tr>
          <tr><td><code>fach</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Fachkürzel</td></tr>
          <tr><td><code>jahrgaenge</code></td><td>Text</td><td>Kommagetrennte Jahrgangskürzel, z.&nbsp;B. <code>05,06</code></td></tr>
          <tr><td><code>zeugnisbezeichnung</code></td><td>Text</td><td>Bezeichnung auf dem Zeugnis</td></tr>
          <tr><td><code>wochenstunden</code></td><td>Zahl</td><td></td></tr>
          <tr><td><code>wochenstundenlehrkraft</code></td><td>Zahl</td><td>Angerechnete Stunden der Lehrkraft</td></tr>
          <tr><td><code>fortschreibungsart</code></td><td>Text</td><td>z.&nbsp;B. <code>komplett</code></td></tr>
          <tr><td><code>schienen</code></td><td>Text</td><td>Kursschienenbezeichnung</td></tr>
          <tr><td><code>istepochal</code></td><td>Boolean</td><td>Epochalunterricht; <code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>; leer = nein</td></tr>
        </tbody>
      </table>

      <h4 class="subsection-title">Unterricht – Schüler (Lernabschnitte)</h4>
      <p class="section-desc">Beispieldatei: <code>unterricht-schueler.csv</code></p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>nachname</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Zur Schüler-Identifikation</td></tr>
          <tr><td><code>vorname</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td></td></tr>
          <tr><td><code>geburtsdatum</code></td><td>Datum</td><td>Zur eindeutigen Zuordnung</td></tr>
          <tr><td><code>schuljahr</code></td><td>Zahl</td><td></td></tr>
          <tr><td><code>abschnitt</code></td><td>Zahl</td><td></td></tr>
          <tr><td><code>fach</code></td><td>Text</td><td>Fachkürzel</td></tr>
          <tr><td><code>fachlehrer</code></td><td>Text</td><td>Kürzel der Lehrkraft</td></tr>
          <tr><td><code>kurs</code></td><td>Text</td><td>Kurskürzel (leer bei Klassenunterricht)</td></tr>
          <tr><td><code>kursart</code></td><td>Text</td><td>Mit Kurs die Kursart des Kurses, z.&nbsp;B. <code>PUT</code></td></tr>
          <tr><td><code>jahrgaenge</code></td><td>Text</td><td></td></tr>
          <tr><td><code>note</code></td><td>Text</td><td>Note als Zahl oder Kürzel</td></tr>
          <tr><td><code>abiturfach</code></td><td>Text</td><td>Abiturfachnummer (1–4)</td></tr>
          <tr><td><code>wochenstd</code></td><td>Zahl</td><td>Wochenstunden</td></tr>
          <tr><td><code>fehlstd</code></td><td>Zahl</td><td>Fehlstunden gesamt</td></tr>
          <tr><td><code>unentschfehlstd</code></td><td>Zahl</td><td>Unentschuldigte Fehlstunden</td></tr>
          <tr><td><code>mahnung</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>; leer = nicht ändern</td></tr>
          <tr><td><code>mahndatum</code></td><td>Datum</td><td></td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Floskeln ──────────────────────────────────────────────────────── -->
    <div id="floskeln" class="format-section">
      <h3>
        <i class="pi pi-comment section-icon" /> Floskeln
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Textbausteine für Zeugnisse und Berichte.
        Beispieldatei: <code>floskeln.csv</code>
      </p>
      <p class="section-desc hint-box">
        <i class="pi pi-lightbulb" /> In Floskeltexten können Platzhalter verwendet werden:
        <code>$Vorname$</code>, <code>$Nachname$</code>, <code>&amp;Seine%Ihre&amp;</code> (Pronomen geschlechtsspezifisch).
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>kuerzel</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Eindeutiges Kürzel (z.&nbsp;B. <code>#2288</code>)</td></tr>
          <tr><td><code>floskeltext</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Vollständiger Floskeltext, Platzhalter möglich</td></tr>
          <tr><td><code>floskelgruppe</code></td><td>Text</td><td>Gruppenbezeichnung, z.&nbsp;B. <code>SFEM</code></td></tr>
          <tr><td><code>fach</code></td><td>Text</td><td>Fachkürzel (leer = fachübergreifend)</td></tr>
          <tr><td><code>niveau</code></td><td>Text</td><td>Niveau-Schlüssel</td></tr>
          <tr><td><code>jahrgang</code></td><td>Text</td><td>Jahrgangskürzel (leer = alle). Unbekannte Kürzel: Zeile wird nicht importiert</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Ankreuzkompetenzen ────────────────────────────────────────────── -->
    <div id="ankreuz" class="format-section">
      <h3>
        <i class="pi pi-check-square section-icon" /> Ankreuzkompetenzen
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Kompetenzaussagen für Ankreuzzeugnisse.
        Beispieldatei: <code>ankreuzkompetenzen.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>fach</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Fachkürzel, z.&nbsp;B. <code>D</code>, <code>ASV</code></td></tr>
          <tr><td><code>istasv</code></td><td>Boolean</td><td><code>true</code> für allgemeine Schul- und Sozialverhaltens-Aussagen</td></tr>
          <tr><td><code>schulgliederung</code></td><td>Text</td><td>Gilt nur für diese Schulgliederung (leer = alle)</td></tr>
          <tr><td><code>abschnitt</code></td><td>Zahl</td><td><code>0</code> = beide Abschnitte, <code>1</code> oder <code>2</code></td></tr>
          <tr><td><code>aktiv</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>; leer = ja</td></tr>
          <tr><td><code>jahrgaenge</code></td><td>Text</td><td>Kommagetrennte Jahrgangskürzel, z.&nbsp;B. <code>05,06</code></td></tr>
          <tr><td><code>sortierung</code></td><td>Zahl</td><td>Anzeigereihenfolge innerhalb der Gruppe</td></tr>
          <tr><td><code>sichtbar</code></td><td>Boolean</td><td><code>J</code>/<code>N</code>, <code>ja</code>/<code>nein</code>, <code>true</code>/<code>false</code>; leer = ja</td></tr>
          <tr><td><code>text</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Kompetenzaussage, z.&nbsp;B. „kann Texte lesen und verstehen"</td></tr>
        </tbody>
      </table>
    </div>

    <!-- ── Orte ───────────────────────────────────────────────────────────── -->
    <div id="orte" class="format-section">
      <h3>
        <i class="pi pi-map-marker section-icon" /> Orte (PLZ und Ortsname)
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Kachel „Orte und Ortsteile“, Reiter „Orte“. Legt Einträge im Ortskatalog an; Wohnorte von Schülern,
        Lehrkräften, Erziehern und Betrieben sowie Ortsteile verweisen auf diesen Katalog. Neue Orte werden
        dem Bundesland Nordrhein-Westfalen zugeordnet. Orte, die mit gleicher PLZ und gleichem Namen bereits
        in der Datenbank stehen, werden nicht erneut gesendet.
        Beispieldatei: <code>examples/orte/orte.csv</code>
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>plz</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Postleitzahl ohne Leerzeichen, z.&nbsp;B. <code>40210</code>. Alias: <code>postleitzahl</code></td></tr>
          <tr><td><code>ort</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Ortsname, höchstens 50 Zeichen, z.&nbsp;B. <code>Düsseldorf</code>. Alias: <code>ortsname</code>, <code>gemeinde</code></td></tr>
          <tr><td><code>kreis</code></td><td>Text</td><td>Kfz-Kennzeichen des Kreises, höchstens 3 Zeichen, z.&nbsp;B. <code>D</code>, <code>SU</code>, <code>HSK</code></td></tr>
        </tbody>
      </table>
      <p class="section-desc" style="margin-top: 0.75rem;">
        <i class="pi pi-info-circle" /> <strong>Alle Postleitzahlen in NRW:</strong> Entpacken Sie
        <code>examples/orte/DE.zip</code> (aktuelle Fassung: download.geonames.org/export/zip/DE.zip) und wählen Sie
        die enthaltene <code>DE.txt</code> direkt im Reiter „Orte“ aus. Die Anwendung erkennt das Format, übernimmt nur
        Orte in Nordrhein-Westfalen und jede Kombination aus PLZ und Ort nur einmal. Großkunden-Postleitzahlen von
        Ämtern, Banken und Firmen werden übersprungen. Die Daten stehen unter der Lizenz CC&nbsp;BY&nbsp;4.0
        (Quelle: geonames.org). Den Kreis setzt die Anwendung als Kfz-Kennzeichen aus dem Kreisschlüssel der Datei.
      </p>
    </div>

    <!-- ── Ortsteile ─────────────────────────────────────────────────────── -->
    <div id="ortsteile" class="format-section">
      <h3>
        <i class="pi pi-map-marker section-icon" /> Ortsteile (PLZ-Zuordnung)
        <span class="path-badge direct">Direktimport</span>
      </h3>
      <p class="section-desc">
        Kachel „Orte und Ortsteile“, Reiter „Ortsteile“. Der Ort muss im Ortskatalog vorhanden sein
        (siehe Orte). Zuordnung von Postleitzahlen zu Ortsteilen. Wird beim Schüler- und Lehrkräfte-Import
        genutzt, um die Ortsteilzuordnung automatisch zu befüllen.
        Beispieldateien: <code>plz-ort-ortsteil-do.csv</code> (Dortmund), <code>plz-ort-ortsteil-k.csv</code> (Köln), <code>plz-ort-ortsteile-d.csv</code> (Düsseldorf) u.&nbsp;a.
      </p>
      <table class="field-table">
        <thead>
          <tr><th>Spaltenname</th><th>Typ</th><th>Hinweis</th></tr>
        </thead>
        <tbody>
          <tr><td><code>plz</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Fünfstellige Postleitzahl, z.&nbsp;B. <code>40210</code></td></tr>
          <tr><td><code>ort</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Ortsname, z.&nbsp;B. <code>Düsseldorf</code></td></tr>
          <tr><td><code>ortsteil</code> <span class="required-badge">Pflicht</span></td><td>Text</td><td>Ortsteilname, z.&nbsp;B. <code>Friedrichstadt</code></td></tr>
        </tbody>
      </table>
      <p class="section-desc" style="margin-top: 0.75rem;">
        <i class="pi pi-info-circle" /> Fertige Ortsteildateien für NRW-Großstädte befinden sich im Verzeichnis
        <code>examples/ortsteile/</code>.
      </p>
    </div>

  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import Button from 'primevue/button'

const router = useRouter()

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<style scoped>
.help-view {
  max-width: 1000px;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  scroll-behavior: smooth;
}

/* ── Header ─────────────────────────────────────────────────────────────── */
.help-header {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.help-header h2 {
  margin: 0.5rem 0 0;
  font-size: 1.5rem;
}

.subtitle {
  margin: 0;
  color: var(--p-text-muted-color);
}

/* ── TOC Navigation ──────────────────────────────────────────────────────── */
.toc-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding: 0.75rem 1rem;
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
}

.toc-nav button {
  display: inline-block;
  padding: 0.2rem 0.7rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--p-primary-color);
  background: color-mix(in srgb, var(--p-primary-color) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--p-primary-color) 20%, transparent);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.toc-nav button:hover {
  background: color-mix(in srgb, var(--p-primary-color) 18%, transparent);
  border-color: color-mix(in srgb, var(--p-primary-color) 40%, transparent);
}

/* ── Section Layout ──────────────────────────────────────────────────────── */
.format-section {
  scroll-margin-top: 1rem;
}

.format-section h3 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 1.1rem;
  margin: 0 0 0.4rem;
}

.section-icon {
  color: var(--p-primary-color);
  font-size: 1.1rem;
}

.section-icon-sm {
  color: var(--p-primary-color);
  font-size: 0.9rem;
}

.section-desc {
  margin: 0 0 1rem;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.subsection-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.95rem;
  font-weight: 600;
  margin: 1.5rem 0 0.4rem;
  color: var(--p-text-color);
}

/* ── Path Badges ────────────────────────────────────────────────────────── */
.path-badge {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 600;
  border-radius: 4px;
  padding: 0.1rem 0.5rem;
  vertical-align: middle;
}

.path-badge.wizard {
  color: #6366f1;
  background: #eef2ff;
  border: 1px solid #c7d2fe;
}

.path-badge.direct {
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.dark .path-badge.wizard {
  color: #a5b4fc;
  background: rgba(99, 102, 241, 0.15);
  border-color: rgba(99, 102, 241, 0.3);
}

.dark .path-badge.direct {
  color: #86efac;
  background: rgba(22, 163, 74, 0.15);
  border-color: rgba(22, 163, 74, 0.3);
}

/* ── Required Badge ─────────────────────────────────────────────────────── */
.required-badge {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--p-primary-700);
  background: var(--p-primary-50);
  border: 1px solid var(--p-primary-200);
  border-radius: 4px;
  padding: 0.05rem 0.4rem;
  vertical-align: middle;
  margin-left: 0.25rem;
}

.dark .required-badge {
  color: var(--p-primary-300);
  background: color-mix(in srgb, var(--p-primary-color) 15%, transparent);
  border-color: var(--p-primary-700);
}

/* ── Importwege ──────────────────────────────────────────────────────────── */
.path-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

.path-card {
  padding: 1.25rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
  background: var(--p-content-background);
  font-size: 0.875rem;
}

.path-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.path-icon {
  font-size: 1.2rem;
  color: var(--p-primary-color);
}

.path-card p {
  margin: 0 0 0.5rem;
  color: var(--p-text-muted-color);
  line-height: 1.55;
}

.path-supports {
  font-size: 0.82rem;
  color: var(--p-text-color) !important;
  font-weight: 500;
}

.path-route code {
  font-size: 0.78rem;
}

/* ── Field Table ─────────────────────────────────────────────────────────── */
.field-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.field-table th,
.field-table td {
  padding: 0.5rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--p-content-border-color);
}

.field-table th {
  font-weight: 600;
  color: var(--p-text-muted-color);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  background: var(--app-surface-subtle);
}

.field-table tbody tr:hover {
  background: var(--p-content-hover-background);
}

.field-table code {
  padding: 0.1rem 0.35rem;
  background: var(--app-surface-subtle);
  border-radius: 3px;
  font-family: monospace;
  font-size: 0.82rem;
  color: var(--p-primary-color);
}

/* Category rows in field tables */
.cat-row td {
  background: var(--app-surface-subtle);
  font-weight: 600;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--p-text-muted-color);
  padding: 0.35rem 0.75rem;
}

/* ── Notes Grid ─────────────────────────────────────────────────────────── */
.notes-section h3 {
  margin-bottom: 1rem;
}

.notes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.note-card {
  padding: 1rem 1.25rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
  background: var(--p-content-background);
  font-size: 0.875rem;
}

.note-card strong {
  display: block;
  margin-bottom: 0.4rem;
  font-size: 0.9rem;
}

.note-card p {
  margin: 0;
  color: var(--p-text-muted-color);
  line-height: 1.5;
}

.note-card code {
  padding: 0.1rem 0.3rem;
  background: var(--app-surface-subtle);
  border-radius: 3px;
  font-family: monospace;
  font-size: 0.82rem;
  color: var(--p-primary-color);
}

/* ── Hint Box ───────────────────────────────────────────────────────────── */
.hint-box {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.6rem 0.9rem;
  background: color-mix(in srgb, var(--p-primary-color) 6%, transparent);
  border: 1px solid color-mix(in srgb, var(--p-primary-color) 20%, transparent);
  border-radius: 6px;
  color: var(--p-text-color) !important;
}

.hint-box .pi {
  color: var(--p-primary-color);
  flex-shrink: 0;
  margin-top: 0.1rem;
}
</style>
