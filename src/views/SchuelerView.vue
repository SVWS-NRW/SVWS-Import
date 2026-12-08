<template>
  <div class="table-view">
    <div class="table-header">
      <div class="header-left">
        <Button
          icon="pi pi-arrow-left"
          text
          rounded
          @click="router.push({ name: 'import' })"
          aria-label="Zurück"
        />
        <h2>Schülerdaten</h2>
      </div>
    </div>

    <Tabs v-model:value="activeTab">
      <TabList>
        <Tab value="stammdaten">
          Stammdaten
          <Badge v-if="store.totalCount > 0" :value="store.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="schulbesuch">
          Schulbesuch
          <Badge v-if="sbStore.totalCount > 0" :value="sbStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="erzieher">
          Erzieherdaten
          <Badge v-if="ezStore.totalCount > 0" :value="ezStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="telefone">
          Telefone
          <Badge v-if="telefonStore.totalCount > 0" :value="telefonStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="lernabschnitte">
          Lernabschnittsdaten
          <Badge v-if="laStore.totalCount > 0" :value="laStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="vermerke">
          Vermerke
          <Badge v-if="vmStore.totalCount > 0" :value="vmStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="betriebe">
          Betriebe
          <Badge v-if="betriebStore.totalCount > 0" :value="betriebStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="einwilligungen">
          Einwilligungen
          <Badge v-if="ewStore.totalCount > 0" :value="ewStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="lernplattformen">
          Lernplattformen
          <Badge v-if="lpStore.totalCount > 0" :value="lpStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="sprachen">
          Sprachen
          <Badge v-if="sprachAnzahl > 0" :value="sprachAnzahl" severity="secondary" class="tab-badge" />
        </Tab>
        <Tab value="kaoa">
          KAoA
          <Badge v-if="kaoaStore.totalCount > 0" :value="kaoaStore.totalCount" severity="secondary" class="tab-badge" />
        </Tab>
      </TabList>

      <TabPanels>
        <!-- ── Stammdaten ─────────────────────────────────────────────── -->
        <TabPanel value="stammdaten">
          <div class="tab-content">
            <div class="tab-actions">
              <Select
                v-if="schuleStore.loaded"
                v-model="store.idSchuljahresabschnitt"
                :options="schuleStore.abschnitteOptions"
                optionLabel="label"
                optionValue="id"
                placeholder="Abschnitt wählen"
                style="width: 160px"
                size="small"
              />
              <InputNumber
                v-else
                v-model="store.idSchuljahresabschnitt"
                :min="1"
                size="small"
                style="width: 100px"
              />
              <ImportStats
                :total="store.totalCount"
                :valid="store.validCount"
                :errors="store.errorCount"
                :sent="store.sentCount"
              />
              <div class="action-buttons">
                <FileUpload
                  :key="fileKey"
                  mode="basic"
                  :auto="false"
                  :multiple="false"
                  accept=".csv,.xlsx,.xls,.dat"
                  chooseLabel="Datei laden"
                  chooseIcon="pi pi-folder-open"
                  :maxFileSize="10000000"
                  :disabled="parsing"
                  @select="onFileSelect"
                />
                <Select
                  v-model="duplikatModus"
                  :options="SCHUELER_DUPLIKAT_OPTIONEN"
                  optionLabel="label"
                  optionValue="value"
                  size="small"
                  :disabled="store.uploading"
                  v-tooltip.top="'Was passieren soll, wenn der Schüler bereits vorhanden ist (gleiche Schüler-ID oder gleicher Name und Geburtsdatum)'"
                  style="width: 270px"
                />
                <Button
                  :label="store.uploading ? `${store.uploadProgress} / ${store.uploadTotal}` : selectedCount > 0 ? `${selectedCount} senden` : 'Alles senden'"
                  icon="pi pi-upload"
                  size="small"
                  :disabled="store.validCount === 0 || store.uploading"
                  :loading="store.uploading"
                  @click="handleUploadAll"
                />
                <Button
                  :label="store.uploading ? 'Stoppen' : 'Leeren'"
                  :icon="store.uploading ? 'pi pi-stop' : 'pi pi-trash'"
                  :severity="store.uploading ? 'warn' : 'danger'"
                  text
                  size="small"
                  @click="store.uploading ? store.stopUpload() : confirmClear()"
                />
              </div>
            </div>

            <Message v-if="parseError" severity="error" :closable="true" @close="parseError = ''">
              {{ parseError }}
            </Message>
            <Message v-if="zielPruefungFehler && store.totalCount > 0" severity="warn" :closable="false">
              {{ zielPruefungFehler }}
              <Button label="Erneut prüfen" text size="small" :loading="zielPruefungLaeuft" @click="ladeZielKataloge" />
            </Message>
            <Message v-else-if="zielHinweise.length > 0" severity="warn" :closable="false">
              <div v-for="hinweis in zielHinweise" :key="hinweis">{{ hinweis }}</div>
              <Button label="Erneut prüfen" icon="pi pi-refresh" text size="small" :loading="zielPruefungLaeuft" @click="ladeZielKataloge" />
            </Message>
            <FehlendeOrteHinweis v-if="store.totalCount > 0" :pruefung="ortPruefung" />
            <Message v-if="uploadResult" :severity="uploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="uploadResult = null">
              {{ uploadResult.sent }} Schüler angelegt
              <span v-if="uploadResult.updated > 0">, {{ uploadResult.updated }} überschrieben</span>
              <span v-if="uploadResult.skipped > 0">, {{ uploadResult.skipped }} übersprungen (bereits vorhanden)</span>
              <span v-if="uploadResult.failed > 0">, {{ uploadResult.failed }} fehlgeschlagen</span>
              <ul v-if="uploadResult.ursachen.length > 0" class="fehler-ursachen">
                <li v-for="u in uploadResult.ursachen.slice(0, MAX_URSACHEN)" :key="u.meldung">
                  {{ u.anzahl }}×: {{ u.meldung }}
                </li>
                <li v-if="uploadResult.ursachen.length > MAX_URSACHEN">
                  {{ uploadResult.ursachen.length - MAX_URSACHEN }} weitere Ursachen: siehe Tooltip in der Spalte „Importstatus“
                </li>
              </ul>
            </Message>

            <ag-grid-vue
              :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
              :rowData="store.rows"
              :columnDefs="columnDefs"
              :defaultColDef="defaultColDef"
              :tooltipShowDelay="400"
              :rowClassRules="rowClassRules"
              :getRowId="getRowId"
              rowSelection="multiple"
              :suppressRowClickSelection="true"
              @cell-value-changed="onCellChanged"
              @grid-ready="onGridReady"
              @selection-changed="onSelectionChanged"
              :animateRows="true"
              :stopEditingWhenCellsLoseFocus="true"
            />

            <ColumnMappingDialog
              v-if="showMappingDialog"
              :unmappedHeaders="store.unmappedHeaders"
              :sampleRows="store.rows.slice(0, 3)"
              @confirm="onMappingConfirm"
              @skip="showMappingDialog = false"
            />
          </div>
        </TabPanel>

        <!-- ── Schulbesuch ────────────────────────────────────────────── -->
        <TabPanel value="schulbesuch">
          <div class="tab-content">
            <div class="tab-actions">
              <ImportStats
                :total="sbStore.totalCount"
                :valid="sbStore.validCount"
                :errors="sbStore.errorCount"
                :sent="sbStore.sentCount"
              />
              <div class="action-buttons">
                <Button
                  v-tooltip.top="'Schülerliste neu aus Datenbank laden'"
                  icon="pi pi-refresh"
                  severity="secondary"
                  size="small"
                  text
                  :loading="sbStore.lookupLoading"
                  @click="handleReloadLookup"
                />
                <FileUpload
                  :key="sbFileKey"
                  mode="basic"
                  :auto="false"
                  :multiple="false"
                  accept=".csv,.dat"
                  chooseLabel="Datei laden"
                  chooseIcon="pi pi-folder-open"
                  :maxFileSize="10000000"
                  :disabled="sbParsing"
                  @select="onSbFileSelect"
                />
                <Button
                  :label="sbStore.uploading ? `${sbStore.uploadProgress} / ${sbStore.uploadTotal}` : sbSelectedCount > 0 ? `${sbSelectedCount} senden` : 'Alles senden'"
                  icon="pi pi-upload"
                  size="small"
                  :disabled="sbStore.validCount === 0 || sbStore.uploading"
                  :loading="sbStore.uploading"
                  @click="handleSbUploadAll"
                />
                <Button
                  :label="sbStore.uploading ? 'Stoppen' : 'Leeren'"
                  :icon="sbStore.uploading ? 'pi pi-stop' : 'pi pi-trash'"
                  :severity="sbStore.uploading ? 'warn' : 'danger'"
                  text
                  size="small"
                  @click="sbStore.uploading ? sbStore.stopUpload() : confirmSbClear()"
                />
              </div>
            </div>

            <Message v-if="sbLookupError" severity="warn" :closable="true" @close="sbLookupError = ''">
              {{ sbLookupError }}
            </Message>
            <Message v-if="sbParseError" severity="error" :closable="true" @close="sbParseError = ''">
              {{ sbParseError }}
            </Message>
            <Message v-if="sbUploadResult" :severity="sbUploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="sbUploadResult = null">
              {{ sbUploadResult.sent }} Schulbesuchsdaten übertragen
              <span v-if="sbUploadResult.failed > 0">, {{ sbUploadResult.failed }} fehlgeschlagen</span>
            </Message>

            <Message v-if="sbStore.rows.length === 0" severity="info" :closable="false" class="hint-msg">
              CSV-Datei mit den Spalten <strong>Nachname</strong>, <strong>Vorname</strong>,
              <strong>Geburtsdatum</strong> und gewünschten Schulbesuchsfeldern laden.
              Der Schüler wird anhand dieser drei Pflichtfelder in der Datenbank gesucht.
            </Message>

            <ag-grid-vue
              v-if="sbStore.rows.length > 0"
              :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
              :rowData="sbStore.rows"
              :columnDefs="sbColumnDefs"
              :defaultColDef="defaultColDef"
              :tooltipShowDelay="400"
              :rowClassRules="sbRowClassRules"
              :getRowId="getSbRowId"
              rowSelection="multiple"
              :suppressRowClickSelection="true"
              @cell-value-changed="onSbCellChanged"
              @grid-ready="onSbGridReady"
              @selection-changed="onSbSelectionChanged"
              :animateRows="true"
              :stopEditingWhenCellsLoseFocus="true"
            />
          </div>
        </TabPanel>

        <!-- ── Erzieherdaten ──────────────────────────────────────────── -->
        <TabPanel value="erzieher">
          <div class="tab-content">
            <div class="tab-actions">
              <ImportStats
                :total="ezStore.totalCount"
                :valid="ezStore.validCount"
                :errors="ezStore.errorCount"
                :sent="ezStore.sentCount"
              />
              <div class="action-buttons">
                <Button
                  v-tooltip.top="'Schülerliste und Erzieherarten neu aus Datenbank laden'"
                  icon="pi pi-refresh"
                  severity="secondary"
                  size="small"
                  text
                  :loading="ezStore.lookupLoading"
                  @click="handleEzReloadLookup"
                />
                <Select
                  v-model="ezDuplikatModus"
                  :options="EZ_DUPLIKAT_OPTIONEN"
                  optionLabel="label"
                  optionValue="value"
                  size="small"
                  :disabled="ezStore.uploading"
                  v-tooltip.top="'Was passieren soll, wenn die 1. Person beim Schüler bereits als Erzieher eingetragen ist'"
                  style="width: 270px"
                />
                <FileUpload
                  :key="ezFileKey"
                  mode="basic"
                  :auto="false"
                  :multiple="false"
                  accept=".csv,.dat"
                  chooseLabel="Datei laden"
                  chooseIcon="pi pi-folder-open"
                  :maxFileSize="10000000"
                  :disabled="ezParsing"
                  @select="onEzFileSelect"
                />
                <Button
                  :label="ezStore.uploading ? `${ezStore.uploadProgress} / ${ezStore.uploadTotal}` : ezSelectedCount > 0 ? `${ezSelectedCount} senden` : 'Alles senden'"
                  icon="pi pi-upload"
                  size="small"
                  :disabled="ezStore.validCount === 0 || ezStore.uploading"
                  :loading="ezStore.uploading"
                  @click="handleEzUploadAll"
                />
                <Button
                  :label="ezStore.uploading ? 'Stoppen' : 'Leeren'"
                  :icon="ezStore.uploading ? 'pi pi-stop' : 'pi pi-trash'"
                  :severity="ezStore.uploading ? 'warn' : 'danger'"
                  text
                  size="small"
                  @click="ezStore.uploading ? ezStore.stopUpload() : confirmEzClear()"
                />
              </div>
            </div>

            <Message v-if="ezInfo" severity="info" :closable="true" @close="ezInfo = ''">
              {{ ezInfo }}
            </Message>
            <Message v-if="ezLookupError" severity="warn" :closable="true" @close="ezLookupError = ''">
              {{ ezLookupError }}
            </Message>
            <Message v-if="ezParseError" severity="error" :closable="true" @close="ezParseError = ''">
              {{ ezParseError }}
            </Message>
            <FehlendeOrteHinweis v-if="ezStore.rows.length > 0" :pruefung="ezOrtPruefung" />
            <Message v-if="ezUploadResult" :severity="ezUploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="ezUploadResult = null">
              {{ ezUploadResult.sent }} Erzieher-Einträge angelegt
              <span v-if="ezUploadResult.updated > 0">, {{ ezUploadResult.updated }} überschrieben</span>
              <span v-if="ezUploadResult.skipped > 0">, {{ ezUploadResult.skipped }} übersprungen (bereits vorhanden)</span>
              <span v-if="ezUploadResult.failed > 0">, {{ ezUploadResult.failed }} fehlgeschlagen</span>
            </Message>

            <Message v-if="ezStore.rows.length === 0" severity="info" :closable="false" class="hint-msg">
              CSV-Datei (z.&nbsp;B. <strong>schueler-erzieher.csv</strong>) oder den Schild-NRW-Export
              <strong>SchuelerErzieher.dat</strong> laden. Der Schüler wird anhand von
              <strong>Nachname</strong>, <strong>Vorname</strong> und <strong>Geburtsdatum</strong> gesucht.
              Eine Zeile entspricht einem Erzieher-Eintrag mit bis zu zwei Personen.
            </Message>

            <ag-grid-vue
              v-if="ezStore.rows.length > 0"
              :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
              :rowData="ezStore.rows"
              :columnDefs="ezColumnDefs"
              :defaultColDef="defaultColDef"
              :tooltipShowDelay="400"
              :rowClassRules="ezRowClassRules"
              :getRowId="getEzRowId"
              rowSelection="multiple"
              :suppressRowClickSelection="true"
              @cell-value-changed="onEzCellChanged"
              @grid-ready="onEzGridReady"
              @selection-changed="onEzSelectionChanged"
              :animateRows="true"
              :stopEditingWhenCellsLoseFocus="true"
            />
          </div>
        </TabPanel>

        <!-- ── Lernabschnittsdaten ────────────────────────────────────────── -->
        <TabPanel value="lernabschnitte">
          <div class="tab-content">
            <div class="tab-actions">
              <ImportStats
                :total="laStore.totalCount"
                :valid="laStore.validCount"
                :errors="laStore.errorCount"
                :sent="laStore.sentCount"
              />
              <div class="action-buttons">
                <Button
                  v-tooltip.top="'Schülerliste, Schuljahresabschnitte und Kataloge neu aus Datenbank laden'"
                  icon="pi pi-refresh"
                  severity="secondary"
                  size="small"
                  text
                  :loading="laStore.lookupLoading"
                  @click="handleLaReloadLookup"
                />
                <Select
                  v-model="laDuplikatModus"
                  :options="LA_DUPLIKAT_OPTIONEN"
                  optionLabel="label"
                  optionValue="value"
                  size="small"
                  :disabled="laStore.uploading"
                  v-tooltip.top="'Was passieren soll, wenn der Schüler im Schuljahresabschnitt bereits einen Lernabschnitt hat'"
                  style="width: 290px"
                />
                <FileUpload
                  :key="laFileKey"
                  mode="basic"
                  :auto="false"
                  :multiple="false"
                  accept=".csv,.dat"
                  chooseLabel="Datei laden"
                  chooseIcon="pi pi-folder-open"
                  :maxFileSize="10000000"
                  :disabled="laParsing"
                  @select="onLaFileSelect"
                />
                <Button
                  :label="laStore.uploading ? `${laStore.uploadProgress} / ${laStore.uploadTotal}` : laSelectedCount > 0 ? `${laSelectedCount} senden` : 'Alles senden'"
                  icon="pi pi-upload"
                  size="small"
                  :disabled="laStore.validCount === 0 || laStore.uploading"
                  :loading="laStore.uploading"
                  @click="handleLaUploadAll"
                />
                <Button
                  :label="laStore.uploading ? 'Stoppen' : 'Leeren'"
                  :icon="laStore.uploading ? 'pi pi-stop' : 'pi pi-trash'"
                  :severity="laStore.uploading ? 'warn' : 'danger'"
                  text
                  size="small"
                  @click="laStore.uploading ? laStore.stopUpload() : confirmLaClear()"
                />
              </div>
            </div>

            <Message v-if="laInfo" severity="info" :closable="true" @close="laInfo = ''">
              {{ laInfo }}
            </Message>
            <Message v-if="laLookupError" severity="warn" :closable="true" @close="laLookupError = ''">
              {{ laLookupError }}
            </Message>
            <Message v-if="laParseError" severity="error" :closable="true" @close="laParseError = ''">
              {{ laParseError }}
            </Message>
            <Message v-if="laUploadResult" :severity="laUploadResult.failed > 0 ? 'warn' : 'success'" :closable="true" @close="laUploadResult = null">
              {{ laUploadResult.updated }} Lernabschnitte aktualisiert
              <span v-if="laUploadResult.sent > 0">, {{ laUploadResult.sent }} angelegt</span>
              <span v-if="laUploadResult.skipped > 0">, {{ laUploadResult.skipped }} übersprungen (bereits vorhanden)</span>
              <span v-if="laUploadResult.failed > 0">, {{ laUploadResult.failed }} fehlgeschlagen</span>
            </Message>

            <Message v-if="laStore.rows.length === 0" severity="info" :closable="false" class="hint-msg">
              CSV-Datei (z.&nbsp;B. <strong>schueler-lernabschnitte.csv</strong>) oder den Schild-NRW-Export
              <strong>SchuelerLernabschnittsdaten.dat</strong> laden. Der Schüler wird anhand von
              <strong>Nachname</strong>, <strong>Vorname</strong> und <strong>Geburtsdatum</strong> (oder der Schüler-ID) gesucht.
              Eine Zeile entspricht dem Lernabschnitt eines Schülers in einem Schuljahresabschnitt.
              Importiert werden kann nur in Schuljahresabschnitte, die im SVWS-Server bereits vorhanden sind.
              Hat der Schüler dort noch keinen Lernabschnitt, wird er angelegt.
            </Message>

            <ag-grid-vue
              v-if="laStore.rows.length > 0"
              :class="[isDark ? 'ag-theme-quartz-dark' : 'ag-theme-quartz', 'data-table']"
              :rowData="laStore.rows"
              :columnDefs="laColumnDefs"
              :defaultColDef="defaultColDef"
              :tooltipShowDelay="400"
              :rowClassRules="laRowClassRules"
              :getRowId="getLaRowId"
              rowSelection="multiple"
              :suppressRowClickSelection="true"
              @cell-value-changed="onLaCellChanged"
              @grid-ready="onLaGridReady"
              @selection-changed="onLaSelectionChanged"
              :animateRows="true"
              :stopEditingWhenCellsLoseFocus="true"
            />
          </div>
        </TabPanel>

        <!-- ── Telefone ─────────────────────────────────────────────── -->
        <TabPanel value="telefone">
          <TelefoneImportTab />
        </TabPanel>

        <!-- ── Vermerke ─────────────────────────────────────────────── -->
        <TabPanel value="vermerke">
          <VermerkeImportTab />
        </TabPanel>

        <!-- ── Betriebe ──────────────────────────────────────────────── -->
        <TabPanel value="betriebe">
          <SchuelerBetriebeImportTab />
        </TabPanel>

        <!-- ── Einwilligungen ─────────────────────────────────────────── -->
        <TabPanel value="einwilligungen">
          <ZustimmungImportTab
            :store="ewStore"
            eintragLabel="Einwilligungsart"
            :eintragSpalten="['einwilligungsart', 'einwilligung']"
            :idSpalten="['idEinwilligung', 'idEinwilligungsart']"
            beispieldatei="schueler-einwilligungen.csv"
            hinweis="Die Einwilligungsart muss im Katalog der Schule vorhanden sein (Bezeichnung oder Schlüssel)."
          />
        </TabPanel>

        <!-- ── Lernplattformen ────────────────────────────────────────── -->
        <TabPanel value="lernplattformen">
          <ZustimmungImportTab
            :store="lpStore"
            eintragLabel="Lernplattform"
            :eintragSpalten="['lernplattform']"
            :idSpalten="['idLernplattform']"
            beispieldatei="schueler-lernplattformen.csv"
            hinweis="„Zugestimmt“ ist die Einwilligung zur Nutzung. Benutzername und Initialkennwort können noch nicht importiert werden."
          />
        </TabPanel>

        <!-- ── Sprachen ─────────────────────────────────────────────── -->
        <TabPanel value="sprachen">
          <SprachenImportTab />
        </TabPanel>

        <!-- ── KAoA ─────────────────────────────────────────────── -->
        <TabPanel value="kaoa">
          <KAoAImportTab />
        </TabPanel>
      </TabPanels>
    </Tabs>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { AgGridVue } from '@ag-grid-community/vue3'
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model'
import { ModuleRegistry, type ColDef, type GetRowIdParams, type CellValueChangedEvent, type GridReadyEvent, type GridApi } from '@ag-grid-community/core'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import Message from 'primevue/message'
import Badge from 'primevue/badge'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import { useSchuelerStore, type SchuelerDuplikatModus, type SchuelerUploadErgebnis } from '@/stores/schueler'
import { useSchuleStore } from '@/stores/schule'
import { useSchulbesuchStore } from '@/stores/schulbesuch'
import { useErzieherStore, type DuplikatModus } from '@/stores/erzieher'
import { useLernabschnitteStore, type LernabschnittDuplikatModus, type LernabschnittUploadErgebnis } from '@/stores/lernabschnitte'
import { useDarkMode } from '@/composables/useDarkMode'
import { type SchuelerImportRow } from '@/models/Schueler'
import { type SchuelerSchulbesuchImportRow } from '@/models/SchuelerSchulbesuch'
import { type SchuelerErzieherImportRow } from '@/models/SchuelerErzieher'
import { type SchuelerLernabschnittImportRow } from '@/models/SchuelerLernabschnitt'
import ImportStats from '@/components/ImportStats.vue'
import ZustimmungImportTab from '@/components/person/ZustimmungImportTab.vue'
import VermerkeImportTab from '@/components/schueler/VermerkeImportTab.vue'
import SprachenImportTab from '@/components/schueler/SprachenImportTab.vue'
import KAoAImportTab from '@/components/schueler/KAoAImportTab.vue'
import TelefoneImportTab from '@/components/schueler/TelefoneImportTab.vue'
import SchuelerBetriebeImportTab from '@/components/schueler/SchuelerBetriebeImportTab.vue'
import { useSchuelerBetriebeStore } from '@/stores/schuelerBetriebe'
import { useTelefoneStore } from '@/stores/telefone'
import { useKAoAStore } from '@/stores/kaoa'
import { useSprachbelegungenStore, useSprachpruefungenStore } from '@/stores/sprachen'
import { useVermerkeStore } from '@/stores/vermerke'
import { useEinwilligungenStore, useSchuelerLernplattformenStore } from '@/stores/zustimmungen'
import ColumnMappingDialog from '@/components/ColumnMappingDialog.vue'
import FehlendeOrteHinweis from '@/components/orte/FehlendeOrteHinweis.vue'
import { useFehlendeOrte } from '@/composables/useFehlendeOrte'
import { parseSchuelerCsv } from '@/utils/csvParser'
import { pruefeKlassenUndJahrgaenge } from '@/utils/schuelerZuordnung'
import { fetchKlassenDetails, fetchJahrgaenge, buildKlassenMap, buildJahrgaengeMap } from '@/services/svwsService'
import { toAppError } from '@/services/errorService'
import { abschnittLabel } from '@/models/Schule'
import { parseSchuelerXlsx } from '@/utils/xlsxParser'
import { parseSchuelerSchulbesuchCsv, parseSchuelerErzieherCsv, istErzieherDatei, parseSchuelerLernabschnittCsv, istLernabschnittDatei } from '@/utils/csvParser'

