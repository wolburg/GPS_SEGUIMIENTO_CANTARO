# Cántaro · demo de flota con GPS

Demo para la sesión 3 del taller CompañIA. **Cántaro** es una distribuidora ficticia de agua purificada en
Guadalajara: una planta en Zapopan, 9 camiones (8 con GPS y uno en taller), 216 clientes y pedidos de los
últimos 60 días. Todo es inventado: la empresa, las personas y el proveedor de GPS.

```bash
pnpm install   # solo la primera vez
pnpm demo      # levanta el GPS simulado (:4100) y la app (:3000)
```

- App: http://localhost:3000 — Tablero, Ventas, Contactos y Flota.
- Consola del proveedor de GPS: http://localhost:4100 — de ahí se copia la llave de API.
- Odoo con los mismos datos: `../odoo/` (http://localhost:8069).

## Cómo está armada

```
Rastrea GPS (simulado, :4100)  →  /api/gps/sincronizar  →  Supabase (cnt_posiciones, cnt_unidades)  →  Tablero
   API con X-Api-Key              cada 3 s, mientras la         bitácora + última posición               mapa MapLibre
                                  integración esté conectada
```

- **Supabase:** proyecto compartido `demos` (`ingkilekatnvruiemgmd`), tablas con prefijo `cnt_`. Esquema en
  `supabase/migrations/`, datos en `supabase/seed.sql` (lo genera `scripts/generar-seed.mjs` con semilla fija).
  RLS activo sin políticas: solo el servidor lee y escribe, con `SUPABASE_SECRET_KEY` de `.env.local`.
- **Rastrea GPS** (`gps-simulador/`): proveedor ficticio con API como la de uno real (`/v1/devices`,
  `/v1/positions/latest`). Las rutas recorren calles reales (OSRM; `rutas.json` se generó una vez con
  `generar-rutas.mjs`). La posición se calcula con el reloj, acelerada ×8, y la simulación arranca con la
  primera consulta del cliente.
- **Conector:** `src/lib/rastrea.ts` traduce la respuesta del proveedor a nuestro modelo. Si se cambia de
  proveedor, solo cambia este archivo.
- **Mapa:** MapLibre + OpenFreeMap (gratis y sin llave). Google Maps requiere llave de API con facturación activa.
- **Geocercas:** `cnt_geocercas` en GeoJSON. «Zona de reparto metropolitana» (Periférico con ~1 km de margen)
  y «Planta Zapopan».

## Guion en vivo

1. Tablero sin conexión: los indicadores ya salen de Supabase, el mapa dice que las unidades no transmiten.
2. Abrir la consola de Rastrea (:4100), copiar la llave y, en el tablero, **Conectar GPS** → pegarla.
3. Las unidades empiezan a moverse. **La CNT-U07 va a Tlajomulco y sale de la zona ~45 s después de
   conectar**; regresa unos 4 minutos después. Las demás nunca salen (verificado contra el polígono).
4. Construir en vivo la alerta. Prompt sugerido:

   > Cuando una unidad salga de una geocerca de tipo zona_reparto, registra un evento en una tabla nueva
   > `cnt_eventos_geocerca` (unidad, geocerca, tipo salida/entrada, hora) y muestra una alerta en el tablero.
   > Marca la unidad en rojo mientras esté fuera. Detecta el cambio comparando la posición anterior con la
   > nueva en `sincronizarGps` (`src/lib/datos.ts`).

5. Ventas, Contactos y Flota: cada módulo compara «a la medida» con «con Odoo». Abrir Odoo para verlo.

## Ventas: captura e históricos

- **Nueva venta** (`/ventas/nueva`): captura un pedido (cliente, unidad propuesta, garrafones, precio, estado) y lo
  inserta en `cnt_pedidos`; aparece al instante en Ventas, Contactos y el Tablero.
- **Excel de meses anteriores:** `datos/ventas-2026-07.xlsx` y `datos/ventas-2026-08.xlsx` (1–30 de agosto; desde el
  31 ya está en Supabase). No están cargados: sirven para importarlos en vivo. Los genera
  `python3 scripts/generar_ventas_historicas.py` con semilla fija.

## Reiniciar

```bash
pnpm seed && supabase db query --linked --project-ref ingkilekatnvruiemgmd -f supabase/seed.sql
```

Deja la integración desconectada y borra las posiciones. En la consola de Rastrea, «Reiniciar simulación»
vuelve a poner el reloj en cero (la U07 vuelve a salir ~45 s después de reconectar).
