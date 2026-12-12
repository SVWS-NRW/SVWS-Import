<template>
  <div class="export-view" :class="{ 'export-detail': activeTile }">
    <!-- Übersicht: Kacheln -->
    <template v-if="!activeTile">
      <h2>Daten exportieren</h2>
      <p class="subtitle">Wähle einen Datentyp, stelle die gewünschten Felder zusammen und exportiere als CSV oder JSON.</p>

      <div class="export-cards">
        <div
          v-for="tile in TILES"
          :key="tile.id"
          class="export-card"
          :class="{ 'coming-soon': tile.comingSoon }"
          :title="tile.comingSoon ? 'Noch nicht verfügbar' : tile.description"
          @click="!tile.comingSoon && router.push({ name: 'export', params: { tile: tile.id } })"
        >
          <i :class="[tile.icon, 'card-icon']" />
          <strong>{{ tile.label }}</strong>
          <span v-if="tile.comingSoon" class="coming-soon-badge">In Vorbereitung</span>
        </div>
      </div>
    </template>

    <!-- Exportseite der gewählten Kachel -->
    <template v-else>
      <div class="table-header">
        <div class="header-left">
          <Button
            icon="pi pi-arrow-left"
            text
            rounded
            @click="router.push({ name: 'export' })"
            aria-label="Zurück"
          />
          <h2>{{ activeTile.label }} exportieren</h2>
        </div>
      </div>

      <!-- Gespeicherte Feldauswahl (nicht für Kacheln mit eigenem Bereich) -->
      <ExportMaskenLeiste
        v-if="!hatEigenenExportBereich"
        :key="activeTile.id"
        :exportArt="activeTile.id"
        :felder="selectedFields"
        :format="format"
        :verfuegbareFelder="verfuegbareFelder"
        @anwenden="wendeMaskeAn"
      />

      <!-- Format + Aktionen (nicht für Kacheln mit eigenem Bereich) -->
      <div v-if="!hatEigenenExportBereich" class="config-section">
        <h3 class="section-title">Format</h3>
        <div class="format-row">
          <label class="format-option">
            <RadioButton v-model="format" inputId="fmt-csv" value="csv" />
            <i class="pi pi-file" />
            <span>CSV</span>
          </label>
          <label class="format-option">
            <RadioButton v-model="format" inputId="fmt-json" value="json" />
            <i class="pi pi-code" />
            <span>JSON</span>
          </label>
          <div class="format-actions">
            <Button
              :label="loadBtnLabel"
              :icon="istSchuelerAuswahlTile ? 'pi pi-file-export' : 'pi pi-refresh'"
              size="small"
              :loading="loading"
              :disabled="selectedFields.length === 0 || (istSchuelerAuswahlTile && schuelerAuswahl.length === 0) || (selectedTile === 'lehrer' && lehrerListe.length === 0) || (selectedTile === 'betriebe' && betriebeListe.length === 0)"
              @click="loadData"
            />
            <Button
              v-if="data.length > 0 && !istSchuelerAuswahlTile && selectedTile !== 'lehrer' && selectedTile !== 'betriebe'"
              label="Exportieren"
              icon="pi pi-file-export"
              size="small"
              :disabled="selectedFields.length === 0"
              @click="doExport"
            />
          </div>
        </div>
        <div v-if="exportProgress > 0" class="export-progress">
          <span class="progress-text">Lade {{ exportDone }} / {{ exportTotal }} {{ selectedTile === 'lehrer' ? 'Lehrerstammdaten' : selectedTile === 'erzieher' ? 'Erzieherdaten' : 'Schülerdaten' }}…</span>
          <ProgressBar :value="Math.round(exportProgress * 100)" style="height: 6px; flex: 1" />
        </div>
      </div>

      <!-- Felder wählen (nicht für Kacheln mit eigenem Bereich) -->
      <div v-if="!hatEigenenExportBereich" class="config-section">
        <div class="section-header">
          <h3 class="section-title">Felder auswählen</h3>
          <div class="section-actions">
            <Button label="Alle" size="small" severity="secondary" text @click="selectAll" />
            <Button label="Keine" size="small" severity="secondary" text @click="selectNone" />
          </div>
        </div>
        <template v-if="hasSections">
          <div v-for="(sectionGroups, sectionName) in groupedBySections" :key="sectionName" class="field-section">
            <div class="field-section-header">{{ sectionName }}</div>
            <div class="groups-grid">
              <div v-for="(groupFields, groupName) in sectionGroups" :key="groupName" class="field-group-card">
                <div class="field-group-card-header">{{ groupName }}</div>
                <div class="field-list">
                  <label v-for="field in groupFields" :key="field.key" class="field-label">
                    <Checkbox v-model="selectedFields" :value="field.key" />
                    <span>{{ field.label }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </template>
        <template v-else-if="hasFieldGroups">
          <div class="groups-grid">
            <div v-for="(groupFields, groupName) in groupedActiveTileFields" :key="groupName" class="field-group-card">
              <div class="field-group-card-header">{{ groupName }}</div>
              <div class="field-list">
                <label v-for="field in groupFields" :key="field.key" class="field-label">
                  <Checkbox v-model="selectedFields" :value="field.key" />
                  <span>{{ field.label }}</span>
                </label>
              </div>
            </div>
          </div>
        </template>
        <div v-else class="groups-grid">
          <label v-for="field in activeTile.fields" :key="field.key" class="field-label">
            <Checkbox v-model="selectedFields" :value="field.key" />
            <span>{{ field.label }}</span>
          </label>
        </div>
      </div>

      <Message v-if="loadError" severity="error" :closable="true" @close="loadError = ''">
        {{ loadError }}
      </Message>
      <Message v-if="exportInfo" severity="info" :closable="true" @close="exportInfo = ''">
        {{ exportInfo }}
      </Message>

      <!-- Schülerliste (automatisch bei Schülerdaten- und Erzieherdaten-Kachel) -->
      <div v-if="istSchuelerAuswahlTile" class="config-section">
        <div class="section-header">
          <h3 class="section-title">
            Schülerliste
            <span v-if="schuelerAuswahl.length > 0" class="count-badge">
              {{ filteredSchueler.length }} von {{ schuelerAuswahl.length }}
              <template v-if="selectedSchueler.length > 0"> · {{ selectedSchueler.length }} ausgewählt</template>
            </span>
          </h3>
          <div class="section-actions">
            <InputText
              v-model="schuelerNameSearch"
              placeholder="Name suchen…"
              size="small"
              class="schueler-name-search"
            />
            <Select
              v-if="schuleStore.loaded"
              v-model="selectedAbschnittId"
              :options="schuleStore.abschnitteOptions"
              optionLabel="label"
              optionValue="id"
              placeholder="Abschnitt wählen"
              size="small"
              style="width: 190px"
            />
            <InputNumber
              v-else
              v-model="selectedAbschnittId"
              :min="1"
              placeholder="Abschnitt-ID"
              size="small"
              style="width: 120px"
            />
            <MultiSelect
              v-model="jahrgangFilter"
              :options="jahrgaengeOptions"
              placeholder="Jahrgang"
              size="small"
              style="width: 135px"
            />
            <MultiSelect
              v-model="klasseFilter"
              :options="klassenOptions"
              placeholder="Klasse"
              size="small"
              style="width: 135px"
            />
            <MultiSelect
              v-model="statusFilter"
              :options="SCHUELER_STATUS_OPTIONS"
              optionLabel="label"
              optionValue="value"
              placeholder="Status"
              size="small"
              style="width: 135px"
            />
            <Button
              icon="pi pi-refresh"
              severity="secondary"
              text
              size="small"
              :loading="listLoading"
              :disabled="selectedAbschnittId === null"
              v-tooltip.top="'Schülerliste neu laden'"
              @click="reloadAuswahlliste"
            />
          </div>
        </div>
        <div v-if="listLoading" class="list-empty">
          <i class="pi pi-spin pi-spinner" />
          <span>Schüler werden geladen…</span>
        </div>
        <div v-else-if="listError" class="list-error">
          <i class="pi pi-exclamation-triangle" />
          <span>{{ listError }}</span>
        </div>
        <DataTable
          v-else
          v-model:selection="selectedSchueler"
          :value="filteredSchueler"
          dataKey="id"
          paginator
          :rows="50"
          :rowsPerPageOptions="[25, 50, 100, 200]"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="{first}–{last} von {totalRecords}"
          size="small"
          sortMode="single"
          class="compact-table"
        >
          <Column selectionMode="multiple" style="width: 3rem; flex: none" />
          <Column field="nachname" header="Nachname" sortable style="min-width: 140px" />
          <Column field="vorname" header="Vorname" sortable style="min-width: 120px" />
          <Column field="klasse" header="Klasse" sortable style="min-width: 90px" />
          <Column field="jahrgang" header="Jahrgang" sortable style="min-width: 100px" />
          <Column header="Status" sortField="status" sortable style="min-width: 110px">
            <template #body="{ data: row }">
              <span :class="['status-badge', `status-${row.status}`]">
                {{ statusLabel(row.status) }}
              </span>
            </template>
          </Column>
          <template #empty>
            <span style="color: var(--p-text-muted-color); font-size: 0.875rem;">
              Keine Schüler für den gewählten Status.
            </span>
          </template>
        </DataTable>
      </div>

      <!-- Zeugnisdruck -->
      <ZeugnisdruckBereich v-if="selectedTile === 'zeugnisdruck'" class="config-section" />

      <!-- Klassen -->
      <KlassenExportBereich v-if="selectedTile === 'klassen'" class="config-section" />

      <!-- Kataloge -->
      <div v-if="selectedTile === 'kataloge'" class="config-section">
        <div class="section-header">
          <h3 class="section-title">
            Kataloge auswählen
            <span class="count-badge">{{ selectedKataloge.length }} von {{ KATALOGE.length }}</span>
          </h3>
          <div class="section-actions">
            <Button label="Alle" size="small" severity="secondary" text @click="selectedKataloge = KATALOGE.map(k => k.id)" />
            <Button label="Keine" size="small" severity="secondary" text @click="selectedKataloge = []" />
          </div>
        </div>
        <p class="katalog-hint">
          Jeder Katalog wird als eigene JSON-Datei heruntergeladen — unverändert, so wie der SVWS-Server ihn liefert.
        </p>
        <div class="katalog-grid">
          <label v-for="k in KATALOGE" :key="k.id" class="field-label">
            <Checkbox v-model="selectedKataloge" :value="k.id" />
            <span>{{ k.label }}</span>
          </label>
        </div>

        <div v-if="selectedKataloge.some(id => KATALOGE.find(k => k.id === id)?.jeAbschnitt)" class="lernplattform-row">
          <label class="lernplattform-label">Schuljahresabschnitt (Abteilungen)</label>
          <Select
            v-if="schuleStore.loaded"
            v-model="selectedAbschnittId"
            :options="schuleStore.abschnitteOptions"
            optionLabel="label"
            optionValue="id"
            placeholder="Abschnitt wählen"
            size="small"
            style="width: 240px"
          />
          <InputNumber
            v-else
            v-model="selectedAbschnittId"
            :min="1"
            placeholder="Abschnitt-ID"
            size="small"
            style="width: 140px"
          />
        </div>

        <div class="lernplattform-row">
          <Button
            :label="selectedKataloge.length === 1 ? '1 Katalog als JSON exportieren' : `${selectedKataloge.length} Kataloge als JSON exportieren`"
            icon="pi pi-download"
            size="small"
            :loading="katalogLoading"
            :disabled="selectedKataloge.length === 0"
            @click="doKatalogExport"
          />
          <span v-if="katalogLoading && katalogAktuell" class="progress-text">Lade {{ katalogAktuell }}…</span>
        </div>

        <Message v-if="katalogErfolg" severity="success" :closable="true" @close="katalogErfolg = ''">
          {{ katalogErfolg }}
        </Message>
        <Message v-if="katalogFehler.length > 0" severity="error" :closable="true" @close="katalogFehler = []">
          Nicht exportiert:
          <ul class="katalog-fehler">
            <li v-for="f in katalogFehler" :key="f">{{ f }}</li>
          </ul>
        </Message>
      </div>

      <!-- SVWS-Server -->
      <div v-if="selectedTile === 'svws-server'" class="config-section">
        <h3 class="section-title">
          Dateien des SVWS-Servers
          <span v-if="serverVersion" class="count-badge">Version {{ serverVersion }}</span>
        </h3>
        <div class="server-dateien">
          <div v-for="d in SERVER_DATEIEN" :key="d.id" class="server-datei">
            <i class="pi pi-file server-datei-icon" />
            <div class="server-datei-text">
              <strong>{{ d.label }}</strong>
              <span>{{ d.beschreibung }}</span>
            </div>
            <Button
              label="Herunterladen"
              icon="pi pi-download"
              size="small"
              :loading="serverLaedt === d.id"
              :disabled="serverLaedt !== null"
              @click="doServerDownload(d)"
            />
          </div>
        </div>
        <Message v-if="serverFehler" severity="error" :closable="true" @close="serverFehler = ''">
          {{ serverFehler }}
        </Message>
      </div>

      <!-- Lernplattformen -->
      <div v-if="selectedTile === 'lernplattformen'" class="config-section">
        <h3 class="section-title">Lernplattform exportieren</h3>

        <div class="lernplattform-config">
          <!-- Abschnitt -->
          <div class="lernplattform-row">
            <label class="lernplattform-label">Schuljahresabschnitt</label>
            <Select
              v-if="schuleStore.loaded"
              v-model="lpAbschnittId"
              :options="schuleStore.abschnitteOptions"
              optionLabel="label"
              optionValue="id"
              placeholder="Abschnitt wählen"
              size="small"
              style="width: 240px"
            />
            <InputNumber
              v-else
              v-model="lpAbschnittId"
              :min="1"
              placeholder="Abschnitt-ID"
              size="small"
              style="width: 140px"
            />
          </div>

          <!-- Lernplattform -->
          <div class="lernplattform-row">
            <label class="lernplattform-label">Lernplattform</label>
            <div class="lernplattform-select-row">
              <Select
                v-model="lpSelectedId"
                :options="lpListe"
                optionLabel="bezeichnung"
                optionValue="id"
                placeholder="Lernplattform wählen"
                size="small"
                style="width: 300px"
                :loading="lpListLoading"
                :disabled="lpListe.length === 0"
              />
              <Button
                icon="pi pi-refresh"
                severity="secondary"
                text
                size="small"
                :loading="lpListLoading"
                v-tooltip.top="'Lernplattformen neu laden'"
                @click="reloadLernplattformen"
              />
            </div>
            <span v-if="lpListError" class="list-error"><i class="pi pi-exclamation-triangle" /> {{ lpListError }}</span>
          </div>

          <!-- Format -->
          <div class="lernplattform-row">
            <label class="lernplattform-label">Format</label>
            <div class="lp-format-options">
              <label class="format-option">
                <RadioButton v-model="lpFormat" inputId="lp-fmt-json" value="json" />
                <i class="pi pi-code" />
                <span>JSON</span>
              </label>
              <label class="format-option">
                <RadioButton v-model="lpFormat" inputId="lp-fmt-gzip" value="gzip" />
                <i class="pi pi-file-export" />
                <span>GZIP (komprimiert)</span>
              </label>
            </div>
          </div>

          <!-- Export-Button -->
          <div class="lernplattform-row">
            <Button
              label="Exportieren"
              icon="pi pi-download"
              size="small"
              :loading="lpLoading"
              :disabled="lpSelectedId === null || lpAbschnittId === null"
              @click="doLernplattformExport"
            />
          </div>

          <Message v-if="lpError" severity="error" :closable="true" @close="lpError = ''">
            {{ lpError }}
          </Message>
        </div>
      </div>

      <!-- Lehrerliste -->
      <div v-if="selectedTile === 'lehrer'" class="config-section">
        <div class="section-header">
          <h3 class="section-title">
            Lehrerliste
            <span v-if="lehrerListe.length > 0" class="count-badge">
              {{ filteredLehrer.length }} von {{ lehrerListe.length }}
              <template v-if="selectedLehrer.length > 0"> · {{ selectedLehrer.length }} ausgewählt</template>
            </span>
          </h3>
          <div class="section-actions">
            <InputText
              v-model="lehrerNameSearch"
              placeholder="Name suchen…"
              class="schueler-name-search"
            />
            <MultiSelect
              v-model="lehrerSichtbarFilter"
              :options="LEHRER_SICHTBAR_OPTIONS"
              optionLabel="label"
              optionValue="value"
              placeholder="Sichtbarkeit"
              size="small"
              style="width: 160px"
            />
            <MultiSelect
              v-model="lehrerPersonalTypFilter"
              :options="LEHRER_PERSONALTYP_OPTIONS"
              optionLabel="label"
              optionValue="value"
              placeholder="Personaltyp"
              size="small"
              style="width: 160px"
            />
            <Button
              icon="pi pi-refresh"
              severity="secondary"
              text
              size="small"
              :loading="lehrerListLoading"
              v-tooltip.top="'Lehrerliste neu laden'"
              @click="reloadLehrerListe"
            />
          </div>
        </div>
        <div v-if="lehrerListLoading" class="list-empty">
          <i class="pi pi-spin pi-spinner" />
          <span>Lehrkräfte werden geladen…</span>
        </div>
        <div v-else-if="lehrerListError" class="list-error">
          <i class="pi pi-exclamation-triangle" />
          <span>{{ lehrerListError }}</span>
        </div>
        <DataTable
          v-else
          v-model:selection="selectedLehrer"
          :value="filteredLehrer"
          dataKey="id"
          paginator
          :rows="50"
          :rowsPerPageOptions="[25, 50, 100, 200]"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="{first}–{last} von {totalRecords}"
          size="small"
          sortMode="single"
          class="compact-table"
          :pt="{ root: { style: '--p-datatable-header-cell-background: color-mix(in srgb, var(--p-primary-color) 18%, var(--p-content-background))' } }"
        >
          <Column selectionMode="multiple" style="width: 3rem; flex: none" />
          <Column field="kuerzel"  header="Kürzel"   sortable style="min-width: 80px" />
          <Column field="nachname" header="Nachname" sortable style="min-width: 140px" />
          <Column field="vorname"  header="Vorname"  sortable style="min-width: 120px" />
          <Column header="Personaltyp" sortField="personTyp" sortable style="min-width: 160px">
            <template #body="{ data: row }">
              <span :class="['status-badge', `ptyp-${row.personTyp}`]">
                {{ lehrerPersonalTypLabel(row.personTyp as string) }}
              </span>
            </template>
          </Column>
          <Column header="Sichtbar" sortField="istSichtbar" sortable style="min-width: 110px">
            <template #body="{ data: row }">
              <span :class="['status-badge', row.istSichtbar ? 'sichtbar-ja' : 'sichtbar-nein']">
                {{ row.istSichtbar ? 'Sichtbar' : 'Versteckt' }}
              </span>
            </template>
          </Column>
          <template #empty>
            <span style="color: var(--p-text-muted-color); font-size: 0.875rem;">
              Keine Lehrkräfte für den gewählten Filter.
            </span>
          </template>
        </DataTable>
      </div>

      <!-- Betriebsliste -->
      <div v-if="selectedTile === 'betriebe'" class="config-section">
        <div class="section-header">
          <h3 class="section-title">
            Betriebsliste
            <span v-if="betriebeListe.length > 0" class="count-badge">
              {{ filteredBetriebe.length }} von {{ betriebeListe.length }}
              <template v-if="selectedBetriebe.length > 0"> · {{ selectedBetriebe.length }} ausgewählt</template>
            </span>
          </h3>
          <div class="section-actions">
            <InputText
              v-model="betriebeNameSearch"
              placeholder="Name / Ort suchen…"
              size="small"
              class="schueler-name-search"
            />
            <MultiSelect
              v-model="betriebeSichtbarFilter"
              :options="LEHRER_SICHTBAR_OPTIONS"
              optionLabel="label"
              optionValue="value"
              placeholder="Sichtbarkeit"
              size="small"
              style="width: 150px"
            />
            <Button
              icon="pi pi-refresh"
              severity="secondary"
              text
              size="small"
              :loading="betriebeListLoading"
              v-tooltip.top="'Betriebsliste neu laden'"
              @click="reloadBetriebeListe"
            />
          </div>
        </div>
        <div v-if="betriebeListLoading" class="list-empty">
          <i class="pi pi-spin pi-spinner" />
          <span>Betriebe werden geladen…</span>
        </div>
        <div v-else-if="betriebeListError" class="list-error">
          <i class="pi pi-exclamation-triangle" />
          <span>{{ betriebeListError }}</span>
        </div>
        <DataTable
          v-else
          v-model:selection="selectedBetriebe"
          :value="filteredBetriebe"
          dataKey="id"
          paginator
          :rows="50"
          :rowsPerPageOptions="[25, 50, 100, 200]"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="{first}–{last} von {totalRecords}"
          size="small"
          sortMode="single"
          class="compact-table"
        >
          <Column selectionMode="multiple" style="width: 3rem; flex: none" />
          <Column field="id"      header="ID"      sortable style="width: 80px" />
          <Column field="name"    header="Name"    sortable style="min-width: 200px" />
          <Column field="branche" header="Branche" sortable style="min-width: 140px" />
          <Column field="ort"     header="Ort"     sortable style="min-width: 140px" />
          <Column header="Sichtbar" sortField="istSichtbar" sortable style="min-width: 110px">
            <template #body="{ data: row }">
              <span :class="['status-badge', row.istSichtbar ? 'sichtbar-ja' : 'sichtbar-nein']">
                {{ row.istSichtbar ? 'Sichtbar' : 'Versteckt' }}
              </span>
            </template>
          </Column>
          <template #empty>
            <span style="color: var(--p-text-muted-color); font-size: 0.875rem;">
              Keine Betriebe für den gewählten Filter.
            </span>
          </template>
        </DataTable>
      </div>

    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TooltipDirective from 'primevue/tooltip'
import Button from 'primevue/button'

const vTooltip = TooltipDirective
import Checkbox from 'primevue/checkbox'
import RadioButton from 'primevue/radiobutton'
import ProgressBar from 'primevue/progressbar'
import MultiSelect from 'primevue/multiselect'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { fetchForExport, fetchSchuelerAuswahlliste, enrichSchueler, enrichRecords, fetchOrteById, fetchReligionenById, fetchSchulenById, fetchJahrgaengeById, fetchEinschulungsartenById, fetchUebergangsempfehlungenById, fetchKindergartenbesuchsdauerById, fetchKindergartenById, fetchLernplattformen, downloadLernplattformExport, fetchErzieherFuerSchueler, fetchErzieherartenById, fetchOrtsteileById, fetchBetriebe, fetchBetriebsartenById, fetchKatalog, fetchServerVersion, fetchServerDatei, type SchuelerAuswahl, type LernplattformEintrag } from '@/services/svwsService'
import type { OrtKatalogEintrag, ReligionKatalogEintrag } from '@/models/ImportSchema'
import { fetchNationalitaetenIso3ById, fetchHerkunftKataloge } from '@/services/katalogService'
import { herkunftKuerzelById, type HerkunftKataloge } from '@/models/Herkunft'
import { gruppiereErzieherEintraege, type ErzieherStammdaten } from '@/models/SchuelerErzieher'
import type { BetriebDetails } from '@/models/Betriebe'
import { exportAsCsv, exportAsJson, exportRawJson, downloadBlob } from '@/utils/exportUtils'
import ExportMaskenLeiste from '@/components/export/ExportMaskenLeiste.vue'
import ZeugnisdruckBereich from '@/components/export/ZeugnisdruckBereich.vue'
import KlassenExportBereich from '@/components/export/KlassenExportBereich.vue'
import type { ExportFormat } from '@/models/ExportMaske'
import { useSchuleStore } from '@/stores/schule'
import { useAuthStore } from '@/stores/auth'

interface FieldDef { key: string; label: string; group?: string; section?: string }

interface SubEndpoint {
  path: (id: number) => string
  fieldKeys: string[]
}

interface ExportTile {
  id: string
  label: string
  description: string
  icon: string
  comingSoon?: boolean
  endpoint?: string        // Bulk-Endpunkt (z.B. Lehrer)
  subEndpoints?: SubEndpoint[]  // Per-Datensatz-Endpunkte (z.B. Schüler)
  fields?: FieldDef[]
}

const TILES: ExportTile[] = [
  {
    id: 'schueler',
    label: 'Schülerdaten',
    description: 'Schülerinnen und Schüler exportieren',
    icon: 'pi pi-users',
    subEndpoints: [
      {
        path: id => `/schueler/${id}/stammdaten`,
        fieldKeys: [
          'nachname', 'vorname', 'alleVornamen', 'geschlecht', 'geburtsdatum', 'geburtsort', 'geburtsname',
          'status', 'anmeldedatum', 'aufnahmedatum', 'beginnBildungsgang', 'dauerBildungsgang', 'beruf',
          'externeSchulNr', 'idSchuelerausweis', 'fahrschuelerArtID', 'haltestelleID',
          'istVolljaehrig', 'istSchulpflichtErfuellt', 'istBerufsschulpflichtErfuellt',
          'hatMasernimpfnachweis', 'keineAuskunftAnDritte', 'erhaeltSchuelerBAFOEG', 'erhaeltMeisterBAFOEG',
          'istDuplikat',
          'strassenname', 'hausnummer', 'hausnummerZusatz', 'wohnortID', 'ortsteilID',
          'telefon', 'telefonMobil', 'emailPrivat', 'emailSchule',
          'staatsangehoerigkeitID', 'staatsangehoerigkeit2ID',
          'hatMigrationshintergrund', 'zuzugsjahr', 'geburtsland', 'verkehrspracheFamilie',
          'geburtslandVater', 'geburtslandMutter',
          'religionID', 'druckeKonfessionAufZeugnisse', 'religionabmeldung', 'religionanmeldung',
        ],
      },
      {
        path: id => `/schueler/${id}/schulbesuch`,
        fieldKeys: [
          'idVorherigeSchule', 'vorigeAllgHerkunft', 'vorigeEntlassdatum', 'vorigeEntlassjahrgang',
          'vorigeArtLetzteVersetzung', 'vorigeBemerkung', 'vorigeEntlassgrundID', 'vorigeAbschlussartID',
          'entlassungDatum', 'idEntlassjahrgang', 'entlassungGrundID', 'entlassungAbschlussartID',
          'idAufnehmendeSchule', 'aufnehmendWechseldatum', 'aufnehmendBestaetigt',
          'grundschuleEinschulungsjahr', 'grundschuleEinschulungsartID',
          'idGrundschuleJahreEingangsphase', 'idKuerzelGrundschuleUebergangsempfehlung',
          'sekIWechsel', 'sekIErsteSchulform', 'sekIIWechsel',
          'idDauerKindergartenbesuch', 'idKindergarten',
          'verpflichtungSprachfoerderkurs', 'teilnahmeSprachfoerderkurs',
          'alleSchulen', 'merkmale',
        ],
      },
    ],
    fields: [
      // ── Stammdaten ──────────────────────────────────────────────────────────
      { key: 'id',                             label: 'Schüler-ID',                  section: 'Stammdaten', group: 'Personendaten' },
      { key: 'nachname',                       label: 'Nachname',                    section: 'Stammdaten', group: 'Personendaten' },
      { key: 'vorname',                        label: 'Vorname',                     section: 'Stammdaten', group: 'Personendaten' },
      { key: 'alleVornamen',                   label: 'Alle Vornamen',               section: 'Stammdaten', group: 'Personendaten' },
      { key: 'geschlecht',                     label: 'Geschlecht',                  section: 'Stammdaten', group: 'Personendaten' },
      { key: 'geburtsdatum',                   label: 'Geburtsdatum',                section: 'Stammdaten', group: 'Personendaten' },
      { key: 'geburtsort',                     label: 'Geburtsort',                  section: 'Stammdaten', group: 'Personendaten' },
      { key: 'geburtsname',                    label: 'Geburtsname',                 section: 'Stammdaten', group: 'Personendaten' },
      { key: 'klasse',                         label: 'Klasse',                      section: 'Stammdaten', group: 'Schule' },
      { key: 'jahrgang',                       label: 'Jahrgang',                    section: 'Stammdaten', group: 'Schule' },
      { key: 'status',                         label: 'Status',                      section: 'Stammdaten', group: 'Schule' },
      { key: 'anmeldedatum',                   label: 'Anmeldedatum',                section: 'Stammdaten', group: 'Schule' },
      { key: 'aufnahmedatum',                  label: 'Aufnahmedatum',               section: 'Stammdaten', group: 'Schule' },
      { key: 'beginnBildungsgang',             label: 'Bildungsgangbeginn',          section: 'Stammdaten', group: 'Schule' },
      { key: 'dauerBildungsgang',              label: 'Dauer Bildungsgang (Jahre)',  section: 'Stammdaten', group: 'Schule' },
      { key: 'beruf',                          label: 'Beruf',                       section: 'Stammdaten', group: 'Schule' },
      { key: 'externeSchulNr',                 label: 'Externe Schulnummer',         section: 'Stammdaten', group: 'Schule' },
      { key: 'idSchuelerausweis',              label: 'Schülerausweis-Nr.',          section: 'Stammdaten', group: 'Schule' },
      { key: 'fahrschuelerArtID',              label: 'Fahrschüler-Art',             section: 'Stammdaten', group: 'Schule' },
      { key: 'haltestelleID',                  label: 'Haltestelle-ID',              section: 'Stammdaten', group: 'Schule' },
      { key: 'istVolljaehrig',                 label: 'Volljährig',                  section: 'Stammdaten', group: 'Schule' },
      { key: 'istSchulpflichtErfuellt',        label: 'Schulpflicht erfüllt',        section: 'Stammdaten', group: 'Schule' },
      { key: 'istBerufsschulpflichtErfuellt',  label: 'Berufsschulpflicht erfüllt', section: 'Stammdaten', group: 'Schule' },
      { key: 'istDuplikat',                    label: 'Duplikat',                    section: 'Stammdaten', group: 'Schule' },
      { key: 'strassenname',                   label: 'Straße',                      section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'hausnummer',                     label: 'Hausnummer',                  section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'plz',                            label: 'PLZ',                         section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'ort',                            label: 'Wohnort',                     section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'ortsteilID',                     label: 'Ortsteil-ID',                 section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'telefon',                        label: 'Telefon',                     section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'telefonMobil',                   label: 'Mobil',                       section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'emailPrivat',                    label: 'E-Mail (privat)',             section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'emailSchule',                    label: 'E-Mail (Schule)',             section: 'Stammdaten', group: 'Adresse & Kontakt' },
      { key: 'staatsangehoerigkeitID',         label: 'Staatsangehörigkeit',         section: 'Stammdaten', group: 'Herkunft' },
      { key: 'staatsangehoerigkeit2ID',        label: '2. Staatsangehörigkeit',      section: 'Stammdaten', group: 'Herkunft' },
      { key: 'hatMigrationshintergrund',       label: 'Migrationshintergrund',       section: 'Stammdaten', group: 'Herkunft' },
      { key: 'zuzugsjahr',                     label: 'Zuzugsjahr',                  section: 'Stammdaten', group: 'Herkunft' },
      { key: 'geburtsland',                    label: 'Geburtsland',                 section: 'Stammdaten', group: 'Herkunft' },
      { key: 'geburtslandVater',               label: 'Geburtsland Vater',           section: 'Stammdaten', group: 'Herkunft' },
      { key: 'geburtslandMutter',              label: 'Geburtsland Mutter',          section: 'Stammdaten', group: 'Herkunft' },
      { key: 'verkehrspracheFamilie',          label: 'Familiensprache',             section: 'Stammdaten', group: 'Herkunft' },
      { key: 'religionKuerzel',                label: 'Konfessionskürzel',           section: 'Stammdaten', group: 'Religion' },
      { key: 'religionBezeichnung',            label: 'Konfession',                  section: 'Stammdaten', group: 'Religion' },
      { key: 'druckeKonfessionAufZeugnisse',   label: 'Konfession auf Zeugnis',      section: 'Stammdaten', group: 'Religion' },
      { key: 'religionanmeldung',              label: 'Religionsanmeldung',          section: 'Stammdaten', group: 'Religion' },
      { key: 'religionabmeldung',              label: 'Religionsabmeldung',          section: 'Stammdaten', group: 'Religion' },
      { key: 'hatMasernimpfnachweis',          label: 'Masernimpfnachweis',          section: 'Stammdaten', group: 'Sonstiges' },
      { key: 'keineAuskunftAnDritte',          label: 'Keine Auskunft an Dritte',    section: 'Stammdaten', group: 'Sonstiges' },
      { key: 'erhaeltSchuelerBAFOEG',          label: 'Schüler-BAföG',              section: 'Stammdaten', group: 'Sonstiges' },
      { key: 'erhaeltMeisterBAFOEG',           label: 'Meister-BAföG',              section: 'Stammdaten', group: 'Sonstiges' },
      // ── Schulbesuchsdaten ────────────────────────────────────────────────────
      { key: 'vorigeAllgHerkunft',             label: 'Schulform / Herkunft (Vorherige Schule)',           section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'idVorherigeSchule',              label: 'Schulnummer (Vorherige Schule)',          section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeEntlassdatum',             label: 'Entlassdatum (Vorherige Schule)',        section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeEntlassjahrgang',          label: 'Entlassjahrgang (Vorherige Schule)',     section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeAbschlussartID',           label: 'Abschlussart (Vorherige Schule)',        section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeArtLetzteVersetzung',      label: 'Letzte Versetzungsart (Vorherige Schule)',    section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeEntlassgrundID',           label: 'Entlassungsgrund-ID (Vorherige Schule)',      section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'vorigeBemerkung',                label: 'Bemerkung (Vorherige Schule)',           section: 'Schulbesuchsdaten', group: 'Vorherige Schule' },
      { key: 'entlassungDatum',                label: 'Entlassdatum (diese Schule)',          section: 'Schulbesuchsdaten', group: 'Entlassung' },
      { key: 'idEntlassjahrgang',              label: 'Entlassjahrgang (diese Schule)',       section: 'Schulbesuchsdaten', group: 'Entlassung' },
      { key: 'entlassungGrundID',              label: 'Entlassungsgrund-ID (diese Schule)',   section: 'Schulbesuchsdaten', group: 'Entlassung' },
      { key: 'entlassungAbschlussartID',       label: 'Abschlussart (diese Schule)',          section: 'Schulbesuchsdaten', group: 'Entlassung' },
      { key: 'idAufnehmendeSchule',            label: 'Schulnummer (Aufnehmende Schule)',     section: 'Schulbesuchsdaten', group: 'Aufnehmende Schule' },
      { key: 'aufnehmendWechseldatum',         label: 'Wechseldatum Aufnehmende Schule',     section: 'Schulbesuchsdaten', group: 'Aufnehmende Schule' },
      { key: 'aufnehmendBestaetigt',           label: 'Aufnahme bestätigt',                  section: 'Schulbesuchsdaten', group: 'Aufnehmende Schule' },
      { key: 'grundschuleEinschulungsjahr',    label: 'Einschulungsjahr Grundschule',        section: 'Schulbesuchsdaten', group: 'Grundschule' },
      { key: 'grundschuleEinschulungsartID',   label: 'Einschulungsart Grundschule',         section: 'Schulbesuchsdaten', group: 'Grundschule' },
      { key: 'idGrundschuleJahreEingangsphase',     label: 'Jahre Schuleingangsphase',           section: 'Schulbesuchsdaten', group: 'Grundschule' },
      { key: 'idKuerzelGrundschuleUebergangsempfehlung', label: 'Übergangsempfehlung Grundschule', section: 'Schulbesuchsdaten', group: 'Grundschule' },
      { key: 'sekIWechsel',                    label: 'Wechseljahr Sekundarstufe I',         section: 'Schulbesuchsdaten', group: 'Sekundarstufen' },
      { key: 'sekIErsteSchulform',             label: 'Erste Schulform Sekundarstufe I',     section: 'Schulbesuchsdaten', group: 'Sekundarstufen' },
      { key: 'sekIIWechsel',                   label: 'Wechseljahr Sekundarstufe II',        section: 'Schulbesuchsdaten', group: 'Sekundarstufen' },
      { key: 'idDauerKindergartenbesuch',      label: 'Dauer Kindergartenbesuch',            section: 'Schulbesuchsdaten', group: 'Kindergarten' },
      { key: 'idKindergarten',                 label: 'Kindergarten',                        section: 'Schulbesuchsdaten', group: 'Kindergarten' },
      { key: 'verpflichtungSprachfoerderkurs', label: 'Verpflichtung Sprachförderkurs',      section: 'Schulbesuchsdaten', group: 'Sprachförderung' },
      { key: 'teilnahmeSprachfoerderkurs',     label: 'Teilnahme Sprachförderkurs',          section: 'Schulbesuchsdaten', group: 'Sprachförderung' },
      { key: 'alleSchulen',                    label: 'Frühere Schulen (JSON)',              section: 'Schulbesuchsdaten', group: 'Schulhistorie' },
      { key: 'merkmale',                       label: 'Statistische Merkmale (JSON)',        section: 'Schulbesuchsdaten', group: 'Schulhistorie' },
    ],
  },
  {
    id: 'lehrer',
    label: 'Lehrerdaten',
    description: 'Lehrkräfte exportieren',
    icon: 'pi pi-id-card',
    subEndpoints: [
      {
        path: id => `/lehrer/${id}/stammdaten`,
        fieldKeys: [
          'anrede', 'titel', 'amtsbezeichnung', 'personalTyp', 'geschlecht', 'geburtsdatum',
          'staatsangehoerigkeitID', 'strassenname', 'hausnummer', 'hausnummerZusatz',
          'wohnortID', 'ortsteilID',
          'telefon', 'telefonMobil', 'emailPrivat', 'emailDienstlich',
          'istSichtbar', 'istRelevantFuerStatistik',
        ],
      },
      {
        path: id => `/lehrer/${id}/personaldaten`,
        fieldKeys: [
          'identNrTeil1', 'identNrTeil2SerNr', 'personalaktennummer',
          'lbvPersonalnummer', 'lbvVerguetungsschluessel',
          'zugangsdatum', 'zugangsgrund', 'abgangsdatum', 'abgangsgrund',
        ],
      },
    ],
    fields: [
      { key: 'kuerzel',                  label: 'Kürzel',                   section: 'Stammdaten',   group: 'Identifikation' },
      { key: 'personalTyp',              label: 'Personaltyp',              section: 'Stammdaten',   group: 'Identifikation' },
      { key: 'nachname',                 label: 'Nachname',                 section: 'Stammdaten',   group: 'Person' },
      { key: 'vorname',                  label: 'Vorname',                  section: 'Stammdaten',   group: 'Person' },
      { key: 'anrede',                   label: 'Anrede',                   section: 'Stammdaten',   group: 'Person' },
      { key: 'titel',                    label: 'Titel',                    section: 'Stammdaten',   group: 'Person' },
      { key: 'amtsbezeichnung',          label: 'Amtsbezeichnung',          section: 'Stammdaten',   group: 'Person' },
      { key: 'geschlecht',               label: 'Geschlecht',               section: 'Stammdaten',   group: 'Person' },
      { key: 'geburtsdatum',             label: 'Geburtsdatum',             section: 'Stammdaten',   group: 'Person' },
      { key: 'staatsangehoerigkeitID',   label: 'Staatsangehörigkeit',      section: 'Stammdaten',   group: 'Person' },
      { key: 'strassenname',             label: 'Straße',                   section: 'Stammdaten',   group: 'Adresse' },
      { key: 'hausnummer',               label: 'Hausnummer',               section: 'Stammdaten',   group: 'Adresse' },
      { key: 'plz',                      label: 'PLZ',                      section: 'Stammdaten',   group: 'Adresse' },
      { key: 'ort',                      label: 'Wohnort',                  section: 'Stammdaten',   group: 'Adresse' },
      { key: 'telefon',                  label: 'Telefon',                  section: 'Stammdaten',   group: 'Kontakt' },
      { key: 'telefonMobil',             label: 'Telefon (Mobil)',           section: 'Stammdaten',   group: 'Kontakt' },
      { key: 'emailPrivat',              label: 'E-Mail (privat)',           section: 'Stammdaten',   group: 'Kontakt' },
      { key: 'emailDienstlich',          label: 'E-Mail (dienstlich)',       section: 'Stammdaten',   group: 'Kontakt' },
      { key: 'istAktiv',                 label: 'Aktiv',                    section: 'Stammdaten',   group: 'Status' },
      { key: 'istSichtbar',              label: 'Sichtbar',                 section: 'Stammdaten',   group: 'Status' },
      { key: 'istRelevantFuerStatistik', label: 'Statistikrelevant',        section: 'Stammdaten',   group: 'Status' },
      { key: 'identNrTeil1',             label: 'Ident-Nr. (Teil 1)',        section: 'Personaldaten', group: 'Identifikation' },
      { key: 'identNrTeil2SerNr',        label: 'Ident-Nr. (Teil 2)',        section: 'Personaldaten', group: 'Identifikation' },
      { key: 'personalaktennummer',      label: 'Personalaktennummer',       section: 'Personaldaten', group: 'Identifikation' },
      { key: 'lbvPersonalnummer',        label: 'LBV-Personalnummer',        section: 'Personaldaten', group: 'Identifikation' },
      { key: 'lbvVerguetungsschluessel', label: 'LBV-Vergütungsschlüssel',   section: 'Personaldaten', group: 'Identifikation' },
      { key: 'zugangsdatum',             label: 'Zugangsdatum',              section: 'Personaldaten', group: 'Zu-/Abgang' },
      { key: 'zugangsgrund',             label: 'Zugangsgrund',              section: 'Personaldaten', group: 'Zu-/Abgang' },
      { key: 'abgangsdatum',             label: 'Abgangsdatum',              section: 'Personaldaten', group: 'Zu-/Abgang' },
      { key: 'abgangsgrund',             label: 'Abgangsgrund',              section: 'Personaldaten', group: 'Zu-/Abgang' },
    ],
  },
  {
    id: 'erzieher',
    label: 'Erzieherdaten',
    description: 'Erziehungsberechtigte exportieren',
    icon: 'pi pi-heart',
    // Spaltenüberschriften so gewählt, dass die Datei wieder in den Erzieher-Import eingelesen werden kann
    fields: [
      { key: 'schuelerId',            label: 'Schüler-ID',                    group: 'Schüler' },
      { key: 'nachname',              label: 'Nachname',                      group: 'Schüler' },
      { key: 'vorname',               label: 'Vorname',                       group: 'Schüler' },
      { key: 'geburtsdatum',          label: 'Geburtsdatum',                  group: 'Schüler' },
      { key: 'klasse',                label: 'Klasse',                        group: 'Schüler' },
      { key: 'jahrgang',              label: 'Jahrgang',                      group: 'Schüler' },
      { key: 'erzieherId',            label: 'Erzieher-ID',                   group: 'Eintrag' },
      { key: 'erzieherart',           label: 'Erzieherart',                   group: 'Eintrag' },
      { key: 'erhaeltAnschreiben',    label: 'Anschreiben',                   group: 'Eintrag' },
      { key: 'bemerkungen',           label: 'Bemerkungen',                   group: 'Eintrag' },
      { key: 'anrede1',               label: 'Anrede 1. Person',              group: '1. Person' },
      { key: 'titel1',                label: 'Titel 1. Person',               group: '1. Person' },
      { key: 'nachname1',             label: 'Nachname 1. Person',            group: '1. Person' },
      { key: 'vorname1',              label: 'Vorname 1. Person',             group: '1. Person' },
      { key: 'email1',                label: 'E-Mail 1. Person',              group: '1. Person' },
      { key: 'staatsangehoerigkeit1', label: 'Staatsangehörigkeit 1. Person', group: '1. Person' },
      { key: 'anrede2',               label: 'Anrede 2. Person',              group: '2. Person' },
      { key: 'titel2',                label: 'Titel 2. Person',               group: '2. Person' },
      { key: 'nachname2',             label: 'Nachname 2. Person',            group: '2. Person' },
      { key: 'vorname2',              label: 'Vorname 2. Person',             group: '2. Person' },
      { key: 'email2',                label: 'E-Mail 2. Person',              group: '2. Person' },
      { key: 'staatsangehoerigkeit2', label: 'Staatsangehörigkeit 2. Person', group: '2. Person' },
      { key: 'strassenname',          label: 'Straße',                        group: 'Adresse' },
      { key: 'hausnummer',            label: 'Hausnummer',                    group: 'Adresse' },
      { key: 'hausnummerZusatz',      label: 'Hausnummerzusatz',              group: 'Adresse' },
      { key: 'plz',                   label: 'PLZ',                           group: 'Adresse' },
      { key: 'ort',                   label: 'Ort',                           group: 'Adresse' },
      { key: 'ortsteil',              label: 'Ortsteil',                      group: 'Adresse' },
    ],
  },
  {
    id: 'betriebe',
    label: 'Betriebe',
    description: 'Ausbildungsbetriebe exportieren',
    icon: 'pi pi-building',
    // Spaltenüberschriften so gewählt, dass die Datei wieder in den Betriebe-Import eingelesen werden kann
    fields: [
      { key: 'id',                                      label: 'Betrieb-ID',                   group: 'Betrieb' },
      { key: 'name',                                    label: 'Name',                         group: 'Betrieb' },
      { key: 'nameZusatz',                              label: 'Namenszusatz',                 group: 'Betrieb' },
      { key: 'branche',                                 label: 'Branche',                      group: 'Betrieb' },
      { key: 'betriebsart',                             label: 'Betriebsart',                  group: 'Betrieb' },
      { key: 'bemerkungen',                             label: 'Bemerkungen',                  group: 'Betrieb' },
      { key: 'strasse',                                 label: 'Straße',                       group: 'Adresse' },
      { key: 'hausnummer',                              label: 'Hausnummer',                   group: 'Adresse' },
      { key: 'hausnummerZusatz',                        label: 'Hausnummerzusatz',             group: 'Adresse' },
      { key: 'plz',                                     label: 'PLZ',                          group: 'Adresse' },
      { key: 'ort',                                     label: 'Ort',                          group: 'Adresse' },
      { key: 'telefon1',                                label: 'Telefon 1',                    group: 'Kontakt' },
      { key: 'telefon2',                                label: 'Telefon 2',                    group: 'Kontakt' },
      { key: 'fax',                                     label: 'Fax',                          group: 'Kontakt' },
      { key: 'eMail',                                   label: 'E-Mail',                       group: 'Kontakt' },
      { key: 'istAusbildungsbetrieb',                   label: 'Ausbildungsbetrieb',           group: 'Merkmale' },
      { key: 'istMassnahmentraeger',                    label: 'Maßnahmenträger',              group: 'Merkmale' },
      { key: 'bietetPraktikumsplaetzeAn',               label: 'Praktikumsplätze',             group: 'Merkmale' },
      { key: 'belehrungNachISGErforderlich',            label: 'Belehrung nach ISG',           group: 'Merkmale' },
      { key: 'erweitertesFuehrungszeugnisErforderlich', label: 'Erweitertes Führungszeugnis',  group: 'Merkmale' },
      { key: 'istSichtbar',                             label: 'Sichtbar',                     group: 'Merkmale' },
      { key: 'sortierung',                              label: 'Sortierung',                   group: 'Merkmale' },
    ],
  },
  {
    id: 'klassen',
    label: 'Klassen',
    description: 'Klassentabelle ausgewählter Schuljahresabschnitte als CSV oder JSON exportieren',
    icon: 'pi pi-sitemap',
  },
  {
    id: 'zeugnisdruck',
    label: 'Zeugnisdruck',
    description: 'Steuerdateien für Zeugnisse als Word-Serienbrief erzeugen',
    icon: 'pi pi-print',
  },
  {
    id: 'kataloge',
    label: 'Kataloge',
    description: 'Schulinterne Kataloge als JSON exportieren',
    icon: 'pi pi-book',
  },
  {
    id: 'svws-server',
    label: 'SVWS-Server',
    description: 'Open-API-Spezifikation und Statistikkataloge des Servers herunterladen',
    icon: 'pi pi-server',
  },
  {
    id: 'lernplattformen',
    label: 'Lernplattformen',
    description: 'Zugangsdaten für Lernplattformen exportieren',
    icon: 'pi pi-desktop',
  },
]

interface KatalogDef {
  id: string
  label: string
  endpoint: string
  /** Endpunkt erwartet die ID des Schuljahresabschnitts als letzten Pfadteil */
  jeAbschnitt?: boolean
}

/** Schulinterne Kataloge wie im SVWS-Client unter Schule > Kataloge */
const KATALOGE: KatalogDef[] = [
  { id: 'abteilungen',         label: 'Abteilungen',         endpoint: '/schule/abteilungen', jeAbschnitt: true },
  { id: 'ankreuzkompetenzen',  label: 'Ankreuzkompetenzen',  endpoint: '/schule/ankreuzkompetenzen' },
  { id: 'betriebe',            label: 'Betriebe',            endpoint: '/schule/betriebe' },
  { id: 'betriebsarten',       label: 'Betriebsarten',       endpoint: '/schule/betriebsarten' },
  { id: 'einwilligungsarten',  label: 'Einwilligungsarten',  endpoint: '/schule/einwilligungsarten' },
  { id: 'entlassgruende',      label: 'Entlassgründe',       endpoint: '/entlassgruende' },
  { id: 'erzieherarten',       label: 'Erzieherarten',       endpoint: '/schule/erzieherarten' },
  { id: 'faecher',             label: 'Fächer',              endpoint: '/faecher' },
  { id: 'fahrschuelerarten',   label: 'Fahrschülerarten',    endpoint: '/schueler/fahrschuelerarten' },
  { id: 'floskelgruppen',      label: 'Floskelgruppen',      endpoint: '/schule/floskelgruppen' },
  { id: 'floskeln',            label: 'Floskeln',            endpoint: '/schule/floskeln' },
  { id: 'foerderschwerpunkte', label: 'Förderschwerpunkte',  endpoint: '/foerderschwerpunkte' },
  { id: 'haltestellen',        label: 'Haltestellen',        endpoint: '/haltestellen' },
  { id: 'jahrgaenge',          label: 'Jahrgänge',           endpoint: '/jahrgaenge' },
  { id: 'konfessionen',        label: 'Konfessionen',        endpoint: '/schule/religionen' },
  { id: 'lernplattformen',     label: 'Lernplattformen',     endpoint: '/schule/lernplattformen' },
  { id: 'orte',                label: 'Orte',                endpoint: '/orte' },
  { id: 'ortsteile',           label: 'Ortsteile',           endpoint: '/ortsteile' },
  { id: 'schulen',             label: 'Schulen',             endpoint: '/schule/schulen' },
  { id: 'schulinterne-funktionen', label: 'Schulinterne Funktionen', endpoint: '/schule/schulinterne-funktionen' },
  { id: 'teilleistungsarten',  label: 'Teilleistungsarten',  endpoint: '/teilleistungsarten' },
  { id: 'telefonarten',        label: 'Telefonarten',        endpoint: '/schule/telefonarten' },
  { id: 'vermerkarten',        label: 'Vermerkarten',        endpoint: '/schule/vermerkarten' },
]

interface ServerDatei {
  id: string
  label: string
  beschreibung: string
  /** Pfad relativ zur Server-URL (ohne /db/{schema}) */
  pfad: string
  /** Dateiname ohne Endung; die Serverversion wird angehängt */
  dateiname: string
}

const SERVER_DATEIEN: ServerDatei[] = [
  {
    id: 'openapi',
    label: 'Open-API-Spezifikation',
    beschreibung: 'Schnittstellenbeschreibung aller REST-Endpunkte (server.json)',
    pfad: '/openapi/server.json',
    dateiname: 'server',
  },
  {
    id: 'allinone',
    label: 'Statistikkataloge',
    beschreibung: 'Alle Statistikkataloge des Servers in einer Datei (allinone.json)',
    pfad: '/types/allinone.json',
    dateiname: 'allinone',
  },
]

const GESCHLECHT_LABELS: Record<number, string> = {
  3: 'männlich', 4: 'weiblich', 5: 'divers', 6: 'ohne Angabe',
}

const SCHUELER_BOOL_FIELDS = new Set([
  'druckeKonfessionAufZeugnisse', 'hatMigrationshintergrund', 'istDuplikat',
  'istVolljaehrig', 'istSchulpflichtErfuellt', 'istBerufsschulpflichtErfuellt',
  'hatMasernimpfnachweis', 'keineAuskunftAnDritte', 'erhaeltSchuelerBAFOEG', 'erhaeltMeisterBAFOEG',
  'aufnehmendBestaetigt', 'verpflichtungSprachfoerderkurs', 'teilnahmeSprachfoerderkurs',
])

const SCHUELER_STATUS_OPTIONS = [
  { value: 0,  label: 'Aufnahme'   },
  { value: 1,  label: 'Warteliste' },
  { value: 2,  label: 'Aktiv'      },
  { value: 3,  label: 'Beurlaubt'  },
  { value: 6,  label: 'Extern'     },
  { value: 8,  label: 'Abschluss'  },
  { value: 9,  label: 'Abgang'     },
  { value: 10, label: 'Ehemalige'  },
]

const SCHUELER_STATUS_LABELS: Record<number, string> = Object.fromEntries(
  SCHUELER_STATUS_OPTIONS.map(o => [o.value, o.label]),
)

function statusLabel(status: number): string {
  return SCHUELER_STATUS_LABELS[status] ?? `Status ${status}`
}

const LEHRER_PERSONALTYP_OPTIONS = [
  { value: 'LEHRKRAFT',   label: 'Lehrkraft'                                      },
  { value: 'SEKRETARIAT', label: 'Sekretär / Sekretärin'                          },
  { value: 'PERSONAL',    label: 'Angestelltes Personal'                          },
  { value: 'EXTERN',      label: 'Externe Lehrkraft'                              },
  { value: 'SONSTIGE',    label: 'Sonstiges Personal'                             },
]

const LEHRER_PERSONALTYP_LABELS: Record<string, string> = Object.fromEntries(
  LEHRER_PERSONALTYP_OPTIONS.map(o => [o.value, o.label]),
)

const LEHRER_SICHTBAR_OPTIONS = [
  { value: true,  label: 'Sichtbar'       },
  { value: false, label: 'Nicht sichtbar' },
]

function lehrerPersonalTypLabel(typ: string): string {
  return LEHRER_PERSONALTYP_LABELS[typ] ?? typ
}

function formatSchuelerValue(key: string, value: unknown): unknown {
  if (key === 'geschlecht') return GESCHLECHT_LABELS[value as number] ?? String(value ?? '')
  if (key === 'status')     return SCHUELER_STATUS_LABELS[value as number] ?? String(value ?? '')
  if (SCHUELER_BOOL_FIELDS.has(key)) return value === true ? 'Ja' : value === false ? 'Nein' : ''
  if (Array.isArray(value)) return value.length > 0 ? JSON.stringify(value) : ''
  return value
}

/** Exportfeld → Feldname in SchuelerSchulbesuchsdaten, soweit die Namen abweichen */
const SCHULBESUCH_API_FELDER: Record<string, string> = {
  vorigeAllgHerkunft:                       'idHerkunftSchulformVorherigeSchule',
  vorigeEntlassdatum:                       'entlassdatumVorherigeSchule',
  vorigeEntlassjahrgang:                    'kuerzelEntlassjahrgangVorherigeSchule',
  vorigeArtLetzteVersetzung:                'idHerkunftsartVersetzungVorherigeSchule',
  vorigeBemerkung:                          'bemerkungVorherigeSchule',
  vorigeEntlassgrundID:                     'idEntlassgrundVorherigeSchule',
  vorigeAbschlussartID:                     'schluesselAbschlussartAllgemeinbildendVorherigeSchule',
  entlassungDatum:                          'entlassdatumDieseSchule',
  idEntlassjahrgang:                        'idEntlassjahrgangDieseSchule',
  entlassungGrundID:                        'idEntlassgrundDieseSchule',
  aufnehmendWechseldatum:                   'wechseldatumAufnehmendeSchule',
  aufnehmendBestaetigt:                     'wechselBestaetigtAufnehmendeSchule',
  grundschuleEinschulungsjahr:              'einschulungsjahrGrundschule',
  grundschuleEinschulungsartID:             'idEinschulungsartGrundschule',
  idGrundschuleJahreEingangsphase:          'idEingangsphaseGrundschule',
  idKuerzelGrundschuleUebergangsempfehlung: 'idUebergangsempfehlungGrundschule',
  sekIWechsel:                              'wechseljahrSekI',
  sekIErsteSchulform:                       'kuerzelErsteSchulformSek1',
  sekIIWechsel:                             'wechseljahrSekII',
  alleSchulen:                              'bisherBesuchteSchulen',
}

const LEHRER_BOOL_FIELDS = new Set([
  'istAktiv', 'istSichtbar', 'istRelevantFuerStatistik',
])

const BETRIEB_BOOL_FIELDS = new Set([
  'istAusbildungsbetrieb', 'istMassnahmentraeger', 'bietetPraktikumsplaetzeAn',
  'belehrungNachISGErforderlich', 'erweitertesFuehrungszeugnisErforderlich', 'istSichtbar',
])

function formatLehrerValue(key: string, value: unknown): unknown {
  if (key === 'geschlecht') return GESCHLECHT_LABELS[value as number] ?? String(value ?? '')
  if (LEHRER_BOOL_FIELDS.has(key)) return value === true ? 'Ja' : value === false ? 'Nein' : ''
  if (Array.isArray(value)) return value.length > 0 ? JSON.stringify(value) : ''
  return value
}

const route       = useRoute()
const router      = useRouter()
const schuleStore = useSchuleStore()
const authStore   = useAuthStore()

const selectedTile        = ref<string | null>(null)
const selectedFields      = ref<string[]>([])
const format              = ref<ExportFormat>('csv')
const data                = ref<Record<string, unknown>[]>([])
const loading             = ref(false)
const loadError           = ref('')
const schuelerAuswahl     = ref<SchuelerAuswahl[]>([])
const selectedSchueler    = ref<SchuelerAuswahl[]>([])
const statusFilter        = ref<number[]>([2])
const jahrgangFilter      = ref<string[]>([])
const klasseFilter        = ref<string[]>([])
const schuelerNameSearch  = ref('')
const selectedAbschnittId = ref<number | null>(null)
const listLoading             = ref(false)
const listError               = ref('')
const exportProgress          = ref(0)
const exportDone              = ref(0)
const exportTotal             = ref(0)
const exportInfo              = ref('')
const lehrerListe             = ref<Record<string, unknown>[]>([])
const selectedLehrer          = ref<Record<string, unknown>[]>([])
const lehrerListLoading       = ref(false)
const lehrerListError         = ref('')
const lehrerSichtbarFilter    = ref<boolean[]>([true])
const lehrerPersonalTypFilter = ref<string[]>([])
const lehrerNameSearch        = ref('')
/** Betriebe inkl. aufgelöstem PLZ/Ort (für Anzeige, Suche und Export) */
const betriebeListe           = ref<(BetriebDetails & { plz: string; ort: string })[]>([])
const selectedBetriebe        = ref<(BetriebDetails & { plz: string; ort: string })[]>([])
const betriebeListLoading     = ref(false)
const betriebeListError       = ref('')
const betriebeSichtbarFilter  = ref<boolean[]>([])
const betriebeNameSearch      = ref('')

const selectedKataloge = ref<string[]>([])
const katalogLoading   = ref(false)
const katalogAktuell   = ref('')
const katalogErfolg    = ref('')
const katalogFehler    = ref<string[]>([])

const serverVersion = ref('')
const serverLaedt   = ref<string | null>(null)
const serverFehler  = ref('')

const lpListe        = ref<LernplattformEintrag[]>([])
const lpSelectedId   = ref<number | null>(null)
const lpAbschnittId  = ref<number | null>(null)
const lpFormat       = ref<'json' | 'gzip'>('json')
const lpListLoading  = ref(false)
const lpListError    = ref('')
const lpLoading      = ref(false)
const lpError        = ref('')

const activeTile = computed(() => TILES.find(t => t.id === selectedTile.value))

const verfuegbareFelder = computed(() => activeTile.value?.fields?.map(f => f.key) ?? [])

/** Kacheln ohne Format- und Feldauswahl */
const hatEigenenExportBereich = computed(() =>
  ['lernplattformen', 'kataloge', 'svws-server', 'zeugnisdruck', 'klassen'].includes(selectedTile.value ?? ''),
)

/** Kacheln, deren Export über die Schülerliste (Auswahl + Filter) gesteuert wird */
const istSchuelerAuswahlTile = computed(() =>
  selectedTile.value === 'schueler' || selectedTile.value === 'erzieher',
)

const hasSections = computed(() =>
  (activeTile.value?.fields ?? []).some(f => f.section),
)

const groupedBySections = computed(() => {
  const fields = activeTile.value?.fields ?? []
  const sections: Record<string, Record<string, FieldDef[]>> = {}
  for (const f of fields) {
    const s = f.section ?? ''
    const g = f.group ?? 'Allgemein'
    if (!sections[s]) sections[s] = {}
    if (!sections[s][g]) sections[s][g] = []
    sections[s][g].push(f)
  }
  return sections
})

const groupedActiveTileFields = computed(() => {
  const fields = activeTile.value?.fields ?? []
  const groups: Record<string, FieldDef[]> = {}
  for (const f of fields) {
    const g = f.group ?? 'Allgemein'
    if (!groups[g]) groups[g] = []
    groups[g].push(f)
  }
  return groups
})

const hasFieldGroups = computed(() =>
  (activeTile.value?.fields ?? []).some(f => f.group),
)

const loadBtnLabel = computed(() => {
  if (selectedTile.value === 'schueler') {
    const count = selectedSchueler.value.length > 0
      ? selectedSchueler.value.length
      : filteredSchueler.value.length
    return count > 0 ? `${count} Schüler exportieren` : 'Exportieren'
  }
  if (selectedTile.value === 'erzieher') {
    const count = selectedSchueler.value.length > 0
      ? selectedSchueler.value.length
      : filteredSchueler.value.length
    return count > 0 ? `Erzieher von ${count} Schülern exportieren` : 'Exportieren'
  }
  if (selectedTile.value === 'betriebe') {
    const count = selectedBetriebe.value.length > 0
      ? selectedBetriebe.value.length
      : filteredBetriebe.value.length
    return count > 0 ? `${count} Betriebe exportieren` : 'Exportieren'
  }
  if (selectedTile.value === 'lehrer') {
    const count = selectedLehrer.value.length > 0
      ? selectedLehrer.value.length
      : filteredLehrer.value.length
    return count > 0 ? `${count} Lehrkräfte exportieren` : 'Exportieren'
  }
  return data.value.length ? `Neu laden (${data.value.length} Datensätze)` : 'Daten laden'
})

const filteredLehrer = computed(() => {
  const sichtbarSet = lehrerSichtbarFilter.value.length > 0 ? new Set(lehrerSichtbarFilter.value) : null
  const typSet      = lehrerPersonalTypFilter.value.length > 0 ? new Set(lehrerPersonalTypFilter.value) : null
  const nameQ       = lehrerNameSearch.value.trim().toLowerCase()
  return lehrerListe.value.filter(l =>
    (!sichtbarSet || sichtbarSet.has(l.istSichtbar as boolean)) &&
    (!typSet      || typSet.has(l.personTyp as string)) &&
    (!nameQ       || (l.nachname as string).toLowerCase().includes(nameQ) ||
                     (l.vorname  as string).toLowerCase().includes(nameQ)),
  )
})

const filteredBetriebe = computed(() => {
  const sichtbarSet = betriebeSichtbarFilter.value.length > 0 ? new Set(betriebeSichtbarFilter.value) : null
  const q           = betriebeNameSearch.value.trim().toLowerCase()
  return betriebeListe.value.filter(b =>
    (!sichtbarSet || sichtbarSet.has(b.istSichtbar !== false)) &&
    (!q           || (b.name ?? '').toLowerCase().includes(q) ||
                     (b.nameZusatz ?? '').toLowerCase().includes(q) ||
                     b.ort.toLowerCase().includes(q)),
  )
})

const jahrgaengeOptions = computed(() =>
  [...new Set(schuelerAuswahl.value.map(s => s.jahrgang).filter((j): j is string => !!j))].sort(),
)

const klassenOptions = computed(() =>
  [...new Set(schuelerAuswahl.value.map(s => s.klasse).filter((k): k is string => !!k))].sort(),
)

const filteredSchueler = computed(() => {
  const statusSet  = statusFilter.value.length  > 0 ? new Set(statusFilter.value)  : null
  const jahrgSet   = jahrgangFilter.value.length > 0 ? new Set(jahrgangFilter.value) : null
  const klasseSet  = klasseFilter.value.length  > 0 ? new Set(klasseFilter.value)  : null
  const nameQ      = schuelerNameSearch.value.trim().toLowerCase()

  return schuelerAuswahl.value.filter(s =>
    (!statusSet || statusSet.has(s.status)) &&
    (!jahrgSet  || jahrgSet.has(s.jahrgang  as string)) &&
    (!klasseSet || klasseSet.has(s.klasse   as string)) &&
    (!nameQ     || (s.nachname as string).toLowerCase().includes(nameQ) ||
                   (s.vorname  as string).toLowerCase().includes(nameQ)),
  )
})

// Vor dem Routen-Watch setzen, damit die Schülerliste beim direkten Aufruf sofort laden kann
if (schuleStore.aktuellerAbschnittId !== null) {
  selectedAbschnittId.value = schuleStore.aktuellerAbschnittId
  lpAbschnittId.value = schuleStore.aktuellerAbschnittId
}

watch(selectedAbschnittId, (newId, oldId) => {
  if (newId !== null && oldId !== null && istSchuelerAuswahlTile.value) {
    reloadAuswahlliste()
  }
})

// Die gewählte Kachel kommt aus der Route (/export/:tile); ohne Parameter wird die Übersicht gezeigt
watch(
  () => route.params.tile,
  (param) => {
    const id = typeof param === 'string' ? param : ''
    if (!id) { selectedTile.value = null; return }
    const tile = TILES.find(t => t.id === id)
    if (!tile || tile.comingSoon) { router.replace({ name: 'export' }); return }
    selectTile(id)
  },
  { immediate: true },
)

function selectTile(id: string): void {
  if (selectedTile.value === id) return
  selectedTile.value = id
  data.value = []
  loadError.value = ''
  exportInfo.value = ''
  schuelerAuswahl.value = []
  selectedSchueler.value = []
  jahrgangFilter.value = []
  klasseFilter.value = []
  listError.value = ''
  lehrerListe.value = []
  selectedLehrer.value = []
  lehrerListError.value = ''
  betriebeListe.value = []
  selectedBetriebe.value = []
  betriebeListError.value = ''
  katalogErfolg.value = ''
  katalogFehler.value = []
  const tile = TILES.find(t => t.id === id)
  selectedFields.value = tile?.fields?.map(f => f.key) ?? []
  if (id === 'schueler' || id === 'erzieher') reloadAuswahlliste()
  if (id === 'lehrer')        reloadLehrerListe()
  if (id === 'betriebe')      reloadBetriebeListe()
  if (id === 'svws-server') {
    serverFehler.value = ''
    // Version nur für Anzeige und Dateinamen — ohne sie funktioniert der Download trotzdem
    fetchServerVersion().then(v => { serverVersion.value = v }).catch(() => { serverVersion.value = '' })
  }
  if (id === 'lernplattformen') {
    lpListe.value = []
    lpSelectedId.value = null
    lpError.value = ''
    lpListError.value = ''
    if (schuleStore.aktuellerAbschnittId !== null) lpAbschnittId.value = schuleStore.aktuellerAbschnittId
    reloadLernplattformen()
  }
}

function wendeMaskeAn(felder: string[], maskenFormat: ExportFormat): void {
  selectedFields.value = [...felder]
  format.value = maskenFormat
}

function selectAll(): void {
  selectedFields.value = activeTile.value?.fields?.map(f => f.key) ?? []
}

function selectNone(): void {
  selectedFields.value = []
}

async function reloadAuswahlliste(): Promise<void> {
  if (selectedAbschnittId.value === null) return
  listLoading.value = true
  listError.value = ''
  selectedSchueler.value = []
  try {
    schuelerAuswahl.value = await fetchSchuelerAuswahlliste(selectedAbschnittId.value)
  } catch (e) {
    listError.value = e instanceof Error ? e.message : 'Fehler beim Laden der Schülerliste'
    schuelerAuswahl.value = []
  } finally {
    listLoading.value = false
  }
}

async function reloadLehrerListe(): Promise<void> {
  lehrerListLoading.value = true
  lehrerListError.value = ''
  selectedLehrer.value = []
  try {
    lehrerListe.value = await fetchForExport('/lehrer')
  } catch (e) {
    lehrerListError.value = e instanceof Error ? e.message : 'Fehler beim Laden der Lehrerliste'
    lehrerListe.value = []
  } finally {
    lehrerListLoading.value = false
  }
}

async function reloadBetriebeListe(): Promise<void> {
  betriebeListLoading.value = true
  betriebeListError.value = ''
  selectedBetriebe.value = []
  try {
    const [betriebe, orteById] = await Promise.all([
      fetchBetriebe(),
      // Ortskatalog optional: ohne ihn bleiben PLZ/Ort leer
      fetchOrteById().catch(() => new Map<number, OrtKatalogEintrag>()),
    ])
    betriebeListe.value = betriebe.map(b => {
      const ort = b.idOrt != null ? orteById.get(b.idOrt) : undefined
      return { ...b, plz: ort?.plz ?? '', ort: ort?.ortsname ?? '' }
    })
  } catch (e) {
    betriebeListError.value = e instanceof Error ? e.message : 'Fehler beim Laden der Betriebe'
    betriebeListe.value = []
  } finally {
    betriebeListLoading.value = false
  }
}

async function doKatalogExport(): Promise<void> {
  katalogErfolg.value = ''
  katalogFehler.value = []
  const auswahl = KATALOGE.filter(k => selectedKataloge.value.includes(k.id))
  const date = new Date().toISOString().slice(0, 10)
  let exportiert = 0

  katalogLoading.value = true
  try {
    for (const k of auswahl) {
      katalogAktuell.value = k.label
      if (k.jeAbschnitt && selectedAbschnittId.value === null) {
        katalogFehler.value.push(`${k.label}: kein Schuljahresabschnitt gewählt`)
        continue
      }
      const endpoint = k.jeAbschnitt ? `${k.endpoint}/${selectedAbschnittId.value}` : k.endpoint
      try {
        const daten = await fetchKatalog(endpoint)
        const suffix = k.jeAbschnitt ? `_abschnitt-${selectedAbschnittId.value}` : ''
        exportRawJson(daten, `katalog_${k.id}${suffix}_${date}.json`)
        exportiert++
        // Kurze Pause, damit der Browser mehrere Downloads nacheinander annimmt
        if (auswahl.length > 1) await new Promise(r => setTimeout(r, 300))
      } catch (e) {
        katalogFehler.value.push(`${k.label}: ${e instanceof Error ? e.message : 'Fehler beim Laden'}`)
      }
    }
    if (exportiert > 0) {
      katalogErfolg.value = exportiert === 1 ? '1 Katalog exportiert.' : `${exportiert} Kataloge exportiert.`
    }
  } finally {
    katalogLoading.value = false
    katalogAktuell.value = ''
  }
}

async function doServerDownload(d: ServerDatei): Promise<void> {
  serverFehler.value = ''
  serverLaedt.value = d.id
  try {
    const blob = await fetchServerDatei(d.pfad)
    const suffix = serverVersion.value ? `_${serverVersion.value}` : ''
    downloadBlob(blob, `${d.dateiname}${suffix}.json`)
  } catch (e) {
    serverFehler.value = `${d.label}: ${e instanceof Error ? e.message : 'Fehler beim Herunterladen'}`
  } finally {
    serverLaedt.value = null
  }
}

async function reloadLernplattformen(): Promise<void> {
  lpListLoading.value = true
  lpListError.value = ''
  lpSelectedId.value = null
  try {
    lpListe.value = await fetchLernplattformen(authStore.schema)
    if (lpListe.value.length === 0) lpListError.value = 'Keine Lernplattformen gefunden.'
  } catch (e) {
    lpListError.value = e instanceof Error ? e.message : 'Fehler beim Laden der Lernplattformen'
    lpListe.value = []
  } finally {
    lpListLoading.value = false
  }
}

async function doLernplattformExport(): Promise<void> {
  if (lpSelectedId.value === null || lpAbschnittId.value === null) return
  lpLoading.value = true
  lpError.value = ''
  try {
    const plattform = lpListe.value.find(p => p.id === lpSelectedId.value)
    const bezeichnung   = plattform?.bezeichnung ?? String(lpSelectedId.value)
    const abschnittLbl  = schuleStore.loaded
      ? schuleStore.labelForId(lpAbschnittId.value)
      : String(lpAbschnittId.value)
    const { blob, filename } = await downloadLernplattformExport(
      authStore.schema,
      lpSelectedId.value,
      lpAbschnittId.value,
      lpFormat.value,
      bezeichnung,
      abschnittLbl,
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    lpError.value = e instanceof Error ? e.message : 'Fehler beim Exportieren'
  } finally {
    lpLoading.value = false
  }
}

async function loadData(): Promise<void> {
  const tile = activeTile.value
  if (!tile) return
  loadError.value = ''
  exportInfo.value = ''

  if (tile.id === 'schueler') {
    const students = selectedSchueler.value.length > 0
      ? selectedSchueler.value
      : filteredSchueler.value
    if (students.length === 0) {
      loadError.value = 'Keine Schüler zum Exportieren vorhanden.'
      return
    }
    if (selectedFields.value.length === 0) {
      loadError.value = 'Bitte mindestens ein Feld auswählen.'
      return
    }

    // Nur Endpunkte laden deren Felder auch selektiert sind
    const neededEndpoints = (tile.subEndpoints ?? [])
      .filter(ep => ep.fieldKeys.some(k => selectedFields.value.includes(k)))
      .map(ep => ep.path)

    loading.value = true
    exportProgress.value = 0
    exportDone.value = 0
    exportTotal.value = students.length
    try {
      const sf = selectedFields.value
      const needsOrt                    = sf.some(f => f === 'plz' || f === 'ort')
      const needsReligion               = sf.some(f => f === 'religionKuerzel' || f === 'religionBezeichnung')
      const needsSchulen                = sf.some(f => f === 'idVorherigeSchule' || f === 'idAufnehmendeSchule')
      const needsJahrgaenge             = sf.includes('idEntlassjahrgang')
      const needsEinschulungsarten      = sf.includes('grundschuleEinschulungsartID')
      const needsUebergangsempfehlungen = sf.includes('idKuerzelGrundschuleUebergangsempfehlung')
      const needsKgBesuchsdauer         = sf.includes('idDauerKindergartenbesuch')
      const needsKindergaerten          = sf.includes('idKindergarten')

      const needsHerkunft = sf.some(f => f === 'vorigeAllgHerkunft' || f === 'vorigeArtLetzteVersetzung')

      const nm = <T>() => Promise.resolve(null as unknown as Map<number, T>)
      const [enriched, orteById, religionenById, schulenById, jahrgaengeById,
             einschulungsartenById, uebergangsempfehlungenById, kgBesuchsdauerById, kindergartenById,
             herkunft] = await Promise.all([
        enrichSchueler(
          students,
          neededEndpoints,
          (done, total) => { exportDone.value = done; exportTotal.value = total; exportProgress.value = done / total },
        ),
        needsOrt                    ? fetchOrteById()                    : nm<OrtKatalogEintrag>(),
        needsReligion               ? fetchReligionenById()              : nm<ReligionKatalogEintrag>(),
        needsSchulen                ? fetchSchulenById()                 : nm<string>(),
        needsJahrgaenge             ? fetchJahrgaengeById()              : nm<string>(),
        needsEinschulungsarten      ? fetchEinschulungsartenById()       : nm<string>(),
        needsUebergangsempfehlungen ? fetchUebergangsempfehlungenById()  : nm<string>(),
        needsKgBesuchsdauer         ? fetchKindergartenbesuchsdauerById(): nm<string>(),
        needsKindergaerten          ? fetchKindergartenById()            : nm<string>(),
        needsHerkunft               ? fetchHerkunftKataloge()            : Promise.resolve(null as HerkunftKataloge | null),
      ])

      const herkunftKuerzel = herkunft && {
        arten: herkunftKuerzelById(herkunft.herkunftsarten),
        schulform: herkunftKuerzelById(herkunft.herkunftSchulform),
        sonstige: herkunftKuerzelById(herkunft.herkunftSonstige),
      }

      const resolved = enriched.map(row => {
        const r: Record<string, unknown> = { ...row }

        // Schulbesuchsfelder unter den Exportnamen ablegen, bevor IDs aufgelöst werden
        for (const [exportFeld, apiFeld] of Object.entries(SCHULBESUCH_API_FELDER)) {
          r[exportFeld] = r[apiFeld]
        }
        // Kürzel statt IDs, wie sie der Import annimmt
        if (herkunftKuerzel) {
          r.vorigeAllgHerkunft =
            herkunftKuerzel.schulform.get(r.idHerkunftSchulformVorherigeSchule as number)
            ?? herkunftKuerzel.sonstige.get(r.idHerkunftSonstigeVorherigeSchule as number)
            ?? ''
          r.vorigeArtLetzteVersetzung =
            herkunftKuerzel.arten.get(Number(r.idHerkunftsartVersetzungVorherigeSchule))
            ?? r.idHerkunftsartVersetzungVorherigeSchule ?? ''
        }
        // Kombinierter Schlüssel wie beim Import, z. B. „3D“
        r.entlassungAbschlussartID =
          `${r.schluesselAbschlussartBerufsbildendDieseSchule ?? ''}${r.schluesselAbschlussartAllgemeinbildendDieseSchule ?? ''}`

        if (orteById) {
          const entry = orteById.get(r.wohnortID as number)
          r.plz = entry?.plz ?? ''
          r.ort = entry?.ortsname ?? ''
        }

        const zusatz = String(r.hausnummerZusatz ?? '').trim()
        if (zusatz) r.hausnummer = `${String(r.hausnummer ?? '').trim()}${zusatz}`

        if (religionenById) {
          const rEntry = religionenById.get(r.religionID as number)
          r.religionKuerzel     = rEntry?.kuerzel     ?? ''
          r.religionBezeichnung = rEntry?.bezeichnung ?? ''
        }

        if (schulenById) {
          r.idVorherigeSchule   = schulenById.get(r.idVorherigeSchule   as number) ?? ''
          r.idAufnehmendeSchule = schulenById.get(r.idAufnehmendeSchule as number) ?? ''
        }
        if (jahrgaengeById)             r.idEntlassjahrgang                        = jahrgaengeById.get(r.idEntlassjahrgang                        as number) ?? ''
        if (einschulungsartenById)      r.grundschuleEinschulungsartID             = einschulungsartenById.get(r.grundschuleEinschulungsartID       as number) ?? ''
        if (uebergangsempfehlungenById) r.idKuerzelGrundschuleUebergangsempfehlung = uebergangsempfehlungenById.get(r.idKuerzelGrundschuleUebergangsempfehlung as number) ?? ''
        if (kgBesuchsdauerById)         r.idDauerKindergartenbesuch                = kgBesuchsdauerById.get(r.idDauerKindergartenbesuch            as number) ?? ''
        if (kindergartenById)           r.idKindergarten                           = kindergartenById.get(r.idKindergarten                         as number) ?? ''

        return r
      })

      const fieldLabelMap = Object.fromEntries((tile.fields ?? []).map(f => [f.key, f.label]))
      const exportCols = selectedFields.value.map(k => fieldLabelMap[k] ?? k)
      const exportData = resolved.map(row => {
        const r: Record<string, unknown> = {}
        for (const k of selectedFields.value) {
          r[fieldLabelMap[k] ?? k] = formatSchuelerValue(k, row[k])
        }
        return r
      })

      const date = new Date().toISOString().slice(0, 10)
      const filename = `schueler_export_${date}`
      format.value === 'csv'
        ? exportAsCsv(exportData, exportCols, `${filename}.csv`)
        : exportAsJson(exportData, exportCols, `${filename}.json`)
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : 'Fehler beim Exportieren'
    } finally {
      loading.value = false
      exportProgress.value = 0
      exportDone.value = 0
      exportTotal.value = 0
    }
    return
  }

  if (tile.id === 'erzieher') {
    await exportErzieher(tile)
    return
  }

  if (tile.id === 'betriebe') {
    await exportBetriebe(tile)
    return
  }

  if (tile.id === 'lehrer') {
    const teachers = selectedLehrer.value.length > 0 ? selectedLehrer.value : filteredLehrer.value
    if (teachers.length === 0) { loadError.value = 'Keine Lehrkräfte zum Exportieren vorhanden.'; return }
    if (selectedFields.value.length === 0) { loadError.value = 'Bitte mindestens ein Feld auswählen.'; return }

    const neededEndpoints = (tile.subEndpoints ?? [])
      .filter(ep => ep.fieldKeys.some(k => selectedFields.value.includes(k)))
      .map(ep => ep.path)

    loading.value = true
    exportProgress.value = 0
    exportDone.value = 0
    exportTotal.value = teachers.length
    try {
      const needsOrt = selectedFields.value.some(f => f === 'plz' || f === 'ort')
      const [enriched, orteById] = await Promise.all([
        neededEndpoints.length > 0
          ? enrichRecords(
              teachers,
              neededEndpoints,
              (done, total) => { exportDone.value = done; exportTotal.value = total; exportProgress.value = done / total },
            )
          : Promise.resolve(teachers),
        needsOrt ? fetchOrteById() : Promise.resolve(null as unknown as Map<number, OrtKatalogEintrag>),
      ])

      const enrichedRows = enriched.map(row => {
        const r: Record<string, unknown> = { ...row }
        if (orteById) {
          const entry = orteById.get(r.wohnortID as number)
          r.plz = entry?.plz ?? ''
          r.ort = entry?.ortsname ?? ''
        }
        const zusatz = String(r.hausnummerZusatz ?? '').trim()
        if (zusatz) r.hausnummer = `${String(r.hausnummer ?? '').trim()}${zusatz}`
        return r
      })

      const fieldLabelMap = Object.fromEntries((tile.fields ?? []).map(f => [f.key, f.label]))
      const exportCols = selectedFields.value.map(k => fieldLabelMap[k] ?? k)
      const exportData = enrichedRows.map(row => {
        const r: Record<string, unknown> = {}
        for (const k of selectedFields.value)
          r[fieldLabelMap[k] ?? k] = formatLehrerValue(k, row[k])
        return r
      })

      const date = new Date().toISOString().slice(0, 10)
      const filename = `lehrer_export_${date}`
      format.value === 'csv'
        ? exportAsCsv(exportData, exportCols, `${filename}.csv`)
        : exportAsJson(exportData, exportCols, `${filename}.json`)
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : 'Fehler beim Exportieren'
    } finally {
      loading.value = false
      exportProgress.value = 0
      exportDone.value = 0
      exportTotal.value = 0
    }
    return
  }

  if (!tile.endpoint) return
  loading.value = true
  try {
    data.value = await fetchForExport(tile.endpoint)
    if (data.value.length === 0) loadError.value = 'Keine Datensätze auf dem Server gefunden.'
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Fehler beim Laden der Daten'
    data.value = []
  } finally {
    loading.value = false
  }
}

async function exportErzieher(tile: ExportTile): Promise<void> {
  const students = selectedSchueler.value.length > 0 ? selectedSchueler.value : filteredSchueler.value
  if (students.length === 0) { loadError.value = 'Keine Schüler zum Exportieren vorhanden.'; return }
  if (selectedFields.value.length === 0) { loadError.value = 'Bitte mindestens ein Feld auswählen.'; return }

  loading.value = true
  exportProgress.value = 0
  exportDone.value = 0
  exportTotal.value = students.length
  try {
    const sf = selectedFields.value
    const needsArt       = sf.includes('erzieherart')
    const needsOrt       = sf.some(f => f === 'plz' || f === 'ort')
    const needsOrtsteil  = sf.includes('ortsteil')
    const needsNationen  = sf.some(f => f === 'staatsangehoerigkeit1' || f === 'staatsangehoerigkeit2')

    const nm = <T>() => Promise.resolve(null as unknown as Map<number, T>)
    const [erzieherJeSchueler, artenById, orteById, ortsteileById, nationenById] = await Promise.all([
      fetchErzieherFuerSchueler(
        students,
        (done, total) => { exportDone.value = done; exportTotal.value = total; exportProgress.value = done / total },
      ),
      needsArt      ? fetchErzieherartenById()        : nm<string>(),
      needsOrt      ? fetchOrteById()                 : nm<OrtKatalogEintrag>(),
      needsOrtsteil ? fetchOrtsteileById()            : nm<string>(),
      // Katalog optional: ohne allinone.json bleibt die Staatsangehörigkeit leer
      needsNationen ? fetchNationalitaetenIso3ById().catch(() => new Map<number, string>()) : nm<string>(),
    ])

    const nation = (p: ErzieherStammdaten | null) =>
      p?.idStaatsangehoerigkeit != null ? nationenById?.get(p.idStaatsangehoerigkeit) ?? '' : ''

    // Eine Zeile je Erzieher-Eintrag; Schüler ohne Erzieher werden nicht exportiert
    const rows: Record<string, unknown>[] = []
    let ohneErzieher = 0
    students.forEach((s, i) => {
      const eintraege = gruppiereErzieherEintraege(erzieherJeSchueler[i])
      if (eintraege.length === 0) { ohneErzieher++; return }
      for (const { id, person1: p1, person2: p2 } of eintraege) {
        const ort = p1.wohnortID != null ? orteById?.get(p1.wohnortID) : undefined
        rows.push({
          schuelerId:            s.id,
          nachname:              s.nachname,
          vorname:               s.vorname,
          geburtsdatum:          s.geburtsdatum ?? '',
          klasse:                s.klasse ?? '',
          jahrgang:              s.jahrgang ?? '',
          erzieherId:            id,
          erzieherart:           p1.idErzieherArt != null ? artenById?.get(p1.idErzieherArt) ?? '' : '',
          erhaeltAnschreiben:    p1.erhaeltAnschreiben === true ? 'Ja' : p1.erhaeltAnschreiben === false ? 'Nein' : '',
          bemerkungen:           p1.bemerkungen ?? '',
          anrede1:               p1.anrede ?? '',
          titel1:                p1.titel ?? '',
          nachname1:             p1.nachname ?? '',
          vorname1:              p1.vorname ?? '',
          email1:                p1.eMail ?? '',
          staatsangehoerigkeit1: nation(p1),
          anrede2:               p2?.anrede ?? '',
          titel2:                p2?.titel ?? '',
          nachname2:             p2?.nachname ?? '',
          vorname2:              p2?.vorname ?? '',
          email2:                p2?.eMail ?? '',
          staatsangehoerigkeit2: nation(p2),
          strassenname:          p1.strassenname ?? '',
          hausnummer:            p1.hausnummer ?? '',
          hausnummerZusatz:      p1.hausnummerZusatz ?? '',
          plz:                   ort?.plz ?? '',
          ort:                   ort?.ortsname ?? '',
          ortsteil:              p1.ortsteilID != null ? ortsteileById?.get(p1.ortsteilID) ?? '' : '',
        })
      }
    })

    if (rows.length === 0) {
      loadError.value = 'Für die gewählten Schüler sind keine Erzieher eingetragen.'
      return
    }

    const fieldLabelMap = Object.fromEntries((tile.fields ?? []).map(f => [f.key, f.label]))
    const exportCols = sf.map(k => fieldLabelMap[k] ?? k)
    const exportData = rows.map(row => {
      const r: Record<string, unknown> = {}
      for (const k of sf) r[fieldLabelMap[k] ?? k] = row[k]
      return r
    })

    const date = new Date().toISOString().slice(0, 10)
    const filename = `erzieher_export_${date}`
    format.value === 'csv'
      ? exportAsCsv(exportData, exportCols, `${filename}.csv`)
      : exportAsJson(exportData, exportCols, `${filename}.json`)

    exportInfo.value = `${rows.length} Erzieher-Einträge zu ${students.length - ohneErzieher} Schülern exportiert.`
      + (ohneErzieher > 0 ? ` ${ohneErzieher} Schüler ohne Erzieher wurden übersprungen.` : '')
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Fehler beim Exportieren'
  } finally {
    loading.value = false
    exportProgress.value = 0
    exportDone.value = 0
    exportTotal.value = 0
  }
}

async function exportBetriebe(tile: ExportTile): Promise<void> {
  const betriebe = selectedBetriebe.value.length > 0 ? selectedBetriebe.value : filteredBetriebe.value
  if (betriebe.length === 0) { loadError.value = 'Keine Betriebe zum Exportieren vorhanden.'; return }
  if (selectedFields.value.length === 0) { loadError.value = 'Bitte mindestens ein Feld auswählen.'; return }

  loading.value = true
  try {
    const sf = selectedFields.value
    const artenById = sf.includes('betriebsart')
      ? await fetchBetriebsartenById().catch(() => new Map<number, string>())
      : null

    const fieldLabelMap = Object.fromEntries((tile.fields ?? []).map(f => [f.key, f.label]))
    const exportCols = sf.map(k => fieldLabelMap[k] ?? k)
    const exportData = betriebe.map(b => {
      const row: Record<string, unknown> = {
        ...b,
        betriebsart: b.idBetriebsart != null ? artenById?.get(b.idBetriebsart) ?? '' : '',
      }
      const r: Record<string, unknown> = {}
      for (const k of sf) {
        const v = row[k]
        r[fieldLabelMap[k] ?? k] = BETRIEB_BOOL_FIELDS.has(k)
          ? (v === true ? 'Ja' : v === false ? 'Nein' : '')
          : v ?? ''
      }
      return r
    })

    const date = new Date().toISOString().slice(0, 10)
    const filename = `betriebe_export_${date}`
    format.value === 'csv'
      ? exportAsCsv(exportData, exportCols, `${filename}.csv`)
      : exportAsJson(exportData, exportCols, `${filename}.json`)
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Fehler beim Exportieren'
  } finally {
    loading.value = false
  }
}

function doExport(): void {
  const tile = activeTile.value
  if (!tile || data.value.length === 0 || selectedFields.value.length === 0) return
  const date     = new Date().toISOString().slice(0, 10)
  const filename = `${tile.id}_export_${date}`
  if (format.value === 'csv') {
    exportAsCsv(data.value, selectedFields.value, `${filename}.csv`)
  } else {
    exportAsJson(data.value, selectedFields.value, `${filename}.json`)
  }
}
</script>

<style scoped>
.export-view {
  padding: 5rem 1.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Exportseite: Abstände wie in den Import-Ansichten */
.export-view.export-detail {
  padding: 0.75rem 1.5rem;
  gap: 0.75rem;
}

/* Kopf der Exportseite mit Zurück-Button (wie in den Import-Ansichten) */
.table-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.table-header h2 {
  max-width: none;
  width: auto;
  margin: 0;
}

/* Kopf und Kacheln in derselben zentrierten Spalte wie in ImportView (max-width 1040px abzüglich Padding) */
h2,
.subtitle,
.export-cards {
  max-width: calc(1040px - 3rem);
  width: 100%;
  margin-left: auto;
  margin-right: auto;
}

h2 { margin-top: 0; margin-bottom: 0; font-size: 1.6rem; font-weight: 600; }

.subtitle {
  margin-top: -0.5rem;
  margin-bottom: 0.5rem;
  font-size: 1rem;
  color: var(--p-text-muted-color);
}

/* ── Kacheln ─────────────────────────────────────────────────────────────── */

.export-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

@media (max-width: 900px) {
  .export-cards { grid-template-columns: repeat(3, 1fr); }
}

@media (max-width: 640px) {
  .export-cards { grid-template-columns: repeat(2, 1fr); }
}

.export-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.6rem;
  min-height: 8rem;
  padding: 1.25rem 0.75rem;
  border: 2px solid var(--p-content-border-color);
  border-radius: 12px;
  cursor: pointer;
  background: var(--p-content-background);
  transition: border-color 0.15s, background 0.15s;
}

.export-card:hover:not(.coming-soon) {
  border-color: var(--p-primary-400);
}

.export-card.active {
  border-color: var(--p-primary-color);
  background: var(--p-primary-50);
}

.dark .export-card.active {
  background: color-mix(in srgb, var(--p-primary-color) 15%, transparent);
}

.export-card.coming-soon {
  opacity: 0.55;
  cursor: not-allowed;
  border-style: dashed;
}

.card-icon {
  font-size: 2.25rem;
  color: var(--p-primary-color);
}

.export-card.active .card-icon { color: var(--p-primary-700); }

.export-card strong { display: block; font-size: 1.05rem; line-height: 1.25; }

.coming-soon-badge {
  display: inline-block;
  margin-top: 0.35rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--p-text-muted-color);
  background: var(--p-surface-200, #e5e7eb);
  border-radius: 4px;
  padding: 0.15rem 0.5rem;
}

.dark .coming-soon-badge {
  background: var(--p-surface-700, #374151);
}

/* ── Konfig-Sektionen ────────────────────────────────────────────────────── */

.config-section {
  background: var(--p-content-background);
  border: 1px solid var(--p-content-border-color);
  border-radius: 10px;
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.section-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
}

.section-actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}

/* Feld-Sektionen (oberste Ebene: Stammdaten / Schulbesuchsdaten) */
.field-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.field-section-header {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--p-primary-color);
  padding: 0.25rem 0 0.15rem;
  border-bottom: 2px solid var(--p-primary-200, #93c5fd);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.dark .field-section-header {
  border-bottom-color: color-mix(in srgb, var(--p-primary-color) 40%, transparent);
}

/* Karten-Gitter für Gruppen */
.groups-grid {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.75rem;
  align-items: start;
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

/* Einzelne Gruppen-Karte */
.field-group-card {
  flex: 0 0 auto;
  min-width: 230px;
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
  background: var(--app-surface-subtle);
  padding: 0.6rem 0.85rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.field-group-card-header {
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--p-text-muted-color);
  padding-bottom: 0.25rem;
  border-bottom: 1px solid var(--p-content-border-color);
}

/* Vertikale Checkbox-Liste innerhalb einer Karte */
.field-list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  user-select: none;
}

/* Format-Auswahl */
.format-row {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.format-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
}

.format-option i { color: var(--p-primary-color); font-size: 0.95rem; }

.format-actions {
  margin-left: auto;
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

/* Export-Fortschritt */
.export-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.progress-text { white-space: nowrap; }

/* Schülerliste */
.list-empty,
.list-error {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  padding: 0.35rem 0;
}

.list-empty { color: var(--p-text-muted-color); }
.list-error { color: var(--p-red-500, #ef4444); }

.count-badge {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--p-text-muted-color);
  margin-left: 0.35rem;
}

.status-badge {
  display: inline-block;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 600;
}

.status-0  { background: #e0f2fe; color: #075985; }
.status-1  { background: #fef9c3; color: #854d0e; }
.status-2  { background: #dcfce7; color: #166534; }
.status-3  { background: #fef3c7; color: #92400e; }
.status-6  { background: #f3e8ff; color: #6b21a8; }
.status-8  { background: #f0fdf4; color: #166534; }
.status-9  { background: #fef2f2; color: #991b1b; }
.status-10 { background: #f1f5f9; color: #475569; }

.dark .status-0  { background: #0c4a6e; color: #7dd3fc; }
.dark .status-1  { background: #713f12; color: #fde68a; }
.dark .status-2  { background: #14532d; color: #86efac; }
.dark .status-3  { background: #78350f; color: #fcd34d; }
.dark .status-6  { background: #4c1d95; color: #d8b4fe; }
.dark .status-8  { background: #14532d; color: #86efac; }
.dark .status-9  { background: #7f1d1d; color: #fca5a5; }
.dark .status-10 { background: #1e293b; color: #94a3b8; }

.ptyp-LEHRKRAFT   { background: #dbeafe; color: #1e40af; }
.ptyp-SEKRETARIAT { background: #fef9c3; color: #854d0e; }
.ptyp-PERSONAL    { background: #f3e8ff; color: #6b21a8; }
.ptyp-EXTERN      { background: #ffedd5; color: #9a3412; }
.ptyp-SONSTIGE    { background: #f1f5f9; color: #475569; }
.sichtbar-ja      { background: #dcfce7; color: #166534; }
.sichtbar-nein    { background: #fef2f2; color: #991b1b; }

.dark .ptyp-LEHRKRAFT   { background: #1e3a8a; color: #93c5fd; }
.dark .ptyp-SEKRETARIAT { background: #713f12; color: #fde68a; }
.dark .ptyp-PERSONAL    { background: #4c1d95; color: #d8b4fe; }
.dark .ptyp-EXTERN      { background: #7c2d12; color: #fed7aa; }
.dark .ptyp-SONSTIGE    { background: #1e293b; color: #94a3b8; }
.dark .sichtbar-ja      { background: #14532d; color: #86efac; }
.dark .sichtbar-nein    { background: #7f1d1d; color: #fca5a5; }

:deep(.p-datatable thead th),
:deep(.p-datatable tbody td) {
  font-size: 0.875rem;
  padding: 0.35rem 0.6rem;
}

:deep(.p-datatable .p-paginator) {
  padding: 0.4rem 0.5rem;
  font-size: 0.875rem;
}

:deep(.p-datatable .p-paginator .p-paginator-page),
:deep(.p-datatable .p-paginator .p-paginator-first),
:deep(.p-datatable .p-paginator .p-paginator-prev),
:deep(.p-datatable .p-paginator .p-paginator-next),
:deep(.p-datatable .p-paginator .p-paginator-last) {
  min-width: 2rem;
  height: 2rem;
  font-size: 0.875rem;
}

:deep(.p-datatable .p-paginator .p-paginator-current) {
  font-size: 0.875rem;
}

:deep(.p-datatable .p-paginator .p-select) {
  font-size: 0.875rem;
}

:deep(.p-datatable .p-checkbox) {
  width: 17px;
  height: 17px;
}
:deep(.p-datatable .p-checkbox .p-checkbox-box) {
  width: 17px;
  height: 17px;
}
:deep(.p-datatable .p-checkbox .p-checkbox-icon) {
  font-size: 0.7rem;
  width: 0.7rem;
  height: 0.7rem;
}

:deep(.p-checkbox) {
  width: 16px;
  height: 16px;
}
:deep(.p-checkbox .p-checkbox-box) {
  width: 16px;
  height: 16px;
}
:deep(.p-checkbox .p-checkbox-icon) {
  display: none;
}
:deep(.p-checkbox:not(.p-checkbox-checked) .p-checkbox-box) {
  border-color: #888;
}

:deep(.section-actions .p-select .p-select-label),
:deep(.section-actions .p-multiselect .p-multiselect-label) {
  font-size: 0.875rem;
  padding: 0.3rem 0.4rem;
}
:deep(.section-actions .p-select .p-select-dropdown),
:deep(.section-actions .p-multiselect .p-multiselect-dropdown) {
  width: 1.75rem;
}
:deep(.section-actions .p-select .p-select-dropdown .p-icon),
:deep(.section-actions .p-multiselect .p-multiselect-dropdown .p-icon) {
  width: 0.75rem;
  height: 0.75rem;
}


:deep(.schueler-name-search) {
  width: 240px;
  font-size: 0.875rem;
  padding: 0.3rem 0.5rem;
}

:deep(.format-actions .p-button),
:deep(.section-actions .p-button) {
  font-size: 0.9rem;
  padding: 0.35rem 0.75rem;
}
:deep(.format-actions .p-button .p-button-icon),
:deep(.section-actions .p-button .p-button-icon) {
  font-size: 0.9rem;
}

/* Extra-kompakte Schülertabelle — Spezifität muss >= .p-datatable.p-datatable-sm .p-datatable-tbody > tr > td sein */
:global(.p-datatable.p-datatable-sm.compact-table .p-datatable-tbody > tr > td) {
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
}
:global(.p-datatable.p-datatable-sm.compact-table .p-datatable-thead > tr > th) {
  font-size: 0.875rem;
  padding: 0.35rem 0.5rem;
}
:global(.p-datatable.compact-table) {
  --p-checkbox-width: 1.1rem;
  --p-checkbox-height: 1.1rem;
  --p-checkbox-icon-size: 0.7rem;
}

/* ── SVWS-Server ─────────────────────────────────────────────────────────── */

.server-dateien {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.server-datei {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 8px;
  background: var(--app-surface-subtle);
  padding: 0.6rem 0.85rem;
}

.server-datei-icon {
  font-size: 1.4rem;
  color: var(--p-primary-color);
}

.server-datei-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  flex: 1;
  font-size: 0.95rem;
}

.server-datei-text span {
  font-size: 0.85rem;
  color: var(--p-text-muted-color);
}

/* ── Kataloge ────────────────────────────────────────────────────────────── */

.katalog-hint {
  margin: 0;
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

.katalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.5rem 1rem;
  padding: 0.25rem 0 0.5rem;
}

.katalog-fehler {
  margin: 0.25rem 0 0;
  padding-left: 1.25rem;
}

/* ── Lernplattformen ─────────────────────────────────────────────────────── */

.lernplattform-config {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding-top: 0.25rem;
}

.lernplattform-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.lernplattform-label {
  font-size: 0.95rem;
  font-weight: 500;
  min-width: 190px;
  color: var(--p-text-color);
}

.lernplattform-select-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.lp-format-options {
  display: flex;
  gap: 1rem;
  align-items: center;
}

</style>
