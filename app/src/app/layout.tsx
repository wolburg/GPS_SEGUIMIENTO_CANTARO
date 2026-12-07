import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Navegacion } from "@/components/navegacion"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Cántaro · Flota",
  description: "Demo de una distribuidora de agua purificada en Guadalajara: pedidos, flota y rastreo GPS. Datos ficticios.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-background">
        <div className="min-h-svh p-2 sm:p-3">
          <div className="flex min-h-full flex-col rounded-[24px] border bg-canvas shadow-[0_1px_3px_oklch(0_0_0/0.04)] sm:rounded-[28px]">
            <header className="flex items-center gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
              <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-bold text-white">C</span>
              <span className="font-semibold">Cántaro</span>
              <span className="hidden text-sm text-muted-foreground md:inline">Agua purificada · Guadalajara</span>
              <div className="ml-auto">
                <Navegacion />
              </div>
            </header>
            <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-6 pb-10 sm:px-8">{children}</main>
            <footer className="px-4 pb-6 sm:px-8">
              <p className="text-xs text-muted-foreground">
                Demo para el taller CompañIA. Empresa, unidades, clientes y proveedor de GPS ficticios. Mapa © OpenStreetMap · OpenFreeMap.
              </p>
            </footer>
          </div>
        </div>
        <Toaster position="top-center" />
      </body>
    </html>
  )
}
