-- Datos de flota equivalentes al módulo Flota de Odoo: año, odómetro y bitácora de servicios.
alter table public.cnt_unidades add column if not exists anio int;
alter table public.cnt_unidades add column if not exists odometro_km int;

create table if not exists public.cnt_servicios_flota (
  id bigint generated always as identity primary key,
  unidad_id text not null references public.cnt_unidades (id),
  fecha date not null,
  tipo text not null check (tipo in ('afinacion', 'llantas', 'frenos', 'verificacion', 'reparacion', 'seguro')),
  descripcion text not null,
  proveedor text not null,
  costo numeric(10, 2) not null check (costo >= 0),
  estado text not null check (estado in ('programado', 'en_curso', 'terminado'))
);
alter table public.cnt_servicios_flota enable row level security;
