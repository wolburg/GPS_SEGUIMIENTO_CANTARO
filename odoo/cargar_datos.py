"""Carga en Odoo local los mismos datos de Cántaro que usa la app a la medida (Supabase «demos», tablas cnt_*).

    python3 cargar_datos.py

Lee Supabase con la llave de ../demo-flota/.env.local y escribe en Odoo por XML-RPC (base «cantaro»).
Corre una sola vez sobre una base recién creada; si ya hay datos, se detiene.
"""

import json
import pathlib
import urllib.request
import xmlrpc.client
from datetime import date, timedelta

ODOO = "http://localhost:8069"
BASE, USUARIO, CLAVE = "cantaro", "admin", "admin"  # base local de prueba
DIAS_DE_PEDIDOS = 14

env = dict(
    linea.split("=", 1)
    for linea in pathlib.Path(__file__).parent.joinpath("../demo-flota/.env.local").read_text().splitlines()
    if "=" in linea and not linea.startswith("#")
)


def supabase(tabla, consulta=""):
    """Lee una tabla completa paginando de mil en mil (PostgREST corta en 1,000 filas)."""
    filas, inicio = [], 0
    while True:
        req = urllib.request.Request(
            f"{env['SUPABASE_URL']}/rest/v1/{tabla}?{consulta}",
            headers={"apikey": env["SUPABASE_SECRET_KEY"], "Authorization": f"Bearer {env['SUPABASE_SECRET_KEY']}", "Range": f"{inicio}-{inicio + 999}"},
        )
        lote = json.load(urllib.request.urlopen(req))
        filas += lote
        if len(lote) < 1000:
            return filas
        inicio += 1000


uid = xmlrpc.client.ServerProxy(f"{ODOO}/xmlrpc/2/common").authenticate(BASE, USUARIO, CLAVE, {})
modelos = xmlrpc.client.ServerProxy(f"{ODOO}/xmlrpc/2/object", allow_none=True)


def odoo(modelo, metodo, *args, **kw):
    return modelos.execute_kw(BASE, uid, CLAVE, modelo, metodo, list(args), kw)


if odoo("product.product", "search_count", [("default_code", "=", "GAR-20")]):
    raise SystemExit("Odoo ya tiene los datos de Cántaro. Para recargar: docker compose down -v y vuelve a crear la base.")

# Empresa en pesos mexicanos.
mxn = odoo("res.currency", "search", [("name", "=", "MXN"), ("active", "in", [True, False])])[0]
odoo("res.currency", "write", [mxn], {"active": True})
mexico = odoo("res.country", "search", [("code", "=", "MX")])[0]
jalisco = odoo("res.country.state", "search", [("country_id", "=", mexico), ("code", "=", "JAL")])
odoo("res.company", "write", [1], {"name": "Cántaro", "currency_id": mxn, "street": "Av. Vallarta", "city": "Zapopan", "country_id": mexico, "state_id": jalisco[0] if jalisco else False})
odoo("res.users", "write", [uid], {"lang": "es_MX", "tz": "America/Mexico_City"})

# Producto.
producto = odoo("product.product", "create", {"name": "Garrafón de agua purificada 20 L", "default_code": "GAR-20", "type": "consu", "list_price": 45.0})
odoo("product.template", "write", [odoo("product.product", "read", [producto], fields=["product_tmpl_id"])[0]["product_tmpl_id"][0]], {"taxes_id": [(5, 0, 0)]})

# Contactos.
clientes = supabase("cnt_clientes", "select=*&order=id")
ids = odoo("res.partner", "create", [
    {"name": c["nombre"], "ref": c["id"], "is_company": c["tipo"] != "hogar", "street2": c["colonia"], "city": c["municipio"],
     "country_id": mexico, "state_id": jalisco[0] if jalisco else False, "customer_rank": 1, "comment": f"Tipo: {c['tipo']}"}
    for c in clientes
])
socio = dict(zip((c["id"] for c in clientes), ids))
print(f"Contactos: {len(ids)}")