ModuleRegistry.registerModules([ClientSideRowModelModule])

const router = useRouter()
const store = useSchuelerStore()
const schuleStore = useSchuleStore()
const sbStore = useSchulbesuchStore()
const ezStore = useErzieherStore()
const laStore = useLernabschnitteStore()
const vmStore = useVermerkeStore()
const kaoaStore = useKAoAStore()
const telefonStore = useTelefoneStore()
const betriebStore = useSchuelerBetriebeStore()
const sprachbelegungStore = useSprachbelegungenStore()
const sprachpruefungStore = useSprachpruefungenStore()
const sprachAnzahl = computed(() => sprachbelegungStore.totalCount + sprachpruefungStore.totalCount)
const ewStore = useEinwilligungenStore()
const lpStore = useSchuelerLernplattformenStore()
const confirm = useConfirm()
const { isDark } = useDarkMode()

const activeTab = ref('stammdaten')

// ── Stammdaten ────────────────────────────────────────────────────────────────

const uploadResult = ref<SchuelerUploadErgebnis | null>(null)
const MAX_URSACHEN = 5

const SCHUELER_DUPLIKAT_OPTIONEN: { label: string; value: SchuelerDuplikatModus }[] = [
  { label: 'Vorhandene Schüler überspringen',  value: 'ueberspringen' },
  { label: 'Vorhandene Schüler überschreiben', value: 'ueberschreiben' },
  { label: 'Schüler immer neu anlegen',        value: 'neu' },
]
const duplikatModus = ref<SchuelerDuplikatModus>('ueberspringen')
const parseError = ref('')
const parsing = ref(false)
const fileKey = ref(0)
const showMappingDialog = ref(false)
const gridApi = ref<GridApi | null>(null)
const selectedCount = ref(0)

