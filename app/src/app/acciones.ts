"use server"

import { db } from "@/lib/db"
import { probarConexion } from "@/lib/rastrea"

export async function conectarRastrea(apiUrl: string, apiKey: string) {
  const url = apiUrl.trim()
  const llave = apiKey.trim()
  if (!/^https?:\/\//.test(url)) return { ok: false as const, error: "La URL debe empezar con http:// o https://" }
  if (!llave) return { ok: false as const, error: "Falta la llave de API" }
  try {
    const equipos = await probarConexion(url, llave)
    const { error } = await db
      .from("cnt_integraciones")
      .update({ estado: "conectada", api_url: url, api_key: llave, conectada_en: new Date().toISOString(), ultimo_error: null })
      .eq("id", "rastrea")
      .select()
      .single()
    if (error) throw error
    return { ok: true as const, equipos }
  } catch (e) {
    const mensaje = e instanceof Error && e.name !== "TimeoutError" ? e.message : "No se pudo contactar a Rastrea"
    return { ok: false as const, error: mensaje.includes("fetch failed") ? "No se pudo contactar a Rastrea. ¿Está corriendo el servicio?" : mensaje }
  }
}

export async function desconectarRastrea() {
  const { error } = await db
    .from("cnt_integraciones")
    .update({ estado: "desconectada", api_key: null, conectada_en: null })
    .eq("id", "rastrea")
    .select()
    .single()
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}
