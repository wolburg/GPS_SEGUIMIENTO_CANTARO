"""Exporta las tablas de Cántaro (Supabase) a un Excel con una hoja por tabla.

Uso: python3 scripts/exportar_excel.py  →  datos/cantaro-datos.xlsx
Lee SUPABASE_URL y SUPABASE_SECRET_KEY de .env.local. No exporta cnt_integraciones (guarda la llave del GPS).
"""
import json
import pathlib
import urllib.request

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ENV = dict(
    linea.split("=", 1)
    for linea in (RAIZ / ".env.local").read_text().splitlines()
    if "=" in linea and not linea.startswith("#")
)
URL, LLAVE = ENV["SUPABASE_URL"].strip(), ENV["SUPABASE_SECRET_KEY"].strip()

# (hoja, tabla, orden, columnas excluidas)
HOJAS = [
    ("Plantas", "cnt_plantas", "id", set()),
    ("Operadores", "cnt_operadores", "id", set()),
    ("Unidades", "cnt_unidades", "id", set()),
    ("Clientes", "cnt_clientes", "id", set()),
    ("Pedidos", "cnt_pedidos", "id", set()),
    ("Servicios flota", "cnt_servicios_flota", "id", set()),
    ("Geocercas", "cnt_geocercas", "id", {"geojson", "geometria", "poligono"}),
]


def leer(tabla, orden):
    filas, desde = [], 0
    while True:
        req = urllib.request.Request(
            f"{URL}/rest/v1/{tabla}?select=*&order={orden}",
            headers={"apikey": LLAVE, "Authorization": f"Bearer {LLAVE}", "Range": f"{desde}-{desde + 999}"},
        )
        with urllib.request.urlopen(req) as r:
            lote = json.load(r)
        filas += lote
        if len(lote) < 1000:
            return filas
        desde += 1000


def main():
    libro = Workbook()
    libro.remove(libro.active)
    for hoja, tabla, orden, excluir in HOJAS:
        filas = leer(tabla, orden)
        columnas = [c for c in (filas[0].keys() if filas else []) if c not in excluir]
        ws = libro.create_sheet(hoja)
        ws.append(columnas)
        for f in filas:
            ws.append([json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v for v in (f[c] for c in columnas)])
        for celda in ws[1]:
            celda.font = Font(bold=True, color="FFFFFF")
            celda.fill = PatternFill("solid", fgColor="FF4F00")
        for i, c in enumerate(columnas, 1):
            ancho = max([len(str(c))] + [len(str(f.get(c) or "")) for f in filas[:200]])
            ws.column_dimensions[get_column_letter(i)].width = min(ancho + 2, 45)
        ws.freeze_panes = "A2"
        if columnas:
            ws.auto_filter.ref = ws.dimensions
        print(f"{hoja}: {len(filas)} filas")
    destino = RAIZ / "datos" / "cantaro-datos.xlsx"
    destino.parent.mkdir(exist_ok=True)
    libro.save(destino)
    print(destino)


if __name__ == "__main__":
    main()
