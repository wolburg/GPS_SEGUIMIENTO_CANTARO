-- Resumen por cliente (pedidos y ventas de los últimos 60 días) para el módulo Contactos.
create or replace view public.cnt_clientes_resumen with (security_invoker = true) as
select c.id, c.nombre, c.tipo, c.colonia, c.municipio,
       count(p.id) filter (where p.estado <> 'cancelado') as pedidos,
       coalesce(sum(p.garrafones) filter (where p.estado <> 'cancelado'), 0) as garrafones,
       coalesce(sum(p.monto) filter (where p.estado <> 'cancelado'), 0) as ventas,
       max(p.fecha) as ultimo_pedido
from public.cnt_clientes c
left join public.cnt_pedidos p on p.cliente_id = c.id
group by c.id;
