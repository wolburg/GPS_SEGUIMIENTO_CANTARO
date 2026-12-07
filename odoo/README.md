# Odoo local · Cántaro

Odoo 19 Community en Docker con **Contactos, Ventas y Flota** y los mismos datos de la app a la medida
(`../demo-flota`), para comparar los dos caminos en la sesión 3.

```bash
docker compose up -d        # http://localhost:8069 · base «cantaro»
docker compose stop         # apagar sin perder datos
```

Usuario local de prueba: `admin` / `admin` (solo esta instalación local).

## Qué tiene

- **Contactos:** 216 clientes (referencia `CLI-…`), conductores y talleres.
- **Ventas:** pedidos de los últimos 14 días. Entregados y en ruta quedan confirmados, pendientes como cotización
  y cancelados como cancelados. La referencia del cliente lleva la unidad y el folio de la app (`CNT-U04 · PV-…`).
- **Flota:** 9 vehículos con placas, conductor, año, odómetro, etiqueta «GPS Rastrea» y bitácora de servicios.
- Producto «Garrafón de agua purificada 20 L» a $45, sin impuestos; empresa en MXN.

Odoo Flota no trae mapa en vivo ni geocercas: eso es lo que en la app a la medida sí se construye.
Para agregarlo en Odoo haría falta una app de terceros o un módulo propio.

## Recrear desde cero

```bash
docker compose down -v && docker compose up -d db
docker compose run --rm odoo odoo -d cantaro -i base,contacts,sale_management,fleet --without-demo=all --load-language=es_MX --stop-after-init
docker compose up -d odoo
python3 cargar_datos.py     # lee Supabase con ../demo-flota/.env.local
```
