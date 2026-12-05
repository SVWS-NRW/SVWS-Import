import { getApiClient } from './apiClient'
import { toAppError } from './errorService'
import type { UploadResult } from './svwsService'
import type { KatalogArt, KatalogEintraege, LandesschulEintrag, SchuldateiTeilstandort } from '@/models/WeitereKataloge'

/** Pfade unter /db/{schema}: Liste und Anlegen je Katalog */
const ENDPUNKTE: Record<KatalogArt, { liste: string; anlegen: string }> = {
  foerderschwerpunkte: { liste: '/foerderschwerpunkte', anlegen: '/foerderschwerpunkte/create' },
  fachklassen: { liste: '/fachklassen', anlegen: '/fachklassen/create' },
  religionen: { liste: '/schule/religionen', anlegen: '/schule/religionen/create' },
  erzieherarten: { liste: '/schule/erzieherarten', anlegen: '/schule/erzieherart/new' },
  telefonarten: { liste: '/schule/telefonarten', anlegen: '/schule/telefonarten/create' },
  haltestellen: { liste: '/haltestellen', anlegen: '/haltestellen/create' },
  fahrschuelerarten: { liste: '/schueler/fahrschuelerarten', anlegen: '/schueler/fahrschuelerarten/create' },
  entlassgruende: { liste: '/entlassgruende', anlegen: '/entlassgruende/create' },
  kindergaerten: { liste: '/kindergaerten', anlegen: '/kindergarten/create' },
  schulen: { liste: '/schule/schulen', anlegen: '/schule/schulen/create' },
  teilstandorte: { liste: '/schule/teilstandorte', anlegen: '/schule/teilstandort/create' },
}

export async function fetchKatalogEintraege<A extends KatalogArt>(art: A): Promise<KatalogEintraege[A][]> {
  const response = await getApiClient().get(ENDPUNKTE[art].liste)
  return Array.isArray(response.data) ? response.data : []
}

export async function createKatalogEintrag(art: KatalogArt, payload: Record<string, unknown>): Promise<UploadResult> {
  try {
    const response = await getApiClient().post(ENDPUNKTE[art].anlegen, payload)
    return { success: true, id: response.data?.id }
  } catch (error: unknown) {
    return { success: false, error: toAppError(error).messageUser }
  }
}

/** Landesschulliste aus der Schuldatei des SVWS-Servers */
export async function fetchLandesschulliste(): Promise<LandesschulEintrag[]> {
  const response = await getApiClient().get('/schule/allgemein/schulen')
  return Array.isArray(response.data) ? response.data : []
}

/** Teilstandorte einer Schule laut Schuldatei, gültig im Schuljahr des Abschnitts */
export async function fetchSchuldateiTeilstandorte(schulnummer: string, idSchuljahresabschnitt: number): Promise<SchuldateiTeilstandort[]> {
  const response = await getApiClient().get(`/schuldatei/teilstandorte/${encodeURIComponent(schulnummer)}/${idSchuljahresabschnitt}`)
  return Array.isArray(response.data) ? response.data : []
}
