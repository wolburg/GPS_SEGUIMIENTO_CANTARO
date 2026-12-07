import "server-only"

// Cliente de la API de «Rastrea GPS» (proveedor ficticio; ver gps-simulador/).
// Si mañana cambiamos de proveedor, solo cambia este archivo: el resto de la app usa PosicionGps.

export type PosicionGps = {
  dispositivoId: string
  lat: number
  lng: number
  velocidadKmh: number
  rumbo: number
  encendido: boolean
  registradaEn: string
}

type RespuestaRastrea = {
  data: { device_id: string; lat: number; lng: number; speed_kmh: number; heading: number; ignition: boolean; recorded_at: string }[]
}

async function pedir<T>(apiUrl: string, apiKey: string, ruta: string): Promise<T> {
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}${ruta}`, {
    headers: { "X-Api-Key": apiKey },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  })
  if (res.status === 401) throw new Error("Rastrea rechazó la llave de API")
  if (!res.ok) throw new Error(`Rastrea respondió ${res.status}`)
  return res.json() as Promise<T>
}

export async function probarConexion(apiUrl: string, apiKey: string) {
  const r = await pedir<{ data: unknown[] }>(apiUrl, apiKey, "/devices")
  return r.data.length
}

export async function ultimasPosiciones(apiUrl: string, apiKey: string): Promise<PosicionGps[]> {
  const r = await pedir<RespuestaRastrea>(apiUrl, apiKey, "/positions/latest")
  return r.data.map((p) => ({
    dispositivoId: p.device_id,
    lat: p.lat,
    lng: p.lng,
    velocidadKmh: p.speed_kmh,
    rumbo: p.heading,
    encendido: p.ignition,
    registradaEn: p.recorded_at,
  }))
}
