"""Genera dos Excel de ventas de meses anteriores (julio y agosto de 2026) para importarlos a Cántaro.

Uso: python3 scripts/generar_ventas_historicas.py  →  datos/ventas-2026-07.xlsx y datos/ventas-2026-08.xlsx
Toma clientes y la unidad de cada cliente de datos/cantaro-datos.xlsx. Agosto llega al día 30: los pedidos del
31 de agosto en adelante ya están en Supabase. Misma lógica que generar-seed.mjs (precio, probabilidades,
domingos sin reparto) con semilla fija, así que siempre salen los mismos datos.
"""
import collections
import datetime as dt
import pathlib
import random

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PRECIO = 45  # MXN por garrafón a domicilio
MESES = [("2026-07", dt.date(2026, 7, 1), dt.date(2026, 7, 31)), ("2026-08", dt.date(2026, 8, 1), dt.date(2026, 8, 30))]
COLUMNAS = ["fecha", "cliente_id", "cliente", "colonia", "unidad_id", "garrafones", "precio_unitario", "monto", "estado", "entregado_en"]
NOMBRE_MES = {7: "julio", 8: "agosto"}


def catalogo():
    libro = load_workbook(RAIZ / "datos" / "cantaro-datos.xlsx", read_only=True, data_only=True)
    filas = lambda hoja: [dict(zip(r[0], f)) for r in [list(libro[hoja].iter_rows(values_only=True))] for f in r[1:]]
    unidad = collections.defaultdict(collections.Counter)
    for p in filas("Pedidos"):
        unidad[p["cliente_id"]][p["unidad_id"]] += 1
    return [dict(c, unidad_id=unidad[c["id"]].most_common(1)[0][0]) for c in filas("Clientes")]


def pedidos(clientes, desde, hasta, azar):
    salida, dia = [], desde
    while dia <= hasta:
        if dia.weekday() != 6:  # domingo no se reparte
            factor = 0.6 if dia.weekday() == 5 else 1
            for c in clientes:
                prob = (0.18 if c["tipo"] == "hogar" else 0.35 if c["tipo"] == "oficina" else 0.45) * factor
                if azar.random() > prob:
                    continue
                garrafones = azar.randint(1, 3) if c["tipo"] == "hogar" else azar.randint(3, 12)
                estado = "cancelado" if azar.random() < 0.03 else "entregado"
                hora = f"{dia}T{azar.randint(8, 17):02d}:{azar.randint(0, 59):02d}:00-06:00"
                salida.append([dia.isoformat(), c["id"], c["nombre"], c["colonia"], c["unidad_id"], garrafones, PRECIO,
                               garrafones * PRECIO, estado, hora if estado == "entregado" else None])
        dia += dt.timedelta(days=1)
    return salida


def guardar(nombre, desde, filas):
    libro = Workbook()
    ws = libro.active
    ws.title = f"Ventas {NOMBRE_MES[desde.month]} {desde.year}"
    ws.append(COLUMNAS)
    for f in filas:
        ws.append(f)
    for celda in ws[1]:
        celda.font = Font(bold=True, color="FFFFFF")
        celda.fill = PatternFill("solid", fgColor="FF4F00")
    for i, c in enumerate(COLUMNAS, 1):
        ancho = max([len(c)] + [len(str(f[i - 1] or "")) for f in filas[:200]])
        ws.column_dimensions[get_column_letter(i)].width = min(ancho + 2, 45)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    destino = RAIZ / "datos" / f"ventas-{nombre}.xlsx"
    libro.save(destino)
    vendidas = [f for f in filas if f[8] == "entregado"]
    print(f"{destino.name}: {len(filas)} pedidos, {sum(f[5] for f in vendidas)} garrafones, ${sum(f[7] for f in vendidas):,} entregados")


def main():
    clientes = catalogo()
    azar = random.Random(20260731)
    for nombre, desde, hasta in MESES:
        guardar(nombre, desde, pedidos(clientes, desde, hasta, azar))


if __name__ == "__main__":
    main()
