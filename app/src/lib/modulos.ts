import "server-only"
import { db } from "@/lib/db"

const POR_PAGINA = 50

export type EstadoPedido = "pendiente" | "en_ruta" | "entregado" | "cancelado"

export async function leerPedidos({ estado, pagina }: { estado?: EstadoPedido; pagina: number }) {
  let q = db
    .from("cnt_pedidos")
    .select("id, fecha, garrafones, monto, estado, unidad_id, entregado_en, cliente:cnt_clientes(nombre, colonia)", { count: "exact" })
    .order("fecha", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1)
  if (estado) q = q.eq("estado", estado)
  const { data, count, error } = await q
  if (error) throw error
  return {
    total: count ?? 0,
    paginas: Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA)),
    filas: data.map((p) => ({ ...p, cliente: p.cliente as unknown as { nombre: string; colonia: string } })),
  }
}

export async function leerClientes({ pagina, busqueda }: { pagina: number; busqueda?: string }) {
  let q = db
    .from("cnt_clientes_resumen")
    .select("*", { count: "exact" })
    .order("ventas", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1)
  if (busqueda) q = q.or(`nombre.ilike.%${busqueda.replace(/[%,()]/g, "")}%,colonia.ilike.%${busqueda.replace(/[%,()]/g, "")}%`)
  const { data, count, error } = await q
  if (error) throw error
  return { total: count ?? 0, paginas: Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA)), filas: data }
}

export async function leerFlota() {
  const [unidades, servicios] = await Promise.all([
    db.from("cnt_unidades").select("id, placas, modelo, anio, odometro_km, capacidad_garrafones, estado, gps_proveedor, operador:cnt_operadores(nombre, licencia_vence)").order("id"),
    db.from("cnt_servicios_flota").select("id, unidad_id, fecha, tipo, descripcion, proveedor, costo, estado").order("fecha", { ascending: false }),
  ])
  if (unidades.error) throw unidades.error
  if (servicios.error) throw servicios.error
  return {
    unidades: unidades.data.map((u) => ({ ...u, operador: u.operador as unknown as { nombre: string; licencia_vence: string } | null })),
    servicios: servicios.data,
  }
}

// Para capturar una venta: clientes con la unidad que les entregó la última vez, y las unidades activas.
export async function leerCatalogoVenta() {
  const [clientes, unidades, recientes] = await Promise.all([
    db.from("cnt_clientes").select("id, nombre, colonia").order("colonia").order("nombre"),
    db.from("cnt_unidades").select("id, placas, operador:cnt_operadores(nombre)").eq("estado", "activa").order("id"),
    db.from("cnt_pedidos").select("cliente_id, unidad_id").not("unidad_id", "is", null).order("id", { ascending: false }).limit(1000),
  ])
  if (clientes.error) throw clientes.error
  if (unidades.error) throw unidades.error
  if (recientes.error) throw recientes.error
  const ultima = new Map<string, string>()
  for (const p of recientes.data) if (!ultima.has(p.cliente_id)) ultima.set(p.cliente_id, p.unidad_id as string)
  return {
    clientes: clientes.data.map((c) => ({ ...c, unidad_id: ultima.get(c.id) ?? null })),
    unidades: unidades.data.map((u) => ({ id: u.id, placas: u.placas, operador: (u.operador as unknown as { nombre: string } | null)?.nombre ?? null })),
  }
}
