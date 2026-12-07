"use client"

import { useActionState, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { registrarVenta } from "@/app/ventas/acciones"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Cliente = { id: string; nombre: string; colonia: string; unidad_id: string | null }
type Unidad = { id: string; placas: string; operador: string | null }

const ESTADOS = [
  { valor: "pendiente", texto: "Pendiente" },
  { valor: "en_ruta", texto: "En ruta" },
  { valor: "entregado", texto: "Entregado" },
]
const SELECT =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
const mxn = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })

export function NuevaVenta({ clientes, unidades, hoy, precio }: { clientes: Cliente[]; unidades: Unidad[]; hoy: string; precio: number }) {
  const router = useRouter()
  const [resultado, enviar, enviando] = useActionState(registrarVenta, null)
  const [clienteId, setClienteId] = useState("")
  const [unidadId, setUnidadId] = useState("")
  const [garrafones, setGarrafones] = useState(1)
  const [precioUnitario, setPrecioUnitario] = useState(precio)

  useEffect(() => {
    if (!resultado) return
    if (resultado.ok) {
      toast.success(`Venta ${resultado.folio} registrada`)
      router.push("/ventas")
    } else toast.error(resultado.error)
  }, [resultado, router])

  const colonias = Map.groupBy(clientes, (c) => c.colonia)
  const elegirCliente = (id: string) => {
    setClienteId(id)
    setUnidadId(clientes.find((c) => c.id === id)?.unidad_id ?? "")
  }

  return (
    <form action={enviar} className="rounded-2xl border bg-card p-5 sm:p-6">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="cliente_id">Cliente</FieldLabel>
          <select id="cliente_id" name="cliente_id" required value={clienteId} onChange={(e) => elegirCliente(e.target.value)} className={SELECT}>
            <option value="" disabled>
              Elige un cliente
            </option>
            {[...colonias].map(([colonia, lista]) => (
              <optgroup key={colonia} label={colonia}>
                {lista.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.id}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="fecha">Fecha</FieldLabel>
            <Input id="fecha" name="fecha" type="date" required defaultValue={hoy} />
          </Field>
          <Field>
            <FieldLabel htmlFor="unidad_id">Unidad que entrega</FieldLabel>
            <select id="unidad_id" name="unidad_id" value={unidadId} onChange={(e) => setUnidadId(e.target.value)} className={SELECT}>
              <option value="">Sin asignar</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.id} · {u.placas}
                  {u.operador ? ` · ${u.operador}` : ""}
                </option>
              ))}
            </select>
            <FieldDescription>Se propone la unidad que le entregó la última vez.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="garrafones">Garrafones</FieldLabel>
            <Input id="garrafones" name="garrafones" type="number" min={1} max={500} step={1} required value={garrafones} onChange={(e) => setGarrafones(Number(e.target.value))} />
          </Field>
          <Field>
            <FieldLabel htmlFor="precio">Precio por garrafón</FieldLabel>
            <Input id="precio" name="precio" type="number" min={0} step={0.5} required value={precioUnitario} onChange={(e) => setPrecioUnitario(Number(e.target.value))} />
          </Field>
        </div>
        <Field>
          <FieldLabel>Estado</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {ESTADOS.map((e) => (
              <label key={e.valor} className="cursor-pointer">
                <input type="radio" name="estado" value={e.valor} defaultChecked={e.valor === "pendiente"} className="peer sr-only" />
                <span className={cn("block rounded-full border bg-card px-3 py-1 text-sm", "peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50")}>
                  {e.texto}
                </span>
              </label>
            ))}
          </div>
        </Field>
        <div className="flex flex-wrap items-center gap-3 border-t pt-5">
          <p className="text-sm text-muted-foreground">
            Total <span className="ml-1 text-lg font-semibold text-foreground tabular">{mxn((garrafones || 0) * (precioUnitario || 0))}</span>
          </p>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={() => router.push("/ventas")}>
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? "Guardando…" : "Registrar venta"}
            </Button>
          </div>
        </div>
      </FieldGroup>
    </form>
  )
}
