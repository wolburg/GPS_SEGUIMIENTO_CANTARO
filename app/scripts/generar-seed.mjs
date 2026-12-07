// Escribe supabase/seed.sql con datos ficticios de Cántaro (semilla fija: siempre los mismos datos).
//   node scripts/generar-seed.mjs && supabase db query --linked --project-ref nvimndalqdoaklsngozo -f supabase/seed.sql
import { writeFile } from "node:fs/promises"
import { DISPOSITIVOS, PLANTA } from "../gps-simulador/dispositivos.mjs"

let s = 20261029
const azar = () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)
const elegir = (xs) => xs[Math.floor(azar() * xs.length)]
const q = (v) => (v === null ? "null" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`)
const insert = (tabla, filas) =>
  `insert into public.${tabla} (${Object.keys(filas[0]).join(", ")}) values\n` +
  filas.map((f) => `  (${Object.values(f).map(q).join(", ")})`).join(",\n") + ";\n"

const HOY = "2026-10-29"
const PRECIO = 45 // MXN por garrafón a domicilio

// Zona de reparto: aproximadamente el Anillo Periférico con ~1 km de margen.
const ZONA = [
  [-103.3600, 20.7540], [-103.3950, 20.7580], [-103.4380, 20.7420], [-103.4520, 20.6850],
  [-103.4420, 20.6350], [-103.4180, 20.6080], [-103.3600, 20.5940], [-103.2950, 20.6010],
  [-103.2520, 20.6400], [-103.2580, 20.6980], [-103.3050, 20.7420],
]
const cuadro = ([lng, lat], m) => {
  const dLat = m / 111320, dLng = m / (111320 * Math.cos((lat * Math.PI) / 180))
  return [[lng - dLng, lat - dLat], [lng + dLng, lat - dLat], [lng + dLng, lat + dLat], [lng - dLng, lat + dLat]]
}
const poligono = (pts) => JSON.stringify({ type: "Polygon", coordinates: [[...pts, pts[0]]] })

const plantas = [{ id: "PLT-ZAP", nombre: "Planta Zapopan", direccion: "Av. Vallarta, Zapopan, Jal.", lat: PLANTA[1], lng: PLANTA[0] }]

const nombres = ["Luis Hernández", "Mario Ríos", "Jorge Delgado", "Ramón Cervantes", "Iván Navarro", "Óscar Medina", "Fernando Ruelas", "Saúl Íñiguez", "Arturo Becerra"]
const operadores = nombres.map((nombre, i) => ({
  id: `OP-${String(i + 1).padStart(2, "0")}`, nombre, telefono: `33 ${1000 + Math.floor(azar() * 8999)} ${1000 + Math.floor(azar() * 8999)}`,
  licencia_vence: `202${7 + Math.floor(azar() * 2)}-0${1 + Math.floor(azar() * 9)}-15`,
}))

const modelos = ["Nissan NP300 estacas", "Isuzu ELF 300", "Hino 300 caja seca", "Nissan NP300 estacas", "Isuzu ELF 300"]
const unidades = [...DISPOSITIVOS.map((d, i) => ({ id: d.etiqueta, dispositivo: d.id, i })), { id: "CNT-U09", dispositivo: null, i: 8 }].map(({ id, dispositivo, i }) => {
  const modelo = modelos[i % modelos.length]
  return {
    id, placas: `JX-${(41 + i * 7) % 100}-${String.fromCharCode(65 + i)}${String.fromCharCode(70 + ((i * 3) % 20))}`,
    modelo, capacidad_garrafones: modelo.startsWith("Nissan") ? 80 : 140,
    estado: dispositivo ? "activa" : "taller", operador_id: operadores[i].id, planta_id: "PLT-ZAP",
    gps_proveedor: dispositivo ? "rastrea" : null, gps_dispositivo_id: dispositivo,
    anio: 2019 + (i % 6), odometro_km: 38000 + Math.floor(azar() * 160000),
  }
})

// Colonias por zona de reparto (cerca de las paradas de cada unidad).
const colonias = [
  ["Americana", "Guadalajara", -103.3700, 20.6740, "CNT-U01"], ["Providencia", "Guadalajara", -103.3880, 20.6930, "CNT-U01"],
  ["Centro", "Guadalajara", -103.3475, 20.6767, "CNT-U02"], ["San Juan de Dios", "Guadalajara", -103.3394, 20.6741, "CNT-U02"],
  ["Zapopan Centro", "Zapopan", -103.3913, 20.7213, "CNT-U03"], ["Jardines del Country", "Guadalajara", -103.3770, 20.7110, "CNT-U03"],
  ["Tlaquepaque Centro", "San Pedro Tlaquepaque", -103.3110, 20.6400, "CNT-U04"], ["Ciudad del Sol", "Zapopan", -103.4010, 20.6500, "CNT-U04"],
  ["Chapalita", "Guadalajara", -103.4010, 20.6667, "CNT-U05"], ["Jardines del Sol", "Zapopan", -103.4120, 20.6560, "CNT-U05"],
  ["Puerta de Hierro", "Zapopan", -103.4120, 20.7100, "CNT-U06"], ["Colomos Providencia", "Guadalajara", -103.3950, 20.7050, "CNT-U06"],
  ["Tlajomulco Centro", "Tlajomulco de Zúñiga", -103.4440, 20.4740, "CNT-U07"],
  ["Oblatos", "Guadalajara", -103.3150, 20.6950, "CNT-U08"], ["Huentitán El Alto", "Guadalajara", -103.3330, 20.7230, "CNT-U08"],
]
const tipos = [["hogar", 0.5], ["oficina", 0.2], ["tienda", 0.15], ["restaurante", 0.1], ["escuela", 0.05]]
const tipoAzar = () => { let r = azar(); for (const [t, p] of tipos) if ((r -= p) < 0) return t; return "hogar" }
const apellidos = ["García", "López", "Martínez", "González", "Pérez", "Ramírez", "Flores", "Torres", "Gómez", "Vázquez", "Jiménez", "Morales", "Castillo", "Ortiz", "Chávez"]
const negocios = { oficina: ["Despacho contable", "Consultorio", "Oficinas", "Notaría"], tienda: ["Abarrotes", "Farmacia", "Papelería", "Minisúper"], restaurante: ["Fonda", "Taquería", "Cafetería", "Lonchería"], escuela: ["Kínder", "Primaria", "Academia de inglés"] }
const clientes = []
for (const [colonia, municipio, lng, lat, unidad] of colonias) {
  const n = unidad === "CNT-U07" ? 20 : 14
  for (let k = 0; k < n; k++) {
    const tipo = tipoAzar()
    const nombre = tipo === "hogar" ? `Familia ${elegir(apellidos)} ${elegir(apellidos)}` : `${elegir(negocios[tipo])} ${colonia}`
    clientes.push({ id: `CLI-${String(clientes.length + 1).padStart(3, "0")}`, nombre, tipo, colonia, municipio,
      lat: +(lat + (azar() - 0.5) * 0.012).toFixed(6), lng: +(lng + (azar() - 0.5) * 0.012).toFixed(6), _unidad: unidad })
  }
}

// 60 días de pedidos. Hoy: entregados hasta media mañana, el resto en ruta o pendientes.
const pedidos = []
const dia0 = new Date(`${HOY}T12:00:00Z`)
for (let d = 59; d >= 0; d--) {
  const f = new Date(dia0.getTime() - d * 864e5)
  const fecha = f.toISOString().slice(0, 10)
  const dow = f.getUTCDay()
  if (dow === 0) continue // domingo no se reparte
  const factor = dow === 6 ? 0.6 : 1
  for (const c of clientes) {
    const prob = (c.tipo === "hogar" ? 0.18 : c.tipo === "oficina" ? 0.35 : 0.45) * factor
    if (azar() > prob) continue
    const garrafones = c.tipo === "hogar" ? 1 + Math.floor(azar() * 3) : 3 + Math.floor(azar() * 10)
    let estado = azar() < 0.03 ? "cancelado" : "entregado"
    let hora = 8 + Math.floor(azar() * 10), min = Math.floor(azar() * 60)
    if (d === 0 && estado === "entregado" && hora >= 10) estado = hora < 13 ? "en_ruta" : "pendiente"
    pedidos.push({ cliente_id: c.id, unidad_id: c._unidad, fecha, garrafones, monto: garrafones * PRECIO, estado,
      entregado_en: estado === "entregado" ? `${fecha}T${String(hora).padStart(2, "0")}:${String(min).padStart(2, "0")}:00-06:00` : null })
  }
}

const geocercas = [
  { id: "GEO-ZONA-GDL", nombre: "Zona de reparto metropolitana", tipo: "zona_reparto", color: "#0f766e", geometria: poligono(ZONA) },
  { id: "GEO-PLANTA", nombre: "Planta Zapopan", tipo: "planta", color: "#2563eb", geometria: poligono(cuadro(PLANTA, 350)) },
]
// Bitácora de mantenimiento (últimos 6 meses y lo programado).
const servicios = []
const catalogo = [
  ["afinacion", "Afinación mayor y cambio de aceite", "Taller Mecánico Del Valle", 4200],
  ["llantas", "Cambio de 4 llantas", "Llantera Periférico", 9800],
  ["frenos", "Balatas y rectificado de discos", "Frenos y Clutch Zapopan", 3600],
  ["verificacion", "Verificación vehicular semestral", "Centro de verificación Jalisco", 650],
  ["reparacion", "Reparación de suspensión", "Taller Mecánico Del Valle", 7400],
]
for (const u of unidades) {
  for (let k = 0; k < 3; k++) {
    const [tipo, descripcion, proveedor, base] = elegir(catalogo)
    const dias = Math.floor(azar() * 180)
    const fecha = new Date(dia0.getTime() - dias * 864e5).toISOString().slice(0, 10)
    servicios.push({ unidad_id: u.id, fecha, tipo, descripcion, proveedor, costo: Math.round(base * (0.85 + azar() * 0.3)), estado: "terminado" })
  }
}
servicios.push({ unidad_id: "CNT-U09", fecha: "2026-10-27", tipo: "reparacion", descripcion: "Cambio de clutch", proveedor: "Frenos y Clutch Zapopan", costo: 11200, estado: "en_curso" })
servicios.push({ unidad_id: "CNT-U04", fecha: "2026-11-05", tipo: "verificacion", descripcion: "Verificación vehicular semestral", proveedor: "Centro de verificación Jalisco", costo: 650, estado: "programado" })
servicios.push({ unidad_id: "CNT-U07", fecha: "2026-11-03", tipo: "afinacion", descripcion: "Afinación mayor y cambio de aceite", proveedor: "Taller Mecánico Del Valle", costo: 4300, estado: "programado" })

const integraciones = [{ id: "rastrea", nombre: "Rastrea GPS", estado: "desconectada", api_url: null, api_key: null }]

const sql = [
  "-- Generado por scripts/generar-seed.mjs. No editar a mano.",
  "begin;",
  "truncate public.cnt_servicios_flota, public.cnt_posiciones, public.cnt_pedidos, public.cnt_clientes, public.cnt_unidades, public.cnt_operadores, public.cnt_plantas, public.cnt_geocercas, public.cnt_integraciones restart identity cascade;",
  insert("cnt_plantas", plantas), insert("cnt_operadores", operadores), insert("cnt_unidades", unidades),
  insert("cnt_clientes", clientes.map((c) => { const { _unidad, ...resto } = c; void _unidad; return resto })),
  ...Array.from({ length: Math.ceil(pedidos.length / 1000) }, (_, i) => insert("cnt_pedidos", pedidos.slice(i * 1000, (i + 1) * 1000))),
  insert("cnt_servicios_flota", servicios), insert("cnt_geocercas", geocercas), insert("cnt_integraciones", integraciones),
  "commit;",
].join("\n")
await writeFile(new URL("../supabase/seed.sql", import.meta.url), sql)
console.log({ clientes: clientes.length, pedidos: pedidos.length, hoy: pedidos.filter((p) => p.fecha === HOY).length })