function onGridReady(params: GridReadyEvent): void {
  gridApi.value = params.api
}

function onSelectionChanged(): void {
  selectedCount.value = gridApi.value?.getSelectedRows().length ?? 0
}

async function onFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  // Erzieher-Datei versehentlich bei den Stammdaten geladen → im Tab „Erzieherdaten“ einlesen
  if (!/\.(xlsx|xls)$/i.test(file.name) && await istErzieherDatei(file)) {
    fileKey.value++
    activeTab.value = 'erzieher'
    await onEzFileSelect({ files: [file] })
    ezInfo.value = `„${file.name}“ enthält Erzieherdaten und wurde deshalb im Tab „Erzieherdaten“ geladen.`
    return
  }
  // Lernabschnitts-Datei versehentlich bei den Stammdaten geladen → im Tab „Lernabschnittsdaten“ einlesen
  if (!/\.(xlsx|xls)$/i.test(file.name) && await istLernabschnittDatei(file)) {
    fileKey.value++
    activeTab.value = 'lernabschnitte'
    await onLaFileSelect({ files: [file] })
    laInfo.value = `„${file.name}“ enthält Lernabschnittsdaten und wurde deshalb im Tab „Lernabschnittsdaten“ geladen.`
    return
  }
  parsing.value = true
  parseError.value = ''
  try {
    const isXlsx = /\.(xlsx|xls)$/i.test(file.name)
    const { rows, unmappedHeaders } = isXlsx ? await parseSchuelerXlsx(file) : await parseSchuelerCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    store.setRows(rows, unmappedHeaders)
    store.validateAll()
    if (unmappedHeaders.length > 0) showMappingDialog.value = true
    // Neu laden, damit inzwischen angelegte Klassen und Orte berücksichtigt werden
    ladeZielKataloge()
    ortPruefung.laden()
  } catch (e) {
    parseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    parsing.value = false
  }
}

onMounted(() => {
  if (!schuleStore.loaded) return
  const defaultId = schuleStore.aktuellerAbschnittId ?? schuleStore.abschnitteOptions[0]?.id ?? null
  if (defaultId !== null) store.idSchuljahresabschnitt = defaultId
})

