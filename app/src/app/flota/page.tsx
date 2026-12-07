import { EncabezadoModulo, fechaCorta, mxn } from "@/components/modulo"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { haceDiasIsoMx } from "@/lib/fechas"
import { leerFlota } from "@/lib/modulos"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

const SERVICIO: Record<string, string> = { programado: "Programado", en_curso: "En taller", terminado: "Terminado" }

export default async function Flota() {
  const { unidades, servicios } = await leerFlota()
  const desde = haceDiasIsoMx(180)
  const costo6m = servicios.filter((s) => s.fecha >= desde && s.estado !== "programado").reduce((t, s) => t + Number(s.costo), 0)

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoModulo
        titulo="Flota"
        descripcion={`${unidades.length} camiones de reparto · ${mxn(costo6m)} en mantenimiento los últimos 6 meses.`}
        aqui="La flota se conecta al GPS: posición en vivo, geocercas y alertas en la misma pantalla que los pedidos."
        odoo="App Flota: vehículos, conductores, odómetro, contratos y servicios. El rastreo GPS en mapa y las geocercas no vienen incluidos; se agregan con apps de terceros o un desarrollo."
      />
      <div className="overflow-hidden rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Unidad</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Conductor</TableHead>
              <TableHead className="text-right">Odómetro</TableHead>
              <TableHead className="text-right">Capacidad</TableHead>
              <TableHead>GPS</TableHead>
              <TableHead className="pr-4">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {unidades.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="pl-4">
                  <span className="block font-medium">{u.id}</span>
                  <span className="block text-xs text-muted-foreground">{u.placas}</span>
                </TableCell>
                <TableCell>
                  {u.modelo} <span className="text-muted-foreground">{u.anio}</span>
                </TableCell>
                <TableCell>
                  <span className="block">{u.operador?.nombre ?? "—"}</span>
                  {u.operador && <span className="block text-xs text-muted-foreground">Licencia vence {fechaCorta(u.operador.licencia_vence)}</span>}
                </TableCell>
                <TableCell className="text-right tabular">{u.odometro_km?.toLocaleString("es-MX")} km</TableCell>
                <TableCell className="text-right tabular">{u.capacidad_garrafones} garrafones</TableCell>
                <TableCell>{u.gps_proveedor ? "Rastrea" : <span className="text-muted-foreground">Sin equipo</span>}</TableCell>
                <TableCell className="pr-4">
                  <Badge className={cn("border-0", u.estado === "activa" ? "bg-brand/12 text-brand" : "bg-amber-500/12 text-amber-700")}>
                    {u.estado === "activa" ? "Activa" : "En taller"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div>
        <h2 className="mb-3 font-medium">Servicios y mantenimiento</h2>
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Fecha</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead>Servicio</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead className="text-right">Costo</TableHead>
                <TableHead className="pr-4">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {servicios.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="pl-4 tabular">{fechaCorta(s.fecha)}</TableCell>
                  <TableCell>{s.unidad_id}</TableCell>
                  <TableCell>{s.descripcion}</TableCell>
                  <TableCell className="text-muted-foreground">{s.proveedor}</TableCell>
                  <TableCell className="text-right tabular">{mxn(s.costo)}</TableCell>
                  <TableCell className="pr-4">{SERVICIO[s.estado]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
