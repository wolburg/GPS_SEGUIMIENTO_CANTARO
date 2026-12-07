"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"

const ESTADOS = ["pendiente", "en_ruta", "entregado"] as const

export type ResultadoVenta = { ok: true; folio: string } | { ok: false; error: string } | null

export async function registrarVenta(_previo: ResultadoVenta, datos: FormData): Promise<ResultadoVenta> {
  const cliente_id = String(datos.get("cliente_id") ?? "")
  const unidad_id = String(datos.get("unidad_id") ?? "") || null
  const fecha = String(datos.get("fecha") ?? "")
  const garrafones = Number(datos.get("garrafones"))
  const precio = Number(datos.get("precio"))
  const estado = String(datos.get("estado") ?? "") as (typeof ESTADOS)[number]

  if (!cliente_id) return { ok: false, error: "Elige un cliente" }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: "La fecha no es válida" }
  if (!Number.isInteger(garrafones) || garrafones < 1 || garrafones > 500) return { ok: false, error: "Los garrafones deben ser un número entero entre 1 y 500" }
  if (!(precio >= 0 && precio <= 1000)) return { ok: false, error: "El precio por garrafón no es válido" }
  if (!ESTADOS.includes(estado)) return { ok: false, error: "Elige el estado del pedido" }

  const { data, error } = await db
    .from("cnt_pedidos")
    .insert({ cliente_id, unidad_id, fecha, garrafones, monto: garrafones * precio, estado, entregado_en: estado === "entregado" ? new Date().toISOString() : null })
    .select("id")
    .single()
  if (error) return { ok: false, error: error.message }
  revalidatePath("/ventas")
  revalidatePath("/contactos")
  revalidatePath("/")
  return { ok: true, folio: `PV-${String(data.id).padStart(5, "0")}` }
}
