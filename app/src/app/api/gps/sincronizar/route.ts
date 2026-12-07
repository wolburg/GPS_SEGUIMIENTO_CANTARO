import { leerTablero, sincronizarGps } from "@/lib/datos"

export const dynamic = "force-dynamic"

// El tablero llama aquí cada pocos segundos: trae posiciones de Rastrea, las guarda y devuelve el tablero.
export async function POST() {
  await sincronizarGps()
  return Response.json(await leerTablero())
}
