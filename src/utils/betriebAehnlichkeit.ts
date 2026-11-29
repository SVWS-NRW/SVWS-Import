/**
 * Findet Betriebe, die trotz anderer Schreibweise gemeint sein könnten. Die Treffer sind nur Vorschläge:
 * Zugeordnet wird ausschließlich durch die Entscheidung im Dialog.
 */
import { levenshtein } from '@/services/columnMatcher'

export interface VergleichsBetrieb {
  /** Name, ggf. zusätzlich mit Namenszusatz */
  namen: string[]
  strasse: string
  hausnummer: string
  plz: string
  telefonnummern: string[]
}

export interface Aehnlichkeit {
  punkte: number
  /** Begründung für die Anzeige */
  gruende: string[]
}

/** Ab dieser Übereinstimmung gilt ein Name allein als ähnlich */
const NAME_SCHWELLE = 0.75
/** Kürzere Ziffernfolgen sind als Merkmal zu unsicher */
const TELEFON_MIN_ZIFFERN = 6

const RECHTSFORMEN = new Set(['gmbh', 'ggmbh', 'mbh', 'ag', 'kg', 'kgaa', 'ohg', 'gbr', 'ug', 'se', 'eg', 'ev', 'ek', 'co', 'und', 'haftungsbeschraenkt'])

function grundform(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

function namensWoerter(name: string): string[] {
  return grundform(name)
    // „e.V.“, „e. K.“ als ein Wort behandeln
    .replace(/\be\.\s*([kvg])\b\.?/g, 'e$1')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(w => w && !RECHTSFORMEN.has(w))
}

function namensAehnlichkeit(a: string, b: string): number {
  const woerterA = namensWoerter(a)
  const woerterB = namensWoerter(b)
  const kompaktA = woerterA.join('')
  const kompaktB = woerterB.join('')
  if (!kompaktA || !kompaktB) return 0
  if (kompaktA === kompaktB) return 1
  const zeichen = 1 - levenshtein(kompaktA, kompaktB) / Math.max(kompaktA.length, kompaktB.length)
  // Ein Name steckt mit mindestens zwei Wörtern vollständig im anderen („Weber IT“ / „Weber IT Solutions“)
  const [kurz, lang] = woerterA.length <= woerterB.length ? [woerterA, woerterB] : [woerterB, woerterA]
  const enthalten = kurz.length >= 2 && kurz.every(w => lang.includes(w))
  return enthalten ? Math.max(zeichen, 0.85) : zeichen
}

/** Nationale Schreibweise ohne Trennzeichen: „+49 202 1111-0“ = „0202 11110“ */
export function telefonVergleichsform(nummer: string): string {
  const ziffern = nummer.replace(/\(0\)/g, '').replace(/[^\d+]/g, '').replace(/^(\+|00)49/, '0')
  return ziffern.replace(/^00/, '+').replace(/^0(?=0)/, '')
}

const strassenForm = (strasse: string, hausnummer: string) =>
  grundform(`${strasse}${hausnummer}`).replace(/str(\.|asse)?(?![a-z])|strasse/g, 'str').replace(/[^a-z0-9]/g, '')

/** null = nichts spricht dafür, dass derselbe Betrieb gemeint ist */
export function vergleicheBetriebe(a: VergleichsBetrieb, b: VergleichsBetrieb): Aehnlichkeit | null {
  const name = Math.max(0, ...a.namen.flatMap(x => b.namen.map(y => namensAehnlichkeit(x, y))))

  const nummern = new Set(a.telefonnummern.map(telefonVergleichsform).filter(n => n.length >= TELEFON_MIN_ZIFFERN))
  const gleichesTelefon = b.telefonnummern.some(n => nummern.has(telefonVergleichsform(n)))

  const gleichePlz = !!a.plz.trim() && a.plz.trim() === b.plz.trim()
  const gleicheAdresse = !!a.strasse.trim() && !!b.strasse.trim()
    && strassenForm(a.strasse, a.hausnummer) === strassenForm(b.strasse, b.hausnummer)
    // Dieselbe Straße gibt es in vielen Orten
    && (!a.plz.trim() || !b.plz.trim() || gleichePlz)

  if (name < NAME_SCHWELLE && !gleichesTelefon && !gleicheAdresse) return null

  const gruende: string[] = []
  if (gleichesTelefon) gruende.push('gleiche Telefonnummer')
  if (gleicheAdresse) gruende.push('gleiche Adresse')
  else if (gleichePlz) gruende.push('gleiche PLZ')
  if (name >= NAME_SCHWELLE) gruende.push(name === 1 ? 'Name bis auf Rechtsform/Schreibweise gleich' : `Name zu ${Math.round(name * 100)} % ähnlich`)

  return {
    punkte: name + (gleichesTelefon ? 1 : 0) + (gleicheAdresse ? 0.5 : gleichePlz ? 0.1 : 0),
    gruende,
  }
}