const defaultColDef: ColDef = {
  editable: (params) => !params.data._sent,
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 80,
}

// ── Vorabprüfung Klassen/Jahrgänge ────────────────────────────────────────────
const zielKataloge = ref<{ klassen: Map<string, number>; jahrgaenge: Map<string, number> } | null>(null)
const zielPruefungLaeuft = ref(false)
const zielPruefungFehler = ref('')
let zielAnfrage = 0

async function ladeZielKataloge(): Promise<void> {
  const anfrage = ++zielAnfrage
  const abschnittId = store.idSchuljahresabschnitt
  // Ergebnisse eines früher gewählten Abschnitts nicht stehen lassen
  zielKataloge.value = null
  zielPruefungFehler.value = ''
  if (store.totalCount === 0 || !abschnittId) {
    zielPruefungLaeuft.value = false
    return
  }
  zielPruefungLaeuft.value = true
  try {
    const [klassen, jahrgaenge] = await Promise.all([fetchKlassenDetails(abschnittId), fetchJahrgaenge()])
    if (anfrage !== zielAnfrage) return
    zielKataloge.value = { klassen: buildKlassenMap(klassen), jahrgaenge: buildJahrgaengeMap(jahrgaenge) }
  } catch (e) {
    if (anfrage !== zielAnfrage) return
    zielPruefungFehler.value = `Klassen und Jahrgänge konnten nicht geprüft werden: ${toAppError(e).messageUser}`
  }
  zielPruefungLaeuft.value = false
}

// immediate: beim Zurückkehren auf die Seite sind die Zeilen noch geladen
watch(() => store.idSchuljahresabschnitt, ladeZielKataloge, { immediate: true })

const zielHinweise = computed(() => {
  if (!zielKataloge.value) return []
  const abschnitt = schuleStore.abschnittForId(store.idSchuljahresabschnitt)
  return pruefeKlassenUndJahrgaenge(
    store.rows.filter(r => r._valid && !r._sent),
    { ...zielKataloge.value, abschnittBezeichnung: abschnitt && abschnittLabel(abschnitt) },
  )
})

// ── Vorabprüfung Wohnorte ─────────────────────────────────────────────────────
const ortPruefung = useFehlendeOrte(
  computed(() => store.rows),
  (id, plz, ort) => store.updateRow(id, { plz, ort }),
)

// Zellfarben hängen vom Ortskatalog ab, den AG Grid nicht beobachtet
watch(ortPruefung.fehlende, () => {
  gridApi.value?.refreshCells({ columns: ['plz', 'ort'], force: true })
})

function ortZellStil(p: { data?: SchuelerImportRow }) {
  return ortPruefung.ortFehlt(p.data) ? { background: isDark.value ? '#78350f' : '#fef3c7' } : null
}

function withHeaderTooltips<T>(defs: ColDef<T>[]): ColDef<T>[] {
  return defs.map(c => ({ ...c, headerTooltip: c.headerTooltip ?? c.headerName }))
}

