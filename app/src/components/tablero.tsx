"use client"

import { useCallback, useEffect, useState, useTransition } from "react"
import { Droplets, PackageCheck, PlugZap, Radio, Truck, Wallet } from "lucide-react"
import { toast } from "sonner"
import { conectarRastrea, desconectarRastrea } from "@/app/acciones"
import { Mapa } from "@/components/mapa"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { EstadoUnidad, Tablero as DatosTablero } from "@/lib/tipos"
import { cn } from "@/lib/utils"

const INTERVALO_MS = 3000

const mxn = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })

const ESTADOS: Record<EstadoUnidad, { texto: string; clase: string }> = {
  en_movimiento: { texto: "En movimiento", clase: "bg-brand/12 text-brand" },
  detenida: { texto: "Detenida", clase: "bg-amber-500/12 text-amber-700" },
  apagada: { texto: "Motor apagado", clase: "bg-muted text-muted-foreground" },
  sin_senal: { texto: "Sin señal", clase: "bg-muted text-muted-foreground" },
  taller: { texto: "En taller", clase: "bg-muted text-muted-foreground" },
}

function hace(iso: string | null, ahora: number) {
  if (!iso) return "—"
  const s = Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 1000))
  if (s < 60) return `hace ${s} s`
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  return new Date(iso).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })
}

