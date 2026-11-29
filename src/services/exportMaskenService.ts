/**
 * Exportmasken liegen in der globalen Client-Konfiguration des SVWS-Servers (App "SVWS-Import"):
 * Lesen darf jeder angemeldete Benutzer, Schreiben nur ein Administrator.
 *
 * Jede Maske hat einen eigenen Schlüssel, weil die Größe eines Werts begrenzt ist. Die API kennt
 * kein Löschen: Gelöschte Masken erhalten einen leeren Wert, ihr Schlüssel wird wiederverwendet.
 */
import { getApiClient } from './apiClient'
import { parseExportMaske, type ExportMaske, type ExportMaskeInhalt } from '@/models/ExportMaske'

const CONFIG_PFAD = '/client/config/SVWS-Import'

interface ConfigElement { key: string; value: string }

const praefix = (exportArt: string) => `exportmaske.${exportArt}.`

async function ladeEintraege(exportArt: string): Promise<ConfigElement[]> {
  const response = await getApiClient().get<{ global?: ConfigElement[] }>(CONFIG_PFAD)
  return (response.data.global ?? []).filter(e => e.key.startsWith(praefix(exportArt)))
}

async function schreibeEintrag(schluessel: string, wert: string): Promise<void> {
  // Der Server erwartet einen JSON-String; ohne stringify würde axios JSON-Text unverändert senden
  await getApiClient().put(`${CONFIG_PFAD}/global/${encodeURIComponent(schluessel)}`, JSON.stringify(wert))
}

export async function fetchExportMasken(exportArt: string): Promise<ExportMaske[]> {
  const masken: ExportMaske[] = []
  for (const { key, value } of await ladeEintraege(exportArt)) {
    const inhalt = parseExportMaske(value)
    if (inhalt) masken.push({ schluessel: key, ...inhalt })
  }
  return masken.sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

export async function updateExportMaske(schluessel: string, inhalt: ExportMaskeInhalt): Promise<void> {
  await schreibeEintrag(schluessel, JSON.stringify(inhalt))
}

/** Legt eine neue Maske an und gibt ihren Schlüssel zurück */
export async function createExportMaske(exportArt: string, inhalt: ExportMaskeInhalt): Promise<string> {
  const frei = (await ladeEintraege(exportArt)).find(e => e.value === '')
  const schluessel = frei?.key
    ?? `${praefix(exportArt)}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  await updateExportMaske(schluessel, inhalt)
  return schluessel
}

export async function deleteExportMaske(schluessel: string): Promise<void> {
  await schreibeEintrag(schluessel, '')
}
