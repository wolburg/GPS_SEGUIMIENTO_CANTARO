import "server-only"
import { db } from "@/lib/db"
import { haceDiasIsoMx, hoyIsoMx } from "@/lib/fechas"
import { ultimasPosiciones } from "@/lib/rastrea"
import type { EstadoUnidad, Geocerca, Indicadores, Integracion, Tablero, Unidad } from "@/lib/tipos"

// Una unidad sin reportar en este tiempo se considera «sin señal».
const SIN_SENAL_MS = 2 * 60 * 1000

function estadoDe(u: { estado: string; ultima_senal: string | null; ultima_velocidad_kmh: number | null; ultimo_encendido: boolean | null }): EstadoUnidad {
  if (u.estado === "taller") return "taller"
  if (!u.ultima_senal || Date.now() - new Date(u.ultima_senal).getTime() > SIN_SENAL_MS) return "sin_senal"
  if (u.ultimo_encendido === false) return "apagada"
  return Number(u.ultima_velocidad_kmh) > 3 ? "en_movimiento" : "detenida"
}

async function leerUnidades(): Promise<Unidad[]> {
  const { data, error } = await db
    .from("cnt_unidades")
    .select("id, placas, modelo, estado, gps_dispositivo_id, ultima_lat, ultima_lng, ultima_velocidad_kmh, ultimo_rumbo, ultimo_encendido, ultima_senal, operador:cnt_operadores(nombre)")
    .order("id")
  if (error) throw error
  return data.map((u) => ({
    id: u.id,
    placas: u.placas,
    modelo: u.modelo,
    operador: (u.operador as unknown as { nombre: string } | null)?.nombre ?? null,
    estado: estadoDe(u),
    tieneGps: u.gps_dispositivo_id !== null,
    lat: u.ultima_lat,
    lng: u.ultima_lng,
    velocidadKmh: u.ultima_velocidad_kmh === null ? null : Number(u.ultima_velocidad_kmh),
    rumbo: u.ultimo_rumbo,
    ultimaSenal: u.ultima_senal,
  }))
}

async function leerGeocercas(): Promise<Geocerca[]> {
  const { data, error } = await db.from("cnt_geocercas").select("id, nombre, tipo, color, geometria").eq("activa", true)
  if (error) throw error
  return data as Geocerca[]
}

async function leerIntegracion(): Promise<Integracion> {
  const { data, error } = await db
    .from("cnt_integraciones")
    .select("estado, api_url, conectada_en, ultima_sincronizacion, ultimo_error")
    .eq("id", "rastrea")
    .single()
  if (error) throw error
  return {
    estado: data.estado,
    apiUrl: data.api_url,
    conectadaEn: data.conectada_en,
    ultimaSincronizacion: data.ultima_sincronizacion,
    ultimoError: data.ultimo_error,
  }
}

async function leerIndicadores(): Promise<Indicadores> {
  const hoy = hoyIsoMx()
  const { data, error } = await db
    .from("cnt_pedidos")
    .select("fecha, estado, garrafones, monto")
    .gte("fecha", haceDiasIsoMx(6))
    .neq("estado", "cancelado")
  if (error) throw error
  const deHoy = data.filter((p) => p.fecha === hoy)
  return {
    pedidosHoy: deHoy.length,
    entregadosHoy: deHoy.filter((p) => p.estado === "entregado").length,
    garrafonesHoy: deHoy.reduce((s, p) => s + p.garrafones, 0),
    ventasHoy: deHoy.reduce((s, p) => s + Number(p.monto), 0),
    ventasSemana: data.reduce((s, p) => s + Number(p.monto), 0),
  }
}

export async function leerTablero(): Promise<Tablero> {
  const [unidades, geocercas, integracion, indicadores] = await Promise.all([
    leerUnidades(),
    leerGeocercas(),
    leerIntegracion(),
    leerIndicadores(),
  ])
  return { unidades, geocercas, integracion, indicadores }
}

// Trae las posiciones del proveedor, las guarda en la bitácora y actualiza la última posición de cada unidad.
export async function sincronizarGps() {
  const { data: integracion, error } = await db
    .from("cnt_integraciones")
    .select("estado, api_url, api_key")
    .eq("id", "rastrea")
    .single()
  if (error) throw error
  if (integracion.estado !== "conectada" || !integracion.api_url || !integracion.api_key) return

  try {
    const posiciones = await ultimasPosiciones(integracion.api_url, integracion.api_key)
    const { data: unidades, error: e1 } = await db
      .from("cnt_unidades")
      .select("id, gps_dispositivo_id")
      .eq("gps_proveedor", "rastrea")
    if (e1) throw e1
    const unidadDe = new Map(unidades.map((u) => [u.gps_dispositivo_id, u.id]))
    const conUnidad = posiciones.filter((p) => unidadDe.has(p.dispositivoId))

    const { error: e2 } = await db.from("cnt_posiciones").upsert(
      conUnidad.map((p) => ({
        unidad_id: unidadDe.get(p.dispositivoId)!,
        dispositivo_id: p.dispositivoId,
        lat: p.lat,
        lng: p.lng,
        velocidad_kmh: p.velocidadKmh,
        rumbo: p.rumbo,
        encendido: p.encendido,
        registrada_en: p.registradaEn,
      })),
      { onConflict: "dispositivo_id,registrada_en", ignoreDuplicates: true },
    )
    if (e2) throw e2

    const resultados = await Promise.all(
      conUnidad.map((p) =>
        db
          .from("cnt_unidades")
          .update({
            ultima_lat: p.lat,
            ultima_lng: p.lng,
            ultima_velocidad_kmh: p.velocidadKmh,
            ultimo_rumbo: p.rumbo,
            ultimo_encendido: p.encendido,
            ultima_senal: p.registradaEn,
          })
          .eq("id", unidadDe.get(p.dispositivoId)!),
      ),
    )
    const fallo = resultados.find((r) => r.error)
    if (fallo?.error) throw fallo.error

    await db
      .from("cnt_integraciones")
      .update({ ultima_sincronizacion: new Date().toISOString(), ultimo_error: null })
      .eq("id", "rastrea")
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e)
    await db.from("cnt_integraciones").update({ ultimo_error: mensaje }).eq("id", "rastrea")
  }
}
