"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const MODULOS = [
  { href: "/", texto: "Tablero" },
  { href: "/ventas", texto: "Ventas" },
  { href: "/contactos", texto: "Contactos" },
  { href: "/flota", texto: "Flota" },
]

export function Navegacion() {
  const ruta = usePathname()
  return (
    <nav className="flex gap-1 overflow-x-auto rounded-full border bg-card p-1 text-sm">
      {MODULOS.map((m) => {
        const activo = m.href === "/" ? ruta === "/" : ruta.startsWith(m.href)
        return (
          <Link
            key={m.href}
            href={m.href}
            className={cn("rounded-full px-3.5 py-1.5 whitespace-nowrap transition", activo ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {m.texto}
          </Link>
        )
      })}
    </nav>
  )
}
