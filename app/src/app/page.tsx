import { Tablero } from "@/components/tablero"
import { leerTablero } from "@/lib/datos"

export const dynamic = "force-dynamic"

export default async function Pagina() {
  return <Tablero inicial={await leerTablero()} />
}