export function Tablero({ inicial }: { inicial: DatosTablero }) {
  const [datos, setDatos] = useState(inicial)
  const [seleccionada, setSeleccionada] = useState<string | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [ahora, setAhora] = useState(() => Date.now())
  const conectada = datos.integracion.estado === "conectada"

  const sincronizar = useCallback(async () => {
    try {
      const res = await fetch("/api/gps/sincronizar", { method: "POST" })
      if (res.ok) setDatos(await res.json())
    } catch {
      // Sin red: se reintenta en el siguiente ciclo.
    }
  }, [])

  useEffect(() => {
    if (!conectada) return
    const id = setInterval(sincronizar, INTERVALO_MS)
    return () => clearInterval(id)
  }, [conectada, sincronizar])

  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const { indicadores: k, unidades } = datos
  const transmitiendo = unidades.filter((u) => u.estado !== "sin_senal" && u.estado !== "taller").length
  const enMovimiento = unidades.filter((u) => u.estado === "en_movimiento").length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground capitalize">
            {new Date(ahora).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Mexico_City" })}
          </p>
          <h1 className="text-2xl font-semibold">Operación de hoy</h1>
        </div>
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="flex items-center gap-3 rounded-full border bg-card py-1.5 pr-4 pl-1.5 text-left text-sm shadow-xs transition hover:bg-muted"
        >
          <span className={cn("grid size-8 place-items-center rounded-full", conectada ? "bg-brand/12 text-brand" : "bg-muted text-muted-foreground")}>
            {conectada ? <Radio className="size-4" /> : <PlugZap className="size-4" />}
          </span>
          <span>
            <span className="block font-medium">Rastrea GPS</span>
            <span className="block text-xs text-muted-foreground">
              {conectada ? `Conectado · ${hace(datos.integracion.ultimaSincronizacion, ahora)}` : "Sin conectar"}
            </span>
          </span>
          {conectada && <span className="ml-1 size-2 animate-pulse rounded-full bg-brand" />}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador icono={Truck} titulo="Unidades transmitiendo" valor={`${transmitiendo} de ${unidades.length}`} detalle={`${enMovimiento} en movimiento`} />
        <Indicador icono={PackageCheck} titulo="Pedidos entregados" valor={`${k.entregadosHoy} de ${k.pedidosHoy}`} detalle={`${k.pedidosHoy - k.entregadosHoy} por entregar`} />
        <Indicador icono={Droplets} titulo="Garrafones de hoy" valor={k.garrafonesHoy.toLocaleString("es-MX")} detalle="programados" />
        <Indicador icono={Wallet} titulo="Ventas de hoy" valor={mxn(k.ventasHoy)} detalle={`${mxn(k.ventasSemana)} en 7 días`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="relative h-[560px] overflow-hidden rounded-2xl border bg-muted">
          <Mapa unidades={unidades} geocercas={datos.geocercas} seleccionada={seleccionada} onSeleccionar={setSeleccionada} />
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 rounded-lg bg-card/90 px-3 py-2 text-xs shadow-sm backdrop-blur">
            {datos.geocercas.map((g) => (
              <span key={g.id} className="flex items-center gap-2">
                <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: g.color }} />
                {g.nombre}
              </span>
            ))}
          </div>
          {!conectada && (
            <div className="absolute inset-0 grid place-items-center bg-background/55 backdrop-blur-[2px]">
              <div className="max-w-xs rounded-2xl border bg-card p-5 text-center shadow-sm">
                <PlugZap className="mx-auto mb-2 size-6 text-muted-foreground" />
                <p className="font-medium">Las unidades no están transmitiendo</p>
                <p className="mt-1 text-sm text-muted-foreground">Conecta el servicio de GPS para ver la flota en tiempo real.</p>
                <Button className="mt-4" onClick={() => setAbierto(true)}>
                  Conectar GPS
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex max-h-[560px] flex-col rounded-2xl border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="font-medium">Unidades</h2>
            <p className="text-xs text-muted-foreground">Planta Zapopan · {unidades.length} camiones</p>
          </div>
          <ul className="flex-1 divide-y overflow-y-auto">
            {unidades.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => setSeleccionada(u.id)}
                  className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-muted/60", seleccionada === u.id && "bg-muted")}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold tabular">{u.id.slice(-2)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{u.operador ?? "Sin operador"}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {u.id} · {u.placas}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <Badge className={cn("border-0", ESTADOS[u.estado].clase)}>{ESTADOS[u.estado].texto}</Badge>
                    <span className="text-[11px] text-muted-foreground tabular">
                      {u.estado === "en_movimiento" ? `${Math.round(u.velocidadKmh ?? 0)} km/h` : u.tieneGps ? hace(u.ultimaSenal, ahora) : "Sin GPS"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <PanelIntegracion abierto={abierto} onAbierto={setAbierto} datos={datos} onCambio={sincronizar} />
    </div>
  )
}

function Indicador({ icono: Icono, titulo, valor, detalle }: { icono: typeof Truck; titulo: string; valor: string; detalle: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icono className="size-4" />
        {titulo}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular">{valor}</p>
      <p className="text-xs text-muted-foreground">{detalle}</p>
    </div>
  )
}

function PanelIntegracion({
  abierto,
  onAbierto,
  datos,
  onCambio,
}: {
  abierto: boolean
  onAbierto: (v: boolean) => void
  datos: DatosTablero
  onCambio: () => Promise<void>
}) {
  const [url, setUrl] = useState(datos.integracion.apiUrl ?? "http://localhost:4100/v1")
  const [llave, setLlave] = useState("")
  const [pendiente, iniciar] = useTransition()
  const { integracion } = datos
  const conectada = integracion.estado === "conectada"

  const conectar = () =>
    iniciar(async () => {
      const r = await conectarRastrea(url, llave)
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      toast.success(`Conectado a Rastrea: ${r.equipos} equipos GPS`)
      setLlave("")
      onAbierto(false)
      await onCambio()
    })

  const desconectar = () =>
    iniciar(async () => {
      const r = await desconectarRastrea()
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      toast("Rastrea desconectado")
      await onCambio()
    })

  return (
    <Sheet open={abierto} onOpenChange={onAbierto}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Rastrea GPS</SheetTitle>
          <SheetDescription>Proveedor de rastreo instalado en los camiones. Cada pocos segundos la app pide la posición de cada unidad y la guarda en la base de datos.</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          {conectada ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Estado</dt>
              <dd className="font-medium text-brand">Conectado</dd>
              <dt className="text-muted-foreground">Servicio</dt>
              <dd className="truncate font-mono text-xs leading-5">{integracion.apiUrl}</dd>
              <dt className="text-muted-foreground">Desde</dt>
              <dd>{integracion.conectadaEn ? new Date(integracion.conectadaEn).toLocaleTimeString("es-MX") : "—"}</dd>
              {integracion.ultimoError && (
                <>
                  <dt className="text-muted-foreground">Último error</dt>
                  <dd className="text-destructive">{integracion.ultimoError}</dd>
                </>
              )}
            </dl>
          ) : (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="rastrea-url">URL de la API</FieldLabel>
                <Input id="rastrea-url" value={url} onChange={(e) => setUrl(e.target.value)} className="font-mono text-xs" />
              </Field>
              <Field>
                <FieldLabel htmlFor="rastrea-llave">Llave de API</FieldLabel>
                <Input id="rastrea-llave" value={llave} onChange={(e) => setLlave(e.target.value)} placeholder="rst_live_…" className="font-mono text-xs" />
                <FieldDescription>Se copia de la consola de Rastrea, en «Credenciales de API».</FieldDescription>
              </Field>
            </FieldGroup>
          )}
        </div>
        <SheetFooter>
          {conectada ? (
            <Button variant="outline" onClick={desconectar} disabled={pendiente}>
              Desconectar
            </Button>
          ) : (
            <Button onClick={conectar} disabled={pendiente || !llave}>
              {pendiente ? "Probando conexión…" : "Conectar"}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