const columnDefs = computed<ColDef<SchuelerImportRow>[]>(() => {
  const has = (field: keyof SchuelerImportRow) =>
    store.rows.some(r => r[field] !== '')

  return withHeaderTooltips([
    {
      field: 'nachname',
      headerName: 'Nachname',
      pinned: 'left',
      flex: 1.5,
      minWidth: 120,
      checkboxSelection: true,
      headerCheckboxSelection: true,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Nachname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    {
      field: 'vorname',
      headerName: 'Vorname',
      pinned: 'left',
      flex: 1.5,
      minWidth: 120,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Vorname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    { field: 'geburtsdatum',              headerName: 'Geburtsdatum',           width: 140, pinned: 'left' },
    { field: 'schuelerId',                headerName: 'Schüler-ID',             width: 110, pinned: 'left', hide: !has('schuelerId'),
      cellStyle: (p) => p.data?._errors.some(e => e.startsWith('Schüler-ID')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
    { field: 'alleVornamen',              headerName: 'Alle Vornamen',          width: 150 },
    { field: 'geburtsname',               headerName: 'Geburtsname',            width: 130 },
    { field: 'geburtsort',                headerName: 'Geburtsort',             width: 120 },
    { field: 'geburtsland',               headerName: 'Geburtsland',            width: 120,  hide: !has('geburtsland') },
    { field: 'geschlecht',                headerName: 'Geschlecht',             width: 110 },
    { field: 'staatsangehoerigkeitID',    headerName: 'Staatsangehörigkeit',    width: 170 },
    { field: 'staatsangehoerigkeit2ID',   headerName: 'Staatsangehörigkeit 2',  width: 170,  hide: !has('staatsangehoerigkeit2ID') },
    { field: 'religionID',                headerName: 'Konfession',             width: 160 },
    { field: 'religionKuerzel',           headerName: 'Konfessionskürzel',      width: 140,  hide: !has('religionKuerzel') },
    { field: 'druckeKonfessionAufZeugnisse', headerName: 'Konfession/Zeugnis', width: 150,  hide: !has('druckeKonfessionAufZeugnisse') },
    { field: 'religionanmeldung',         headerName: 'Anmeld. Religion',       width: 150,  hide: !has('religionanmeldung') },
    { field: 'religionabmeldung',         headerName: 'Abmeld. Religion',       width: 150,  hide: !has('religionabmeldung') },
    { field: 'hatMigrationshintergrund',  headerName: 'Migrationshintergrund',  width: 170,  hide: !has('hatMigrationshintergrund') },
    { field: 'zuzugsjahr',                headerName: 'Zuzugsjahr',             width: 110,  hide: !has('zuzugsjahr') },
    { field: 'verkehrspracheFamilie',     headerName: 'Verkehrssprache',        width: 150,  hide: !has('verkehrspracheFamilie') },
    { field: 'geburtslandVater',          headerName: 'Geburtsland Vater',      width: 150,  hide: !has('geburtslandVater') },
    { field: 'geburtslandMutter',         headerName: 'Geburtsland Mutter',     width: 150,  hide: !has('geburtslandMutter') },
    { field: 'strassenname',              headerName: 'Straße',                 width: 180 },
    { field: 'hausnummer',                headerName: 'Hausnr.',                width: 90 },
    { field: 'hausnummerZusatz',          headerName: 'Hausnr. Zusatz',         width: 120,  hide: !has('hausnummerZusatz') },
    { field: 'plz',                       headerName: 'PLZ',                    width: 80,   cellStyle: ortZellStil },
    { field: 'ort',                       headerName: 'Ort',                    width: 130,  cellStyle: ortZellStil },
    { field: 'ortsteil',                  headerName: 'Ortsteil',               width: 110 },
    { field: 'telefon',                   headerName: 'Telefon',                width: 140 },
    { field: 'telefonMobil',              headerName: 'Mobiltelefon',           width: 140,  hide: !has('telefonMobil') },
    { field: 'email',                     headerName: 'E-Mail',                 width: 180 },
    { field: 'emailSchule',               headerName: 'E-Mail Schule',          width: 180,  hide: !has('emailSchule') },
    { field: 'klasse',                    headerName: 'Klasse',                 width: 100 },
    { field: 'jahrgang',                  headerName: 'Jahrgang',               width: 110 },
    { field: 'schulgliederung',           headerName: 'Schulgliederung',        width: 150 },
    { field: 'anmeldedatum',              headerName: 'Anmeldedatum',           width: 150 },
    { field: 'aufnahmedatum',             headerName: 'Aufnahmedatum',          width: 150 },
    { field: 'beginnBildungsgang',        headerName: 'Beginn Bildungsgang',    width: 170 },
    { field: 'dauerBildungsgang',         headerName: 'Dauer Bildungsgang',     width: 140,  hide: !has('dauerBildungsgang') },
    { field: 'externeSchulNr',            headerName: 'Externe Schulnr.',       width: 140,  hide: !has('externeSchulNr') },
    { field: 'beruf',                     headerName: 'Beruf',                  width: 130,  hide: !has('beruf') },
    {
      field: 'status',
      headerName: 'Schülerstatus',
      width: 140,
      hide: !has('status'),
      valueFormatter: (p: { value: string }) => {
        const labels: Record<string, string> = {
          '0': 'Aufnahme', '1': 'Warteliste', '2': 'Aktiv',
          '3': 'Beurlaubt', '6': 'Extern', '8': 'Abschluss',
          '9': 'Abgang', '10': 'Ehemalige',
        }
        return labels[p.value] ?? p.value
      },
    },
    { field: 'hatMasernimpfnachweis',     headerName: 'Masernimpfnachweis',     width: 160,  hide: !has('hatMasernimpfnachweis') },
    { field: 'keineAuskunftAnDritte',     headerName: 'Keine Auskunft',         width: 130,  hide: !has('keineAuskunftAnDritte') },
    { field: 'erhaeltSchuelerBAFOEG',     headerName: 'Schüler-BAföG',          width: 130,  hide: !has('erhaeltSchuelerBAFOEG') },
    { field: 'erhaeltMeisterBAFOEG',      headerName: 'Meister-BAföG',          width: 130,  hide: !has('erhaeltMeisterBAFOEG') },
    {
      headerName: 'Importstatus',
      width: 140,
      editable: false,
      cellRenderer: (params: { data: SchuelerImportRow }) => {
        const title = params.data._errors.join('; ').replace(/"/g, '&quot;')
        if (params.data._result === 'uebersprungen') return `<span style="color:#f59e0b" title="${title}">⏭ Übersprungen</span>`
        if (params.data._result === 'ueberschrieben') return '<span style="color:#3b82f6">✎ Überschrieben</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Angelegt</span>'
        if (params.data._errors.length > 0) return `<span style="color:#ef4444" title="${title}">✖ Fehler</span>`
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      headerName: '',
      width: 60,
      editable: false,
      sortable: false,
      filter: false,
      cellRenderer: (params: { data: SchuelerImportRow }) =>
        params.data._sent
          ? ''
          : `<button onclick="window.__deleteSchueler('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
    },
    ...store.unmappedHeaders.map(header => ({
      headerName: header,
      headerClass: 'col-unmapped-header',
      cellClass: 'col-unmapped-cell',
      editable: false,
      width: 130,
      sortable: true,
      filter: true,
      valueGetter: (params: { data?: SchuelerImportRow }) => params.data?._rawData?.[header] ?? '',
    })),
  ])
})

const rowClassRules = {
  'row-sent': (params: { data: SchuelerImportRow }) => params.data._sent,
  'row-error': (params: { data: SchuelerImportRow }) => !params.data._valid && !params.data._sent,
}

function getRowId(params: GetRowIdParams<SchuelerImportRow>): string {
  return params.data._id
}

function onCellChanged(event: CellValueChangedEvent<SchuelerImportRow>): void {
  if (event.data) {
    store.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue })
  }
}

;(window as unknown as Record<string, unknown>).__deleteSchueler = (id: string) => {
  store.deleteRow(id)
}

function onMappingConfirm(mapping: Record<string, string>): void {
  showMappingDialog.value = false
  store.applyColumnMapping(mapping)
}

async function handleUploadAll(): Promise<void> {
  uploadResult.value = null
  const selected = gridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  uploadResult.value = await store.uploadAll(selectedIds, duplikatModus.value)
}

function confirmClear(): void {
  confirm.require({
    message: 'Alle Schülerdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { store.clear(); fileKey.value++ },
  })
}

// ── Schulbesuch ───────────────────────────────────────────────────────────────

const sbParseError = ref('')
const sbParsing = ref(false)
const sbLookupError = ref('')
const sbUploadResult = ref<{ sent: number; failed: number } | null>(null)
const sbGridApi = ref<GridApi | null>(null)
const sbFileKey = ref(0)
const sbSelectedCount = ref(0)

function onSbGridReady(params: GridReadyEvent): void {
  sbGridApi.value = params.api
}

function onSbSelectionChanged(): void {
  sbSelectedCount.value = sbGridApi.value?.getSelectedRows().length ?? 0
}

async function onSbFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  sbParsing.value = true
  sbParseError.value = ''
  sbLookupError.value = ''
  try {
    const rows = await parseSchuelerSchulbesuchCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')

    if (!sbStore.lookupLoaded) {
      const result = await sbStore.loadSchuelerLookup()
      if (result.error) sbLookupError.value = `Schülerliste konnte nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
    }

    sbStore.setRows(rows)
  } catch (e) {
    sbParseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    sbParsing.value = false
  }
}

async function handleReloadLookup(): Promise<void> {
  sbLookupError.value = ''
  const result = await sbStore.loadSchuelerLookup(true)
  if (result.error) {
    sbLookupError.value = result.error
  } else if (sbStore.rows.length > 0) {
    sbStore.resolveAndValidate()
  }
}

async function handleSbUploadAll(): Promise<void> {
  sbUploadResult.value = null
  const selected = sbGridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  sbUploadResult.value = await sbStore.uploadAll(selectedIds)
}

function confirmSbClear(): void {
  confirm.require({
    message: 'Alle Schulbesuch-Importdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { sbStore.clear(); sbFileKey.value++ },
  })
}

function onSbCellChanged(event: CellValueChangedEvent<SchuelerSchulbesuchImportRow>): void {
  if (event.data) {
    sbStore.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue })
  }
}

;(window as unknown as Record<string, unknown>).__deleteSchulbesuch = (id: string) => {
  sbStore.deleteRow(id)
}

function getSbRowId(params: GetRowIdParams<SchuelerSchulbesuchImportRow>): string {
  return params.data._id
}

const sbRowClassRules = {
  'row-sent':  (params: { data: SchuelerSchulbesuchImportRow }) => params.data._sent,
  'row-error': (params: { data: SchuelerSchulbesuchImportRow }) => !params.data._valid && !params.data._sent,
}

const sbColumnDefs = computed<ColDef<SchuelerSchulbesuchImportRow>[]>(() => {
  const has = (field: keyof SchuelerSchulbesuchImportRow) =>
    sbStore.rows.some(r => !!r[field])

  return withHeaderTooltips([
    {
      field: 'nachname',
      headerName: 'Nachname',
      pinned: 'left',
      width: 140,
      checkboxSelection: true,
      headerCheckboxSelection: true,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Nachname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    {
      field: 'vorname',
      headerName: 'Vorname',
      pinned: 'left',
      width: 130,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Vorname')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    {
      field: 'geburtsdatum',
      headerName: 'Geburtsdatum',
      pinned: 'left',
      width: 130,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Geburtsdatum')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    {
      headerName: 'Abgleich',
      width: 110,
      pinned: 'left',
      editable: false,
      sortable: false,
      filter: false,
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    // ── Vorige Schule ─────────────────────────────────────────────────────────
    {
      field: 'vorherigeSchule',
      headerName: 'Vorige Schule (Schulnr.)',
      width: 180,
      hide: !has('vorherigeSchule'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const nr = params.data.vorherigeSchule?.trim()
        if (!nr) return ''
        switch (params.data._vorherigeSchuleStatus) {
          case 'found': return `${nr} <span style="color:#22c55e" title="Schule gefunden">✔</span>`
          case 'new':   return `${nr} <span style="color:#f59e0b" title="Schule wird neu angelegt">+neu</span>`
          default:      return nr
        }
      },
    },
    {
      field: 'vorigeAllgHerkunft', headerName: 'Herkunft / Schulform vor. Sch.', width: 210,
      hide: !has('vorigeAllgHerkunft'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.vorigeAllgHerkunft?.trim()
        if (!v) return ''
        switch (params.data._herkunftStatus) {
          case 'schulform':  return `${v} <span style='color:#22c55e' title='Schulform der sonstigen Schule'>✔</span>`
          case 'sonstige':   return `${v} <span style='color:#f59e0b' title='Ohne Schulnummer gilt „kein Schulbesuch“: Eine gespeicherte vorherige Schule wird entfernt'>⚠ ohne Schule</span>`
          case 'abgeleitet': return `${v} <span style='color:#94a3b8' title='Wird nicht übertragen: Die Schulform ergibt sich aus der Schule'>– wird nicht übertragen</span>`
          case 'invalid':    return `${v} <span style='color:#ef4444' title='Kein gültiger Katalogwert'>✘</span>`
          default:           return v
        }
      },
    },
    { field: 'vorigeEntlassdatum',        headerName: 'Entlassung vorige Schule', width: 170, hide: !has('vorigeEntlassdatum') },
    {
      field: 'vorigeEntlassjahrgang', headerName: 'Entlassjahrgang vor. Sch.', width: 170,
      hide: !has('vorigeEntlassjahrgang'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const jg = params.data.vorigeEntlassjahrgang?.trim()
        if (!jg) return ''
        switch (params.data._vorigeEntlassJahrgangStatus) {
          case 'valid':               return `${jg} <span style='color:#22c55e' title='Gültiger Jahrgang'>✔</span>`
          case 'invalid_for_schulform': return `${jg} <span style='color:#f59e0b' title='Jahrgang nicht für die Schulform der Vorgängerschule gültig'>⚠</span>`
          case 'invalid_kuerzel':     return `${jg} <span style='color:#ef4444' title='Kein gültiges Jahrgangs-Kürzel'>✘</span>`
          default:                    return jg
        }
      },
    },
    {
      field: 'vorigeArtLetzteVersetzung', headerName: 'Art letzte Versetzung', width: 180,
      hide: !has('vorigeArtLetzteVersetzung'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.vorigeArtLetzteVersetzung?.trim()
        if (!v) return ''
        switch (params.data._versetzungStatus) {
          case 'valid':   return `${v} <span style='color:#22c55e' title='Gültige Versetzungsart'>✔</span>`
          case 'invalid': return `${v} <span style='color:#ef4444' title='Unbekannt oder mehrdeutig'>✘</span>`
          default:        return v
        }
      },
    },
    {
      field: 'vorigeEntlassgrundID', headerName: 'Entlassgrund vor. Sch.', width: 160,
      hide: !has('vorigeEntlassgrundID'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.vorigeEntlassgrundID?.trim()
        if (!v) return ''
        return params.data._vorigeEntlassgrundStatus === 'invalid'
          ? `${v} <span style='color:#ef4444' title='Entlassgrund nicht im Katalog'>✘</span>`
          : `${v} <span style='color:#22c55e' title='Gültige ID'>✔</span>`
      },
    },
    { field: 'vorigeBemerkung',           headerName: 'Bemerkung vorige Schule', width: 180,  hide: !has('vorigeBemerkung') },
    { field: 'vorigeAbschlussartID',      headerName: 'Abschluss vorige Schule', width: 170,  hide: !has('vorigeAbschlussartID') },
    {
      field: 'vorigeAbschlussartBerufsbildend', headerName: 'Abschluss BBild. vor. Sch.', width: 195,
      hide: !has('vorigeAbschlussartBerufsbildend'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.vorigeAbschlussartBerufsbildend?.trim()
        if (!v) return ''
        return `${v} <span style='color:#94a3b8' title='Wird nicht übertragen: Die SVWS-API hat dafür kein Feld'>– wird nicht übertragen</span>`
      },
    },
    // ── Entlassung von dieser Schule ──────────────────────────────────────────
    { field: 'entlassungDatum',           headerName: 'Entlassungsdatum',        width: 150,  hide: !has('entlassungDatum') },
    {
      field: 'entlassjahrgang', headerName: 'Entlassjahrgang', width: 150,
      hide: !has('entlassjahrgang'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const jg = params.data.entlassjahrgang?.trim()
        if (!jg) return ''
        return params.data._entlassJahrgangStatus === 'invalid'
          ? `${jg} <span style='color:#ef4444' title='Kein gültiger Jahrgang für diese Schule'>✘</span>`
          : `${jg} <span style='color:#22c55e' title='Gültiger Jahrgang'>✔</span>`
      },
    },
    {
      field: 'entlassungGrundID', headerName: 'Entlassungsgrund', width: 150,
      hide: !has('entlassungGrundID'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.entlassungGrundID?.trim()
        if (!v) return ''
        return params.data._entlassungGrundStatus === 'invalid'
          ? `${v} <span style='color:#ef4444' title='Entlassgrund nicht im Katalog'>✘</span>`
          : `${v} <span style='color:#22c55e' title='Gültige ID'>✔</span>`
      },
    },
    {
      field: 'entlassungAbschlussartID', headerName: 'Abschluss Entlassung', width: 160,
      hide: !has('entlassungAbschlussartID'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.entlassungAbschlussartID?.trim()
        if (!v) return ''
        return params.data._entlassAbschlussStatus === 'invalid'
          ? `${v} <span style='color:#ef4444' title='Kein gültiger Abschlussschlüssel'>✘</span>`
          : `${v} <span style='color:#22c55e' title='Gültiger Abschlussschlüssel'>✔</span>`
      },
    },
    // ── Aufnehmende Schule ────────────────────────────────────────────────────
    {
      field: 'aufnehmendeSchule', headerName: 'Aufnehmende Schule (Schulnr.)', width: 190,
      hide: !has('aufnehmendeSchule'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const nr = params.data.aufnehmendeSchule?.trim()
        if (!nr) return ''
        switch (params.data._aufnehmendeSchuleStatus) {
          case 'found': return `${nr} <span style='color:#22c55e' title='Schule gefunden'>✔</span>`
          case 'new':   return `${nr} <span style='color:#f59e0b' title='Schule wird neu angelegt'>+neu</span>`
          default:      return nr
        }
      },
    },
    { field: 'aufnehmendWechseldatum',    headerName: 'Wechseldatum aufnehm.',   width: 160,  hide: !has('aufnehmendWechseldatum') },
    { field: 'aufnehmendBestaetigt',      headerName: 'Wechsel bestätigt',       width: 140,  hide: !has('aufnehmendBestaetigt') },
    // ── Grundschule ───────────────────────────────────────────────────────────
    { field: 'grundschuleEinschulungsjahr',             headerName: 'Einschulungsjahr GS',        width: 160,  hide: !has('grundschuleEinschulungsjahr') },
    { field: 'grundschuleEinschulungsartID',             headerName: 'Einschulungsart GS (ID)',     width: 170,  hide: !has('grundschuleEinschulungsartID') },
    { field: 'idGrundschuleJahreEingangsphase',          headerName: 'Jahre Eingangsphase (ID)',    width: 175,  hide: !has('idGrundschuleJahreEingangsphase') },
    {
      field: 'kuerzelGrundschuleUebergangsempfehlung', headerName: 'Übergangsempfehlung GS', width: 175,
      hide: !has('kuerzelGrundschuleUebergangsempfehlung'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.kuerzelGrundschuleUebergangsempfehlung?.trim()
        if (!v) return ''
        return params.data._uebergangsempfehlungStatus === 'invalid'
          ? `${v} <span style='color:#ef4444' title='Kürzel ungültig oder Katalog nicht geladen (Uebergangsempfehlung)'>✘</span>`
          : `${v} <span style='color:#22c55e' title='Gültiges Kürzel'>✔</span>`
      },
    },
    // ── Sekundarstufe ─────────────────────────────────────────────────────────
    { field: 'sekIWechsel',               headerName: 'Wechsel Sek I',           width: 120,  hide: !has('sekIWechsel') },
    { field: 'sekIErsteSchulform',        headerName: 'Erste Schulform Sek I',   width: 160,  hide: !has('sekIErsteSchulform') },
    { field: 'sekIIWechsel',              headerName: 'Wechsel Sek II',          width: 120,  hide: !has('sekIIWechsel') },
    // ── Kindergarten ──────────────────────────────────────────────────────────
    { field: 'idDauerKindergartenbesuch', headerName: 'Dauer Kindergarten (ID)', width: 170,  hide: !has('idDauerKindergartenbesuch') },
    {
      field: 'kindergartenBezeichnung', headerName: 'Kindergarten', width: 180,
      hide: !has('kindergartenBezeichnung'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.kindergartenBezeichnung?.trim()
        if (!v) return ''
        switch (params.data._kindergartenStatus) {
          case 'invalid_schulform': return `${v} <span style='color:#94a3b8' title='Schulform der Schule hat keine Primarstufe – Feld wird ignoriert'>–</span>`
          case 'new':               return `${v} <span style='color:#f59e0b' title='Kindergarten wird neu angelegt'>+neu</span>`
          case 'found':             return `${v} <span style='color:#22c55e' title='Kindergarten gefunden'>✔</span>`
          default:                  return v
        }
      },
    },
    // ── Sprachförderung ───────────────────────────────────────────────────────
    { field: 'verpflichtungSprachfoerderkurs',       headerName: 'Sprachförderpflicht',    width: 155, hide: !has('verpflichtungSprachfoerderkurs') },
    { field: 'teilnahmeSprachfoerderkurs',           headerName: 'Sprachförderteilnahme',  width: 165, hide: !has('teilnahmeSprachfoerderkurs') },
    {
      field: 'schluesselHoechsterSchulabschluss', headerName: 'Höchster Abschluss', width: 150,
      hide: !has('schluesselHoechsterSchulabschluss'),
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        const v = params.data.schluesselHoechsterSchulabschluss?.trim()
        if (!v) return ''
        return params.data._hoechsterAbschlussStatus === 'invalid'
          ? `${v} <span style='color:#ef4444' title='Kein gültiger Schlüssel (SchulabschlussAllgemeinbildend)'>✘</span>`
          : `${v} <span style='color:#22c55e' title='Gültiger Schlüssel'>✔</span>`
      },
    },
    {
      headerName: 'Importstatus',
      width: 110,
      editable: false,
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) => {
        if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
        if (!params.data._valid) return `<span style="color:#ef4444" title="${params.data._errors.join('; ')}">✖ Fehler</span>`
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      headerName: '',
      width: 50,
      editable: false,
      sortable: false,
      filter: false,
      cellRenderer: (params: { data: SchuelerSchulbesuchImportRow }) =>
        params.data._sent
          ? ''
          : `<button onclick="window.__deleteSchulbesuch('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
    },
  ])
})

// ── Erzieherdaten ─────────────────────────────────────────────────────────────

const ezParseError = ref('')
const ezParsing = ref(false)
const ezLookupError = ref('')
const ezUploadResult = ref<{ sent: number; updated: number; skipped: number; failed: number } | null>(null)
const EZ_DUPLIKAT_OPTIONEN: { label: string; value: DuplikatModus }[] = [
  { label: 'Vorhandene Erzieher überspringen',  value: 'ueberspringen' },
  { label: 'Vorhandene Erzieher überschreiben', value: 'ueberschreiben' },
  { label: 'Erzieher zusätzlich anlegen',       value: 'zusaetzlich' },
]
const ezDuplikatModus = ref<DuplikatModus>('ueberspringen')
const ezGridApi = ref<GridApi | null>(null)
const ezFileKey = ref(0)
const ezSelectedCount = ref(0)
const ezInfo = ref('')

function onEzGridReady(params: GridReadyEvent): void {
  ezGridApi.value = params.api
}

function onEzSelectionChanged(): void {
  ezSelectedCount.value = ezGridApi.value?.getSelectedRows().length ?? 0
}

// ── Vorabprüfung Wohnorte der Erzieher ────────────────────────────────────────
const ezOrtPruefung = useFehlendeOrte(
  computed(() => ezStore.rows),
  (id, plz, ort) => ezStore.updateRow(id, { plz, ort }),
  // Der Store gleicht Wohnorte mit seinem eigenen Ortskatalog ab, auch beim Senden
  () => ezStore.ladeOrte(),
)

function ezOrtZellStil(p: { data?: SchuelerErzieherImportRow }) {
  return ezOrtPruefung.ortFehlt(p.data) ? { background: isDark.value ? '#78350f' : '#fef3c7' } : null
}

// Zellfarben und ⚠ hängen vom Ortskatalog ab, den AG Grid nicht beobachtet
watch(ezOrtPruefung.fehlende, () => {
  ezGridApi.value?.refreshCells({ columns: ['plz', 'ort'], force: true })
})

async function onEzFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  ezParsing.value = true
  ezParseError.value = ''
  ezLookupError.value = ''
  ezInfo.value = ''
  try {
    const rows = await parseSchuelerErzieherCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    if (!ezStore.lookupLoaded) {
      const result = await ezStore.loadSchuelerLookup()
      if (result.error) ezLookupError.value = `Schülerliste konnte nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
    }
    ezStore.setRows(rows)
    // Neu laden, damit inzwischen angelegte Orte berücksichtigt werden
    ezOrtPruefung.laden()
  } catch (e) {
    ezParseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    ezParsing.value = false
  }
}

async function handleEzReloadLookup(): Promise<void> {
  ezLookupError.value = ''
  const result = await ezStore.loadSchuelerLookup(true)
  if (result.error) {
    ezLookupError.value = result.error
  } else if (ezStore.rows.length > 0) {
    ezStore.resolveAndValidate()
  }
}

async function handleEzUploadAll(): Promise<void> {
  ezUploadResult.value = null
  const selected = ezGridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  ezUploadResult.value = await ezStore.uploadAll(selectedIds, ezDuplikatModus.value)
  ezGridApi.value?.refreshCells({ force: true })
}

function confirmEzClear(): void {
  confirm.require({
    message: 'Alle Erzieher-Importdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { ezStore.clear(); ezFileKey.value++ },
  })
}

function onEzCellChanged(event: CellValueChangedEvent<SchuelerErzieherImportRow>): void {
  if (event.data) {
    ezStore.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue })
    ezGridApi.value?.refreshCells({ force: true })
  }
}

;(window as unknown as Record<string, unknown>).__deleteErzieher = (id: string) => {
  ezStore.deleteRow(id)
}

function getEzRowId(params: GetRowIdParams<SchuelerErzieherImportRow>): string {
  return params.data._id
}

const ezRowClassRules = {
  'row-sent':  (params: { data: SchuelerErzieherImportRow }) => params.data._sent,
  'row-error': (params: { data: SchuelerErzieherImportRow }) => !params.data._valid && !params.data._sent,
}

const ezColumnDefs = computed<ColDef<SchuelerErzieherImportRow>[]>(() => {
  const has = (field: keyof SchuelerErzieherImportRow) => ezStore.rows.some(r => !!r[field])
  return withHeaderTooltips([
    {
      field: 'nachname', headerName: 'Nachname', pinned: 'left', width: 140,
      checkboxSelection: true, headerCheckboxSelection: true,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('Nachname des Schülers')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null,
    },
    { field: 'vorname',      headerName: 'Vorname',      pinned: 'left', width: 130 },
    { field: 'geburtsdatum', headerName: 'Geburtsdatum', pinned: 'left', width: 130 },
    { field: 'schuelerId',   headerName: 'Schüler-ID',   pinned: 'left', width: 110, hide: !has('schuelerId'),
      cellStyle: (p) => p.data?._errors.some(e => e.startsWith('Schüler-ID')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerErzieherImportRow }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Name/Geburtsdatum passen nicht zur Schüler-ID">✖ ID passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    {
      field: 'erzieherart', headerName: 'Erzieherart', width: 170,
      cellRenderer: (params: { data: SchuelerErzieherImportRow; value: string }) => {
        if (params.data._erzieherartStatus === 'new')
          return `<span style="color:#3b82f6" title="Unbekannte Erzieherart — wird beim Senden im Katalog angelegt">${params.value} ✚</span>`
        return params.value ?? ''
      },
    },
    // 1. Person
    { field: 'anrede1',   headerName: 'Anrede 1',   width: 100 },
    { field: 'titel1',    headerName: 'Titel 1',    width: 90,  hide: !has('titel1') },
    { field: 'nachname1', headerName: 'Nachname 1', width: 140,
      cellStyle: (p) => p.data?._errors.some(e => e.includes('1. Person')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
    { field: 'vorname1',  headerName: 'Vorname 1',  width: 130 },
    { field: 'email1',    headerName: 'E-Mail 1',   width: 180, hide: !has('email1') },
    { field: 'staatsangehoerigkeit1', headerName: 'Staatsang. 1', width: 120, hide: !has('staatsangehoerigkeit1'),
      cellStyle: (p) => p.data?._errors.some(e => e.includes('(1. Person)')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
    // 2. Person
    { field: 'anrede2',   headerName: 'Anrede 2',   width: 100, hide: !has('anrede2') },
    { field: 'titel2',    headerName: 'Titel 2',    width: 90,  hide: !has('titel2') },
    { field: 'nachname2', headerName: 'Nachname 2', width: 140, hide: !has('nachname2') },
    { field: 'vorname2',  headerName: 'Vorname 2',  width: 130, hide: !has('vorname2') },
    { field: 'email2',    headerName: 'E-Mail 2',   width: 180, hide: !has('email2') },
    { field: 'staatsangehoerigkeit2', headerName: 'Staatsang. 2', width: 120, hide: !has('staatsangehoerigkeit2'),
      cellStyle: (p) => p.data?._errors.some(e => e.includes('(2. Person)')) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null },
    // Adresse
    { field: 'strassenname',     headerName: 'Straße',         width: 180 },
    { field: 'hausnummer',       headerName: 'Hausnr.',        width: 90 },
    { field: 'hausnummerZusatz', headerName: 'Hausnr. Zusatz', width: 120, hide: !has('hausnummerZusatz') },
    { field: 'plz',              headerName: 'PLZ',            width: 80, cellStyle: ezOrtZellStil },
    {
      field: 'ort', headerName: 'Ort', width: 140, cellStyle: ezOrtZellStil,
      cellRenderer: (params: { data: SchuelerErzieherImportRow; value: string }) => {
        if (params.data._wohnortStatus === 'not_found')
          return `<span style="color:#f59e0b" title="PLZ/Ort nicht im Ortskatalog — Adresse wird ohne Wohnort gespeichert">${params.value} ⚠</span>`
        return params.value ?? ''
      },
    },
    { field: 'ortsteil',           headerName: 'Ortsteil',     width: 120, hide: !has('ortsteil') },
    { field: 'erhaeltAnschreiben', headerName: 'Anschreiben',  width: 115 },
    { field: 'bemerkungen',        headerName: 'Bemerkungen',  width: 180, hide: !has('bemerkungen') },
    {
      headerName: 'Importstatus', width: 130, editable: false,
      cellRenderer: (params: { data: SchuelerErzieherImportRow }) => {
        const title = params.data._errors.join('; ').replace(/"/g, '&quot;')
        if (params.data._result === 'uebersprungen') return `<span style="color:#f59e0b" title="${title}">⏭ Übersprungen</span>`
        if (params.data._sent && params.data._errors.length) return `<span style="color:#f59e0b" title="${title}">⚠ Teilweise</span>`
        if (params.data._result === 'ueberschrieben') return '<span style="color:#3b82f6">✎ Überschrieben</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Gesendet</span>'
        if (!params.data._valid) return `<span style="color:#ef4444" title="${title}">✖ Fehler</span>`
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerErzieherImportRow }) =>
        params.data._sent
          ? ''
          : `<button onclick="window.__deleteErzieher('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
    },
  ])
})

// ── Lernabschnittsdaten ───────────────────────────────────────────────────────

const laParseError = ref('')
const laParsing = ref(false)
const laLookupError = ref('')
const laUploadResult = ref<LernabschnittUploadErgebnis | null>(null)
const LA_DUPLIKAT_OPTIONEN: { label: string; value: LernabschnittDuplikatModus }[] = [
  { label: 'Vorhandene Lernabschnitte überschreiben', value: 'ueberschreiben' },
  { label: 'Vorhandene Lernabschnitte überspringen',  value: 'ueberspringen' },
]
const laDuplikatModus = ref<LernabschnittDuplikatModus>('ueberschreiben')
const laGridApi = ref<GridApi | null>(null)
const laFileKey = ref(0)
const laSelectedCount = ref(0)
const laInfo = ref('')

function onLaGridReady(params: GridReadyEvent): void {
  laGridApi.value = params.api
}

function onLaSelectionChanged(): void {
  laSelectedCount.value = laGridApi.value?.getSelectedRows().length ?? 0
}

async function onLaFileSelect(event: { files: File[] }): Promise<void> {
  const file = event.files[0]
  if (!file) return
  laParsing.value = true
  laParseError.value = ''
  laLookupError.value = ''
  laInfo.value = ''
  try {
    const rows = await parseSchuelerLernabschnittCsv(file)
    if (rows.length === 0) throw new Error('Keine Datensätze gefunden')
    if (!laStore.lookupLoaded) {
      const result = await laStore.loadSchuelerLookup()
      if (result.error) laLookupError.value = `Schülerliste und Kataloge konnten nicht geladen werden: ${result.error} — Abgleich nicht möglich.`
    }
    await laStore.setRows(rows)
  } catch (e) {
    laParseError.value = e instanceof Error ? e.message : 'Fehler beim Einlesen der Datei'
  } finally {
    laParsing.value = false
  }
}

async function handleLaReloadLookup(): Promise<void> {
  laLookupError.value = ''
  const result = await laStore.loadSchuelerLookup(true)
  if (result.error) {
    laLookupError.value = result.error
  } else if (laStore.rows.length > 0) {
    laStore.resolveAndValidate()
    // Zeilen werden in place geprüft → Zellen und Zeilenfarben neu zeichnen
    laGridApi.value?.redrawRows()
  }
}

async function handleLaUploadAll(): Promise<void> {
  laUploadResult.value = null
  const selected = laGridApi.value?.getSelectedRows() ?? []
  const selectedIds = selected.length > 0 ? new Set(selected.map((r: { _id: string }) => r._id)) : undefined
  laUploadResult.value = await laStore.uploadAll(selectedIds, laDuplikatModus.value)
  laGridApi.value?.redrawRows()
}

function confirmLaClear(): void {
  confirm.require({
    message: 'Alle Lernabschnitts-Importdaten verwerfen?',
    header: 'Bestätigung',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Ja, leeren',
    rejectLabel: 'Abbrechen',
    accept: () => { laStore.clear(); laFileKey.value++ },
  })
}

async function onLaCellChanged(event: CellValueChangedEvent<SchuelerLernabschnittImportRow>): Promise<void> {
  if (event.data) {
    await laStore.updateRow(event.data._id, { [event.colDef.field as string]: event.newValue ?? '' })
    laGridApi.value?.redrawRows()
  }
}

;(window as unknown as Record<string, unknown>).__deleteLernabschnitt = (id: string) => {
  laStore.deleteRow(id)
}

function getLaRowId(params: GetRowIdParams<SchuelerLernabschnittImportRow>): string {
  return params.data._id
}

const laRowClassRules = {
  'row-sent':  (params: { data: SchuelerLernabschnittImportRow }) => params.data._sent,
  'row-error': (params: { data: SchuelerLernabschnittImportRow }) => !params.data._valid && !params.data._sent,
}

const laColumnDefs = computed<ColDef<SchuelerLernabschnittImportRow>[]>(() => {
  const has = (field: keyof SchuelerLernabschnittImportRow) => laStore.rows.some(r => !!r[field])
  const fehlerStyle = (feld: string) =>
    (p: { data?: SchuelerLernabschnittImportRow }) => p.data?._fehlerFelder.includes(feld) ? { background: isDark.value ? '#7f1d1d' : '#fee2e2' } : null
  const col = (field: keyof SchuelerLernabschnittImportRow & string, headerName: string, width: number, immer = false): ColDef<SchuelerLernabschnittImportRow> =>
    ({ field, headerName, width, hide: !immer && !has(field), cellStyle: fehlerStyle(field) })
  // Abschlüsse übernimmt der SVWS-Server derzeit nicht per PATCH → nur anzeigen
  const nurAnzeige = (field: 'abschlussAllgemein' | 'abschlussBerufsbildend', headerName: string): ColDef<SchuelerLernabschnittImportRow> => ({
    field, headerName, width: 190, editable: false, hide: !has(field),
    headerTooltip: `${headerName} – wird derzeit nicht übertragen (vom SVWS-Server per API nicht unterstützt)`,
    cellRenderer: (params: { value: string }) => params.value
      ? `<span style="color:#94a3b8" title="Wird nicht übertragen – der SVWS-Server übernimmt Abschlüsse derzeit nicht über die API">${params.value} –</span>`
      : '',
  })
  return withHeaderTooltips([
    {
      field: 'nachname', headerName: 'Nachname', pinned: 'left', width: 140,
      checkboxSelection: true, headerCheckboxSelection: true, cellStyle: fehlerStyle('nachname'),
    },
    { field: 'vorname',      headerName: 'Vorname',      pinned: 'left', width: 130, cellStyle: fehlerStyle('vorname') },
    { field: 'geburtsdatum', headerName: 'Geburtsdatum', pinned: 'left', width: 130, cellStyle: fehlerStyle('geburtsdatum') },
    { field: 'schuelerId',   headerName: 'Schüler-ID',   pinned: 'left', width: 110, hide: !has('schuelerId'), cellStyle: fehlerStyle('schuelerId') },
    {
      headerName: 'Abgleich', width: 120, pinned: 'left', editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerLernabschnittImportRow }) => {
        switch (params.data._lookupStatus) {
          case 'ok':        return `<span style="color:#22c55e" title="ID: ${params.data._schuelerId}">✔ Gefunden</span>`
          case 'not_found': return '<span style="color:#ef4444">✖ Nicht gefunden</span>'
          case 'ambiguous': return '<span style="color:#f59e0b">⚠ Nicht eindeutig</span>'
          case 'mismatch':  return '<span style="color:#ef4444" title="Name/Geburtsdatum passen nicht zur Schüler-ID">✖ ID passt nicht</span>'
          default:          return '<span style="color:#94a3b8">⋯ Ausstehend</span>'
        }
      },
    },
    { ...col('schuljahr', 'Schuljahr', 100, true), pinned: 'left' },
    {
      ...col('abschnitt', 'Abschnitt', 100, true), pinned: 'left',
      cellRenderer: (params: { data: SchuelerLernabschnittImportRow; value: string }) => {
        if (!params.value) return ''
        return params.data._idSchuljahresabschnitt !== null
          ? `${params.value} <span style="color:#22c55e" title="Schuljahresabschnitt im SVWS-Server vorhanden">✔</span>`
          : `${params.value} <span style="color:#ef4444" title="Schuljahresabschnitt im SVWS-Server nicht vorhanden">✘</span>`
      },
    },
    col('wechselNr', 'WechselNr', 100),
    // Zuordnung
    col('jahrgang', 'Jahrgang', 100, true),
    col('klasse', 'Klasse', 90, true),
    col('tutor', 'Klassenlehrer/Tutor', 150),
    col('schulgliederung', 'Gliederung', 110),
    col('organisationsform', 'Org.-Form', 100),
    col('klassenart', 'Klassenart', 110),
    col('epJahre', 'EP-Jahre', 100),
    // Förderung
    col('foerderschwerpunkt1', 'Förderschwerpunkt', 150),
    col('foerderschwerpunkt2', '2. Förderschwerpunkt', 170),
    col('schwerbehinderung', 'Schwerbehinderung', 150),
    // Bewertung
    col('gewertet', 'Gewertet', 100),
    col('wiederholung', 'Wiederholung', 120),
    col('versetzung', 'Versetzung', 110),
    col('abschlussart', 'Abschlussart', 120),
    col('datumKonferenz', 'Konferenzdatum', 140),
    col('datumZeugnis', 'Zeugnisdatum', 130),
    col('zeugnisart', 'Zeugnisart', 110),
    // Fehlstunden
    col('fehlstundenGesamt', 'Fehlstunden', 120),
    col('fehlstundenUnentschuldigt', 'davon unentsch.', 140),
    col('fehlstundenGrenzwert', 'Fehlstd.-Grenzwert', 150),
    // Zeitraum
    col('datumAnfang', 'Datum von', 120),
    col('datumEnde', 'Datum bis', 120),
    nurAnzeige('abschlussAllgemein', 'Abschluss allgemeinb.'),
    nurAnzeige('abschlussBerufsbildend', 'Abschluss berufsbez.'),
    {
      headerName: 'Importstatus', width: 150, editable: false,
      cellRenderer: (params: { data: SchuelerLernabschnittImportRow }) => {
        const title = params.data._errors.join('; ').replace(/"/g, '&quot;')
        if (params.data._result === 'uebersprungen') return `<span style="color:#f59e0b" title="${title}">⏭ Übersprungen</span>`
        if (params.data._result === 'ueberschrieben') return '<span style="color:#3b82f6">✎ Überschrieben</span>'
        if (params.data._sent) return '<span style="color:#22c55e">✔ Angelegt</span>'
        if (!params.data._valid) return `<span style="color:#ef4444" title="${title}">✖ Fehler</span>`
        return '<span style="color:#f59e0b">● Bereit</span>'
      },
    },
    {
      headerName: '', width: 60, editable: false, sortable: false, filter: false,
      cellRenderer: (params: { data: SchuelerLernabschnittImportRow }) =>
        params.data._sent
          ? ''
          : `<button onclick="window.__deleteLernabschnitt('${params.data._id}')" style="border:none;background:none;cursor:pointer;color:#ef4444;font-size:1rem" title="Zeile löschen">✕</button>`,
    },
  ])
})
</script>

<style scoped>
.fehler-ursachen {
  margin: 0.35rem 0 0;
  padding-left: 1.2rem;
}

.table-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem;
  padding-bottom: 1.5rem;
}

.table-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.header-left {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

h2 {
  margin: 0;
  font-size: 1.6rem;
  white-space: nowrap;
  font-weight: 600;
}

.tab-badge {
  margin-left: 0.4rem;
  font-size: 0.8rem;
}

.tab-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.5rem;
  min-height: 0;
}

.tab-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-left: auto;
}

.data-table {
  flex: 1;
  min-height: 400px;
}

.hint-msg {
  font-size: 0.82rem;
}

:deep(.action-buttons .p-button),
:deep(.p-fileupload-basic .p-button) {
  padding: 0.35rem 0.75rem;
  font-size: 0.9rem;
}

:deep(.action-buttons .p-button .p-button-icon),
:deep(.p-fileupload-basic .p-button .p-button-icon) {
  font-size: 0.9rem;
}

:deep(.p-fileupload-label),
:deep(.p-fileupload-basic-content > span:not([class*="p-button"])) {
  font-size: 0.9rem;
  color: var(--p-text-muted-color);
}

:deep(.tab-actions .p-select) {
  font-size: 0.9rem;
}
:deep(.tab-actions .p-select .p-select-label) {
  font-size: 0.9rem;
  padding: 0.35rem 0.5rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:deep(.tab-actions .p-select .p-select-dropdown) {
  width: 1.25rem;
}
:deep(.tab-actions .p-select .p-select-dropdown .p-icon) {
  width: 0.65rem;
  height: 0.65rem;
}

:deep(.p-tabs) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

:deep(.p-tabpanels) {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

:deep(.p-tabpanel) {
  flex: 1;
  padding: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
</style>

<style>
.p-select-overlay .p-select-option {
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem;
}
.p-select-overlay .p-select-list-container {
  max-height: 200px;
}

.row-sent  { opacity: 0.6; }
.row-error { background-color: #fff5f5 !important; }
.dark .row-error { background-color: #3b0c0c !important; }

.ag-theme-quartz .col-unmapped-header .ag-header-cell-label,
.ag-theme-quartz .col-unmapped-header {
  background-color: #fef3c7 !important;
  color: #92400e !important;
}
.ag-theme-quartz-dark .col-unmapped-header .ag-header-cell-label,
.ag-theme-quartz-dark .col-unmapped-header {
  background-color: #78350f !important;
  color: #fef3c7 !important;
}
.col-unmapped-cell {
  background-color: #fffbeb !important;
}
.ag-theme-quartz-dark .col-unmapped-cell {
  background-color: #1c1100 !important;
}
</style>
