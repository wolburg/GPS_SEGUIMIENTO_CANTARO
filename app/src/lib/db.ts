import "server-only"
import { createClient } from "@supabase/supabase-js"

// Cliente con la llave secreta: solo vive en el servidor. Las tablas cnt_* tienen RLS sin políticas,
// así que nadie más puede leerlas desde el navegador.
const url = process.env.SUPABASE_URL
const llave = process.env.SUPABASE_SECRET_KEY
if (!url || !llave) throw new Error("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en .env.local")

export const db = createClient(url, llave, { auth: { persistSession: false } })