# Flota: marcas, modelos, conductores, vehículos y servicios.
unidades = supabase("cnt_unidades", "select=*,operador:cnt_operadores(nombre,telefono)&order=id")
marcas, modelos_flota = {}, {}
for u in unidades:
    marca, nombre = u["modelo"].split(" ", 1)
    if marca not in marcas:
        marcas[marca] = odoo("fleet.vehicle.model.brand", "create", {"name": marca})
    if u["modelo"] not in modelos_flota:
        modelos_flota[u["modelo"]] = odoo("fleet.vehicle.model", "create", {"name": nombre, "brand_id": marcas[marca], "vehicle_type": "car"})
etiqueta_gps = odoo("fleet.vehicle.tag", "create", {"name": "GPS Rastrea"})
vehiculo = {}
for u in unidades:
    conductor = odoo("res.partner", "create", {"name": u["operador"]["nombre"], "phone": u["operador"]["telefono"], "function": "Operador de reparto"})
    vehiculo[u["id"]] = odoo("fleet.vehicle", "create", {
        "model_id": modelos_flota[u["modelo"]], "license_plate": u["placas"], "driver_id": conductor,
        "model_year": str(u["anio"]), "odometer": u["odometro_km"], "tag_ids": [(6, 0, [etiqueta_gps] if u["gps_proveedor"] else [])],
        "description": f"<p>Número económico {u['id']} · capacidad {u['capacidad_garrafones']} garrafones</p>",
    })
tipos_servicio, proveedores = {}, {}
estado_servicio = {"programado": "new", "en_curso": "running", "terminado": "done"}
for s in supabase("cnt_servicios_flota", "select=*&order=fecha"):
    tipos_servicio.setdefault(s["tipo"], odoo("fleet.service.type", "create", {"name": s["tipo"].capitalize(), "category": "service"}))
    proveedores.setdefault(s["proveedor"], odoo("res.partner", "create", {"name": s["proveedor"], "is_company": True, "supplier_rank": 1}))
    odoo("fleet.vehicle.log.services", "create", {
        "vehicle_id": vehiculo[s["unidad_id"]], "service_type_id": tipos_servicio[s["tipo"]], "date": s["fecha"],
        "amount": float(s["costo"]), "vendor_id": proveedores[s["proveedor"]], "description": s["descripcion"], "state": estado_servicio[s["estado"]],
    })
print(f"Vehículos: {len(vehiculo)}")

# Ventas de los últimos días: entregados y en ruta se confirman; pendientes quedan como cotización.
desde = (date.today() - timedelta(days=DIAS_DE_PEDIDOS)).isoformat()
pedidos = supabase("cnt_pedidos", f"select=*&fecha=gte.{desde}&order=fecha,id")
ordenes = odoo("sale.order", "create", [
    {"partner_id": socio[p["cliente_id"]], "date_order": f"{p['fecha']} 15:00:00", "client_order_ref": f"{p['unidad_id']} · PV-{p['id']:05d}",
     "order_line": [(0, 0, {"product_id": producto, "product_uom_qty": p["garrafones"], "price_unit": 45.0})]}
    for p in pedidos
])
confirmar = [o for o, p in zip(ordenes, pedidos) if p["estado"] in ("entregado", "en_ruta")]
cancelar = [o for o, p in zip(ordenes, pedidos) if p["estado"] == "cancelado"]
odoo("sale.order", "action_confirm", confirmar)
if cancelar:
    odoo("sale.order", "action_cancel", cancelar)
# action_confirm reescribe la fecha; se restaura la del pedido original.
for o, p in zip(ordenes, pedidos):
    odoo("sale.order", "write", [o], {"date_order": f"{p['fecha']} 15:00:00"})
print(f"Pedidos de venta: {len(ordenes)} ({len(confirmar)} confirmados, {len(cancelar)} cancelados)")
