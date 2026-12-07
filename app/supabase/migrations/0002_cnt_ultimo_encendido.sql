-- Guarda si el motor estaba encendido en la última señal (para distinguir «detenida» de «apagada»).
alter table public.cnt_unidades add column if not exists ultimo_encendido boolean;
