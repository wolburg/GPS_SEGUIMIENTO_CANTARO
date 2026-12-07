// «Rastrea GPS» — proveedor de rastreo FICTICIO para el taller. Simula los equipos GPS instalados
// en la flota de Cántaro y expone una API como la de un proveedor real (Samsara, Wialon, etc.).
//
//   node gps-simulador/server.mjs        → http://localhost:4100 (consola) y /v1/... (API)
//
// La posición se calcula a partir del reloj: no hay procesos periódicos ni estado que guardar.
// El reloj de la simulación arranca con la primera consulta autenticada (cuando el cliente «conecta»).
import { createServer } from "node:http"
import { readFileSync } from "node:fs"
import { DISPOSITIVOS } from "./dispositivos.mjs"

const PUERTO = Number(process.env.RASTREA_PORT ?? 4100)
const API_KEY = process.env.RASTREA_API_KEY ?? "rst_live_cantaro_7f3a9c2e41d8"
const ACELERACION = 8          // 1 s real = 8 s de ruta
const ESPERA_PLANTA = 240      // s de ruta cargando en planta
const ESPERA_PARADA = 150      // s de ruta entregando en cada parada
// Desfase inicial (s de ruta) de cada equipo; la U07 sale de la zona ~45 s reales después de conectar.
const DESFASE = { "rst-10427": ESPERA_PLANTA + 798 - 45 * ACELERACION }

const rutas = JSON.parse(readFileSync(new URL("./rutas.json", import.meta.url)))

// Línea de tiempo por equipo: [inicio, fin, desde, hasta, distancia, duración, detenido, enPlanta]
const lineas = Object.fromEntries(DISPOSITIVOS.map((d, n) => {
  const r = rutas[d.id]
  const tramos = []
  let t = 0
  const espera = (i, s, planta) => { tramos.push({ ini: t, fin: t + s, a: i, b: i, m: 0, detenido: true, planta }); t += s }
  espera(0, ESPERA_PLANTA, true)
  for (let i = 0; i < r.coordenadas.length - 1; i++) {
    const dur = Math.max(r.duraciones[i], 0.5)
    tramos.push({ ini: t, fin: t + dur, a: i, b: i + 1, m: r.distancias[i], detenido: false })
    t += dur
    if (r.paradas.includes(i + 1)) espera(i + 1, ESPERA_PARADA, false)
  }
  return [d.id, { tramos, total: t, desfase: DESFASE[d.id] ?? (t * n) / DISPOSITIVOS.length }]
}))

let inicio = null
const rumbo = ([x1, y1], [x2, y2]) => {
  const r = Math.PI / 180, dl = (x2 - x1) * r
  const y = Math.sin(dl) * Math.cos(y2 * r)
  const x = Math.cos(y1 * r) * Math.sin(y2 * r) - Math.sin(y1 * r) * Math.cos(y2 * r) * Math.cos(dl)
  return Math.round(((Math.atan2(y, x) / r) + 360) % 360)
}
const ruido = (seed) => (Math.sin(seed * 12.9898) * 43758.5453) % 1 // determinista, ~±1

function posicion(d, ahora) {
  const { tramos, total, desfase } = lineas[d.id]
  const coords = rutas[d.id].coordenadas
  const t = ((((ahora - inicio) / 1000) * ACELERACION + desfase) % total + total) % total
  let lo = 0, hi = tramos.length - 1
  while (lo < hi) { const mid = (lo + hi) >> 1; if (tramos[mid].fin <= t) lo = mid + 1; else hi = mid }
  const tr = tramos[lo]
  const f = tr.detenido ? 0 : (t - tr.ini) / (tr.fin - tr.ini)
  const [x1, y1] = coords[tr.a], [x2, y2] = coords[tr.b]
  const seg = Math.floor(ahora / 1000)
  const velocidad = tr.detenido ? 0 : Math.max(5, (tr.m / (tr.fin - tr.ini)) * 3.6 * (1 + 0.08 * ruido(seg + lo)))
  const siguiente = coords[Math.min(tr.b + (tr.detenido ? 1 : 0), coords.length - 1)]
  return {
    device_id: d.id,
    imei: d.imei,
    label: d.etiqueta,
    lat: +(y1 + (y2 - y1) * f + 0.00002 * ruido(seg)).toFixed(6),
    lng: +(x1 + (x2 - x1) * f + 0.00002 * ruido(seg + 7)).toFixed(6),
    speed_kmh: Math.round(velocidad * 10) / 10,
    heading: rumbo(coords[tr.a], tr.detenido ? siguiente : coords[tr.b]),
    ignition: !tr.planta,
    recorded_at: new Date(Math.floor(ahora / 1000) * 1000).toISOString(),
  }
}

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" })
  res.end(JSON.stringify(body))
}

createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
    return res.end(readFileSync(new URL("./consola.html", import.meta.url), "utf8").replaceAll("{{API_KEY}}", API_KEY))
  }
  if (url.pathname === "/consola/estado") {
    return json(res, 200, { activo: inicio !== null, inicio, aceleracion: ACELERACION,
      data: inicio === null ? [] : DISPOSITIVOS.map((d) => posicion(d, Date.now())) })
  }
  if (url.pathname === "/consola/reiniciar" && req.method === "POST") {
    inicio = null
    return json(res, 200, { ok: true })
  }
  if (!url.pathname.startsWith("/v1/")) return json(res, 404, { error: "not_found" })
  if (req.headers["x-api-key"] !== API_KEY) return json(res, 401, { error: "invalid_api_key", message: "Missing or invalid X-Api-Key header" })

  if (url.pathname === "/v1/devices") {
    return json(res, 200, { data: DISPOSITIVOS.map((d) => ({ device_id: d.id, imei: d.imei, label: d.etiqueta, model: "RST-4G Pro", status: "online" })) })
  }
  if (url.pathname === "/v1/positions/latest") {
    inicio ??= Date.now()
    return json(res, 200, { data: DISPOSITIVOS.map((d) => posicion(d, Date.now())) })
  }
  json(res, 404, { error: "not_found" })
}).listen(PUERTO, () => console.log(`Rastrea GPS (simulado) en http://localhost:${PUERTO}`))
