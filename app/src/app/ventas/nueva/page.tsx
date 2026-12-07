import { NuevaVenta } from "@/components/nueva-venta"
import { hoyIsoMx } from "@/lib/fechas"
import { leerCatalogoVenta } from "@/lib/modulos"

export const dynamic = "force-dynamic"

const PRECIO = 45 // MXN por garrafón a domicilio, el mismo de los datos

export default async function Nueva() {
  const { clientes, unidades } = await leerCatalogoVenta()
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Nueva venta</h1>
        <p className="text-sm text-muted-foreground">Captura un pedido de garrafones. Aparece al instante en Ventas, Contactos y el Tablero.</p>
      </div>
      <NuevaVenta clientes={clientes} unidades={unidades} hoy={hoyIsoMx()} precio={PRECIO} />
    </div>
  )
}
