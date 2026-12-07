import Link from "next/link"
import { cn } from "@/lib/utils"

// Encabezado de cada módulo y la comparación «a la medida» contra Odoo.
export function EncabezadoModulo({ titulo, descripcion, odoo, aqui }: { titulo: string; descripcion: string; odoo: string; aqui: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descripcion}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-brand uppercase">A la medida (esta app)</p>
          <p className="mt-1 text-sm">{aqui}</p>
        </div>
        <div className="rounded-2xl border border-dashed bg-card/60 p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Con Odoo</p>
          <p className="mt-1 text-sm">{odoo}</p>
        </div>
      </div>
    </div>
  )
}

export function Paginacion({ pagina, paginas, href }: { pagina: number; paginas: number; href: (p: number) => string }) {
  const boton = (p: number, texto: string, desactivado: boolean) => (
    <Link
      href={href(p)}
      aria-disabled={desactivado}
      className={cn("rounded-full border bg-card px-3 py-1 text-sm", desactivado && "pointer-events-none opacity-40")}
    >
      {texto}
    </Link>
  )
  return (
    <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
      {boton(pagina - 1, "Anterior", pagina <= 1)}
      <span className="tabular">
        Página {pagina} de {paginas}
      </span>
      {boton(pagina + 1, "Siguiente", pagina >= paginas)}
    </div>
  )
}

export const mxn = (n: number) => Number(n).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 })
export const fechaCorta = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })
