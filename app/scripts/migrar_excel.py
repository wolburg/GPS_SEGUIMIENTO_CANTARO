"""Sube el Excel de Cántaro a otro proyecto de Supabase, con tablas `cnt_` para no mezclarlas con otros demos.

Uso: python scripts/migrar_excel.py [ruta.xlsx]   (requiere psycopg y openpyxl)
Lee SUPABASE_URL y SUPABASE_DB_PASSWORD de .env.local. Todo corre en una transacción: si algo falla, no queda nada.
Las geocercas toman su polígono de supabase/seed.sql, porque el Excel no lo trae.
"""
import os
import pathlib
import re
import sys

import psycopg
from openpyxl import load_workbook

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ENV = dict(
    l.split("=", 1) for l in (RAIZ / ".env.local").read_text().splitlines() if "=" in l and not l.startswith("#")
)
EXCEL = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "datos" / "cantaro-datos.xlsx"

# Orden de carga: primero las tablas a las que otras apuntan. True = id generado por la base (identity).
HOJAS = [
    ("Plantas", "cnt_plantas", False),
    ("Operadores", "cnt_operadores", False),
    ("Unidades", "cnt_unidades", False),
    ("Clientes", "cnt_clientes", False),
    ("Pedidos", "cnt_pedidos", True),
    ("Servicios flota", "cnt_servicios_flota", True),
]


def bloque_seed(tabla):
    seed = (RAIZ / "supabase" / "seed.sql").read_text()
    return re.search(rf"insert into public\.{tabla} .*?;\n", seed, re.S).group(0)


def main():
    libro = load_workbook(EXCEL, read_only=True, data_only=True)
    ref = ENV["SUPABASE_URL"].strip().removeprefix("https://").split(".")[0]
    # Conexión directa (db.<ref>.supabase.co) solo existe por IPv6. Sin IPv6, usa el Session pooler (IPv4):
    # SUPABASE_DB_HOST=aws-0-<región>.pooler.supabase.com en el entorno o en .env.local.
    pooler = (os.environ.get("SUPABASE_DB_HOST") or ENV.get("SUPABASE_DB_HOST", "")).strip()
    host, user = (pooler, f"postgres.{ref}") if pooler else (f"db.{ref}.supabase.co", "postgres")
    conn = dict(host=host, port=5432, dbname="postgres", user=user, password=ENV["SUPABASE_DB_PASSWORD"].strip(), sslmode="require")
    with psycopg.connect(**conn) as con, con.cursor() as cur:
        for f in sorted((RAIZ / "supabase" / "migrations").glob("*.sql")):
            cur.execute(f.read_text())
            print(f"estructura: {f.name}")

        for hoja, tabla, identidad in HOJAS:
            filas = list(libro[hoja].iter_rows(values_only=True))
            columnas, datos = filas[0], [f for f in filas[1:] if any(v is not None for v in f)]
            lista = ", ".join(columnas)
            marcas = ", ".join(["%s"] * len(columnas))
            override = " overriding system value" if identidad else ""
            cur.executemany(f"insert into public.{tabla} ({lista}){override} values ({marcas})", datos)
            if identidad:
                cur.execute(
                    f"select setval(pg_get_serial_sequence('public.{tabla}', 'id'), coalesce(max(id), 1)) from public.{tabla}"
                )
            print(f"{hoja}: {len(datos)} filas")

        cur.execute(bloque_seed("cnt_geocercas"))
        cur.execute(bloque_seed("cnt_integraciones"))
        print("Geocercas e integración GPS (desconectada): listas")


if __name__ == "__main__":
    main()
