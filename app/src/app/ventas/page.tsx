import Link from "next/link"
import { EncabezadoModulo, fechaCorta, mxn, Paginacion } from "@/components/modulo"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { type EstadoPedido, leerPedidos } from "@/lib/modulos"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

const ESTADOS: Record<EstadoPedido, { texto: string; clase: string }> = {
  pendiente: { texto: "Pendiente", clase: "bg-amber-500/12 text-amber-700" },
  en_ruta: { texto: "En ruta", clase: "bg-sky-500/12 text-sky-700" },
  entregado: { texto: "Entregado", clase: "bg-brand/12 text-brand" },
  cancelado: { texto: "Cancelado", clase: "bg-muted text-muted-foreground" },
}

export default async function Ventas({ searchParams }: { searchParams: Promise<{ estado?: string; p?: string }> }) {
  const sp = await searchParams
  const estado = sp.estado && sp.estado in ESTADOS ? (sp.estado as EstadoPedido) : undefined
  const pagina = Math.max(1, Number(sp.p) || 1)
  const { filas, total, paginas } = await leerPedidos({ estado, pagina })
  const enlace = (e: EstadoPedido | undefined, p = 1) => `/ventas?${new URLSearchParams({ ...(e ? { estado: e } : {}), ...(p > 1 ? { p: String(p) } : {}) })}`

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoModulo
        titulo="Ventas"
        descripcion="Pedidos de garrafones a domicilio, con la unidad que los entrega."
        aqui="Cada pedido sabe qué camión lo lleva; el estado cambia con la ruta y se cruza con el GPS."
        odoo="App Ventas: cotizaciones, pedidos de venta y facturas. Se adapta con configuración y campos personalizados; la entrega por camión se resuelve con Inventario o un desarrollo."
      />
      <div className="flex flex-wrap gap-2">
        {([undefined, ...Object.keys(ESTADOS)] as (EstadoPedido | undefined)[]).map((e) => (
          <Link key={e ?? "todos"} href={enlace(e)} className={cn("rounded-full border px-3 py-1 text-sm", estado === e ? "bg-primary text-primary-foreground" : "bg-card")}>
            {e ? ESTADOS[e].texto : "Todos"}
          </Link>
        ))}
        <span className="ml-auto self-center text-sm text-muted-foreground tabular">{total.toLocaleString("es-MX")} pedidos</span>
        <Link href="/ventas/nueva" className={cn(buttonVariants(), "rounded-full px-3.5")}>
          Nueva venta
        </Link>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Folio</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead className="text-right">Garrafones</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="pr-4">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="pl-4 font-mono text-xs">PV-{String(p.id).padStart(5, "0")}</TableCell>
                <TableCell className="tabular">{fechaCorta(p.fecha)}</TableCell>
                <TableCell>
                  <span className="block">{p.cliente.nombre}</span>
                  <span className="block text-xs text-muted-foreground">{p.cliente.colonia}</span>
                </TableCell>
                <TableCell className="tabular">{p.unidad_id ?? "—"}</TableCell>
                <TableCell className="text-right tabular">{p.garrafones}</TableCell>
                <TableCell className="text-right tabular">{mxn(p.monto)}</TableCell>
                <TableCell className="pr-4">
                  <Badge className={cn("border-0", ESTADOS[p.estado as EstadoPedido].clase)}>{ESTADOS[p.estado as EstadoPedido].texto}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} paginas={paginas} href={(p) => enlace(estado, p)} />
    </div>
  )
}
