# Cántaro · seguimiento de flota con GPS

Demo para comparar dos caminos para el mismo negocio: una **app a la medida** (Next.js + Supabase + mapa en vivo)
y **Odoo 19** con los mismos datos.

**Cántaro** es una distribuidora ficticia de agua purificada en Guadalajara: una planta en Zapopan, 9 camiones
(8 con GPS y uno en taller), 216 clientes y pedidos de los últimos 60 días. Todo es inventado: la empresa, las
personas y el proveedor de GPS.

```
.
├── app/    App a la medida: tablero con mapa, ventas, contactos y flota + GPS simulado
└── odoo/   Odoo 19 local en Docker con los mismos datos
```

## `app/` · la app a la medida

Tablero web con cuatro módulos: **Tablero**, **Ventas**, **Contactos** y **Flota**.

| Pieza | Qué es |
|---|---|
| `src/` | App Next.js 16 + React 19 + Tailwind 4 + shadcn/ui. Páginas en `src/app`, lógica en `src/lib`. |
| `gps-simulador/` | **Rastrea GPS**, un proveedor ficticio (`:4100`) con API tipo la de uno real (`/v1/devices`, `/v1/positions/latest`) y consola para copiar la llave. Las rutas siguen calles reales y la simulación va acelerada ×8. |
| `src/lib/rastrea.ts` | Conector que traduce la respuesta del proveedor al modelo de la app. Si se cambia de proveedor, solo cambia este archivo. |
| `src/components/mapa.tsx` | Mapa en vivo con MapLibre + OpenFreeMap (gratis, sin llave). |
| `supabase/` | Migraciones (tablas `cnt_*`) y `seed.sql` con los datos. Incluye geocercas «Zona de reparto metropolitana» y «Planta Zapopan». |
| `scripts/` | Generador del seed (semilla fija), de ventas históricas y utilidades de import/export a Excel. |
| `datos/` | Excel de ejemplo (`cantaro-datos.xlsx` y ventas de julio y agosto) para importar en vivo. |

Flujo de datos:

```
Rastrea GPS (:4100)  →  /api/gps/sincronizar  →  Supabase (cnt_posiciones, cnt_unidades)  →  Tablero
 API con X-Api-Key       cada 3 s, mientras         bitácora + última posición               mapa MapLibre
                         esté conectada
```

### Cómo correrla

Requisitos: Node.js, pnpm y un proyecto de Supabase con el esquema y los datos cargados.

```bash
cd app
cp .env.example .env.local   # llena SUPABASE_URL, SUPABASE_SECRET_KEY y SUPABASE_DB_PASSWORD
pnpm install                 # solo la primera vez
pnpm demo                    # GPS simulado (:4100) + app (:3000)
```

- App: <http://localhost:3000>
- Consola del GPS: <http://localhost:4100> (de ahí se copia la llave de API)

> `.env.example` está en `.gitignore` por el patrón `.env*`. Si no lo encuentras, crea `.env.local` con esas tres variables.

Para cargar el esquema y los datos en Supabase: aplica `app/supabase/migrations/` y luego `app/supabase/seed.sql`
(se regenera con `pnpm seed`).

### Demo en vivo

1. Con el GPS desconectado, el tablero muestra los indicadores desde Supabase y el mapa dice que las unidades no transmiten.
2. Abre la consola de Rastrea (`:4100`), copia la llave y en el tablero pulsa **Conectar GPS** → pégala.
3. Las unidades empiezan a moverse. **La CNT-U07 sale de la zona de reparto unos 45 s después de conectar** y
   regresa unos 4 minutos después. Las demás nunca salen.
4. Ventas, Contactos y Flota: cada módulo se compara con su equivalente en Odoo.

También puedes capturar pedidos en `/ventas/nueva` y ver cómo aparecen al instante en todos los módulos.

## `odoo/` · el mismo negocio en Odoo

Odoo 19 Community en Docker con **Contactos, Ventas y Flota** y los mismos datos que la app.

```bash
cd odoo
docker compose up -d        # http://localhost:8069 · base «cantaro»
docker compose stop         # apagar sin perder datos
```

Usuario local de prueba: `admin` / `admin` (solo para esta instalación local).

- **Contactos:** 216 clientes (referencia `CLI-…`), conductores y talleres.
- **Ventas:** pedidos de los últimos 14 días, con el producto «Garrafón de agua purificada 20 L» a $45, en MXN.
- **Flota:** 9 vehículos con placas, conductor, año, odómetro, etiqueta «GPS Rastrea» y bitácora de servicios.

Odoo Flota no trae mapa en vivo ni geocercas: eso es lo que la app a la medida sí construye. En Odoo haría falta
una app de terceros o un módulo propio.

Para recrearlo desde cero y cargar los datos (`cargar_datos.py` lee Supabase con la llave de `.env.local`):

```bash
docker compose down -v && docker compose up -d db
docker compose run --rm odoo odoo -d cantaro -i base,contacts,sale_management,fleet --without-demo=all --load-language=es_MX --stop-after-init
docker compose up -d odoo
python3 cargar_datos.py
```

> `cargar_datos.py` busca el `.env.local` en `../demo-flota/`, pero en este repo la carpeta se llama `app/`.
> Ajusta esa ruta en el script o copia el archivo.

## Notas

- Las llaves de este repo (la del simulador de GPS y `odoo-local` del Docker) son de demostración.
- Nunca subas `.env.local`: tiene la llave secreta y la contraseña de la base de datos.
