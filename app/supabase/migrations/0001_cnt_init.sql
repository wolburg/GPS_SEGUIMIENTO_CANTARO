-- Cántaro · agua purificada a domicilio (empresa ficticia para el taller CompañIA, sesión 3).
-- Proyecto Supabase compartido «demos»: todas las tablas llevan prefijo cnt_.
-- RLS activo y sin políticas: solo el servidor de la app (llave de servicio) lee y escribe.

create table public.cnt_plantas (
  id text primary key,
  nombre text not null,
  direccion text not null,
  lat double precision not null,
  lng double precision not null
);

create table public.cnt_operadores (
  id text primary key,
  nombre text not null,
  telefono text not null,
  licencia_vence date not null
);

create table public.cnt_unidades (
  id text primary key,                         -- número económico, p. ej. CNT-U01
  placas text not null unique,
  modelo text not null,
  capacidad_garrafones int not null check (capacidad_garrafones > 0),
  estado text not null default 'activa' check (estado in ('activa', 'taller')),
  operador_id text references public.cnt_operadores (id),
  planta_id text not null references public.cnt_plantas (id),
  gps_proveedor text,                          -- 'rastrea' o null si no tiene equipo
  gps_dispositivo_id text unique,              -- id del equipo en el proveedor
  ultima_lat double precision,
  ultima_lng double precision,
  ultima_velocidad_kmh numeric(5, 1),
  ultimo_rumbo int,
  ultima_senal timestamptz
);

create table public.cnt_clientes (
  id text primary key,
  nombre text not null,
  tipo text not null check (tipo in ('hogar', 'oficina', 'tienda', 'restaurante', 'escuela')),
  colonia text not null,
  municipio text not null,
  lat double precision not null,
  lng double precision not null
);

create table public.cnt_pedidos (
  id bigint generated always as identity primary key,
  cliente_id text not null references public.cnt_clientes (id),
  unidad_id text references public.cnt_unidades (id),
  fecha date not null,
  garrafones int not null check (garrafones > 0),
  monto numeric(10, 2) not null check (monto >= 0),
  estado text not null check (estado in ('pendiente', 'en_ruta', 'entregado', 'cancelado')),
  entregado_en timestamptz,
  check ((estado = 'entregado') = (entregado_en is not null))
);
create index cnt_pedidos_fecha_idx on public.cnt_pedidos (fecha);

-- Geocercas en GeoJSON (Polygon, coordenadas [lng, lat]).
create table public.cnt_geocercas (
  id text primary key,
  nombre text not null,
  tipo text not null check (tipo in ('zona_reparto', 'planta', 'restringida')),
  color text not null default '#0f766e',
  geometria jsonb not null check (geometria ->> 'type' = 'Polygon'),
  activa boolean not null default true,
  creada_en timestamptz not null default now()
);

-- Servicios externos conectados (por ahora, el GPS).
create table public.cnt_integraciones (
  id text primary key,
  nombre text not null,
  estado text not null default 'desconectada' check (estado in ('desconectada', 'conectada', 'error')),
  api_url text,
  api_key text,                                -- demo: en producción iría en Supabase Vault
  conectada_en timestamptz,
  ultima_sincronizacion timestamptz,
  ultimo_error text
);

-- Bitácora de posiciones que llegan del proveedor de GPS.
create table public.cnt_posiciones (
  id bigint generated always as identity primary key,
  unidad_id text not null references public.cnt_unidades (id),
  dispositivo_id text not null,
  lat double precision not null,
  lng double precision not null,
  velocidad_kmh numeric(5, 1) not null,
  rumbo int,
  encendido boolean not null,
  registrada_en timestamptz not null,          -- hora del equipo GPS
  recibida_en timestamptz not null default now(),
  unique (dispositivo_id, registrada_en)
);
create index cnt_posiciones_unidad_idx on public.cnt_posiciones (unidad_id, registrada_en desc);

alter table public.cnt_plantas enable row level security;
alter table public.cnt_operadores enable row level security;
alter table public.cnt_unidades enable row level security;
alter table public.cnt_clientes enable row level security;
alter table public.cnt_pedidos enable row level security;
alter table public.cnt_geocercas enable row level security;
alter table public.cnt_integraciones enable row level security;
alter table public.cnt_posiciones enable row level security;
