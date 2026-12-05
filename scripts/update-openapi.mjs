#!/usr/bin/env node
// Aktualisiert examples/openAPI/server.json und allinone.json vom SVWS-Server aus der .env
// (SVWS_OPENAPI, SVWS_CATALOGS).
//
// Aufruf:
//   npm run openapi:update
//
// Ersetzt werden beide Dateien, wenn der Server eine neuere Version hat als die Kopie oder bei
// gleicher Version einen anderen Stand liefert (SNAPSHOT-Builds ändern sich ohne neue Versionsnummer).
// Ist der Server älter, bleiben die Kopien unverändert. Ausgegeben werden die geänderten
// Endpunkte und Kataloge, damit sie für das nächste Release bedacht werden können.

import { readFileSync, writeFileSync } from 'node:fs'
import { get } from 'node:https'
import { get as getHttp } from 'node:http'
import { loadEnv } from 'vite'

const ZIEL_SERVER = 'examples/openAPI/server.json'
const ZIEL_KATALOGE = 'examples/openAPI/allinone.json'

function fail(message) {
  console.error(`\n✖ ${message}`)
  process.exit(1)
}

/** Lädt eine Datei; bei localhost wird das selbst signierte Zertifikat des Testservers akzeptiert */
function lade(url) {
  const ziel = new URL(url)
  const lokal = ['localhost', '127.0.0.1', '::1'].includes(ziel.hostname)
  const abruf = ziel.protocol === 'http:' ? getHttp : get
  return new Promise((resolve, reject) => {
    abruf(ziel, { rejectUnauthorized: !lokal, timeout: 30000 }, res => {
      if (res.statusCode !== 200) {
        res.resume()
        reject(new Error(`${url}: HTTP ${res.statusCode}`))
        return
      }
      const teile = []
      res.on('data', t => teile.push(t))
      res.on('end', () => resolve(Buffer.concat(teile).toString('utf8')))
    }).on('error', e => reject(new Error(`${url}: ${e.message}`)))
  })
}

/** „1.6.0-SNAPSHOT“ → { zahlen: [1, 6, 0], snapshot: true } */
function version(text) {
  const [kern, zusatz] = String(text ?? '').split('-')
  return { text, zahlen: kern.split('.').map(n => Number.parseInt(n, 10) || 0), snapshot: /SNAPSHOT/i.test(zusatz ?? '') }
}

/** < 0: a älter, > 0: a neuer; ein Release ist neuer als der SNAPSHOT derselben Version */
function vergleiche(a, b) {
  for (let i = 0; i < Math.max(a.zahlen.length, b.zahlen.length); i++) {
    const d = (a.zahlen[i] ?? 0) - (b.zahlen[i] ?? 0)
    if (d !== 0) return d
  }
  return Number(b.snapshot) - Number(a.snapshot)
}

function unterschiede(titel, alt, neu) {
  const hinzu = [...neu].filter(x => !alt.has(x)).sort()
  const weg = [...alt].filter(x => !neu.has(x)).sort()
  if (hinzu.length === 0 && weg.length === 0) return
  console.log(`\n${titel}:`)
  for (const x of hinzu) console.log(`  + ${x}`)
  for (const x of weg) console.log(`  - ${x}`)
}

const env = loadEnv('development', process.cwd(), '')
if (!env.SVWS_OPENAPI || !env.SVWS_CATALOGS) {
  fail('SVWS_OPENAPI und SVWS_CATALOGS fehlen in der .env (Vorlage: .env.example)')
}

let serverText, katalogText
try {
  ;[serverText, katalogText] = await Promise.all([lade(env.SVWS_OPENAPI), lade(env.SVWS_CATALOGS)])
} catch (e) {
  fail(`SVWS-Server nicht erreichbar, die Kopien bleiben unverändert. ${e.message}`)
}

const neuServer = JSON.parse(serverText)
const neuKataloge = JSON.parse(katalogText)
const altServer = JSON.parse(readFileSync(ZIEL_SERVER, 'utf8'))
const altKataloge = JSON.parse(readFileSync(ZIEL_KATALOGE, 'utf8'))
const vNeu = version(neuServer.info?.version)
const vAlt = version(altServer.info?.version)
const vergleich = vergleiche(vNeu, vAlt)

console.log(`Kopie:  ${vAlt.text}\nServer: ${vNeu.text}`)

if (vergleich < 0) {
  console.log('\nDer Server ist älter als die Kopie, nichts ersetzt.')
  process.exit(0)
}
const gleicherStand = JSON.stringify(altServer) === JSON.stringify(neuServer)
  && JSON.stringify(altKataloge) === JSON.stringify(neuKataloge)
if (vergleich === 0 && gleicherStand) {
  console.log('\nDie Kopien sind aktuell.')
  process.exit(0)
}

writeFileSync(ZIEL_SERVER, serverText)
writeFileSync(ZIEL_KATALOGE, katalogText)
console.log(`\n✔ ${ZIEL_SERVER} und ${ZIEL_KATALOGE} ersetzt${vergleich === 0 ? ' (neuerer Build derselben Version)' : ''}.`)

const endpunkte = s => new Set(Object.entries(s.paths ?? {}).flatMap(([p, m]) => Object.keys(m).map(x => `${x.toUpperCase()} ${p}`)))
unterschiede('Endpunkte', endpunkte(altServer), endpunkte(neuServer))
unterschiede('Kataloge in allinone.json', new Set(Object.keys(altKataloge)), new Set(Object.keys(neuKataloge)))

if (vNeu.snapshot) {
  console.log(`\nHinweis: ${vNeu.text} ist ein Entwicklungsstand. Änderungen daran für das nächste Release bedenken.`)
}
