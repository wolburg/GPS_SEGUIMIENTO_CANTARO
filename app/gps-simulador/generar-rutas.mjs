// Genera rutas.json con la geometría real por calles (OSRM público). Se corre una sola vez:
//   node gps-simulador/generar-rutas.mjs
import { writeFile } from "node:fs/promises"
import { DISPOSITIVOS, PLANTA } from "./dispositivos.mjs"

const rutas = {}
for (const d of DISPOSITIVOS) {
  const puntos = [PLANTA, ...d.paradas, PLANTA].map(([lng, lat]) => `${lng},${lat}`).join(";")
  const url = `https://router.project-osrm.org/route/v1/driving/${puntos}?overview=full&geometries=geojson&annotations=distance,duration`
  const res = await fetch(url)
  const json = await res.json()
  if (json.code !== "Ok") throw new Error(`${d.etiqueta}: ${json.code}`)
  const ruta = json.routes[0]
  // Une las anotaciones de cada tramo: distancia (m) y duración (s) entre vértices consecutivos.
  const distancias = ruta.legs.flatMap((l) => l.annotation.distance)
  const duraciones = ruta.legs.flatMap((l) => l.annotation.duration)
  // Índice del vértice donde termina cada tramo (para detenerse en las paradas).
  let acumulado = 0
  const paradas = ruta.legs.slice(0, -1).map((l) => (acumulado += l.annotation.distance.length))
  rutas[d.id] = { coordenadas: ruta.geometry.coordinates, distancias, duraciones, paradas }
  console.log(d.etiqueta, (ruta.distance / 1000).toFixed(1), "km", Math.round(ruta.duration / 60), "min")
  await new Promise((r) => setTimeout(r, 400))
}
await writeFile(new URL("./rutas.json", import.meta.url), JSON.stringify(rutas))
