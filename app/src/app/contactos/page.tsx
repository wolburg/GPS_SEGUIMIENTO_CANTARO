import { EncabezadoModulo, fechaCorta, mxn, Paginacion } from "@/components/modulo"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { leerClientes } from "@/lib/modulos"

export const dynamic = "force-dynamic"

const TIPOS: Record<string, string> = { hogar: "Hogar", oficina: "Oficina", tienda: "Tienda", restaurante: "Restaurante", escuela: "Escuela" }

export default async function Contactos({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const sp = await searchParams
  const pagina = Math.max(1, Number(sp.p) || 1)
  const busqueda = sp.q?.trim() || undefined
  const { filas, total, paginas } = await leerClientes({ pagina, busqueda })

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoModulo
        titulo="Contactos"
        descripcion="Clientes de reparto, ordenados por lo que han comprado en los últimos 60 días."
        aqui="La ficha del cliente trae su ubicación en el mapa y su consumo; se puede calcular cuándo le toca volver a pedir."
        odoo="App Contactos: directorio compartido por Ventas, Facturación y el resto de las apps. Los indicadores por cliente se arman con reportes o campos calculados."
      />
      <form className="flex items-center gap-3">
        <Input name="q" defaultValue={busqueda} placeholder="Buscar por nombre o colonia" className="max-w-xs bg-card" />
        <span className="ml-auto text-sm text-muted-foreground tabular">{total} clientes</span>
      </form>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Cliente</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Colonia</TableHead>
              <TableHead className="text-right">Pedidos</TableHead>
              <TableHead className="text-right">Garrafones</TableHead>
              <TableHead className="text-right">Ventas 60 días</TableHead>
              <TableHead className="pr-4">Último pedido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="pl-4">
                  <span className="block">{c.nombre}</span>
                  <span className="block font-mono text-xs text-muted-foreground">{c.id}</span>
                </TableCell>
                <TableCell>{TIPOS[c.tipo] ?? c.tipo}</TableCell>
                <TableCell>
                  <span className="block">{c.colonia}</span>
                  <span className="block text-xs text-muted-foreground">{c.municipio}</span>
                </TableCell>
                <TableCell className="text-right tabular">{c.pedidos}</TableCell>
                <TableCell className="text-right tabular">{c.garrafones}</TableCell>
                <TableCell className="text-right tabular">{mxn(c.ventas)}</TableCell>
                <TableCell className="pr-4 tabular">{c.ultimo_pedido ? fechaCorta(c.ultimo_pedido) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} paginas={paginas} href={(p) => `/contactos?${new URLSearchParams({ ...(busqueda ? { q: busqueda } : {}), p: String(p) })}`} />
    </div>
  )
}
