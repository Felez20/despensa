-- =====================================================================
-- Despensa · Guion 009 · Carne, queso y embutido como categorías (D-43)
-- =====================================================================
-- Tipos de objetivo de una categoría:
--   'raciones' : fruta y verdura (raciones por unidad y paquete estándar).
--   'envase'   : carne y queso. Cada paquete o unidad vale las raciones (o
--                cuñas) que lleva su lote, que vienen del código de barras.
--   'paquetes' : embutido. Se cuentan paquetes.
-- objetivo_unidad es solo el nombre que se muestra: raciones, cuñas, paquetes.
-- (Se renombra la columna antigua para no tener que borrar su restricción.)

alter table categorias rename column objetivo_medida to objetivo_medida_v1;
alter table categorias add column objetivo_medida text
  check (objetivo_medida in ('raciones', 'envase', 'paquetes'));
alter table categorias add column objetivo_unidad text;
update categorias set objetivo_medida = objetivo_medida_v1, objetivo_unidad = 'raciones'
 where objetivo_medida_v1 is not null;

create or replace view raciones_categorias with (security_invoker = true) as
select c.id as categoria_id,
       coalesce(sum(case c.objetivo_medida
                      when 'paquetes' then e.cantidad::numeric
                      when 'envase'   then e.cantidad * coalesce(e.raciones_por_paquete, p.raciones_por_unidad, 1)
                      else e.cantidad * p.raciones_por_unidad
                           * case when e.formato = 'paquete' then coalesce(p.unidades_por_paquete, 1) else 1 end
                           / case when p.admite_cuartos then 4 else 1 end
                    end), 0)::numeric(10,2) as raciones
from categorias c
left join productos p on p.categoria_id = c.id and p.activo
left join existencias e on e.producto_id = p.id
where c.objetivo_medida is not null
group by c.id;

create or replace function actualizar_lista(p_producto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_prod   productos;
  v_cat    categorias;
  v_medida integer;
  v_falta  integer;
  v_rac    numeric;
  v_linea  lista_compra;
  v_en_lista boolean := false;
begin
  select * into v_prod from productos where id = p_producto;
  if not found then return false; end if;

  select * into v_cat from categorias where id = v_prod.categoria_id;

  -- 1. Línea del producto (no aplica a las categorías con objetivo, D-43).
  select * into v_linea from lista_compra
   where producto_id = p_producto and estado = 'pendiente';

  if v_prod.activo and v_prod.minimo is not null and v_cat.objetivo_medida is null then
    select medida into v_medida from stock_productos where producto_id = p_producto;
    if v_medida <= v_prod.minimo then
      v_falta := greatest(coalesce(v_prod.ideal, v_prod.minimo + 1) - v_medida, 1);
      if v_linea.id is not null then
        if v_linea.origen = 'automatico' then
          update lista_compra set cantidad = v_falta where id = v_linea.id;
        end if;
        v_en_lista := true;
      elsif not exists (                       -- quitada hoy: vuelve mañana
        select 1 from lista_compra
         where producto_id = p_producto and origen = 'automatico' and estado = 'quitado'
           and (cerrado_en at time zone 'Europe/Madrid')::date = hoy_casa()) then
        insert into lista_compra(producto_id, cantidad, origen) values (p_producto, v_falta, 'automatico');
        v_en_lista := true;
      end if;
    elsif v_linea.origen = 'automatico' then   -- vuelve a haber: sale sola (RN-41)
      delete from lista_compra where id = v_linea.id;
    end if;
  elsif v_linea.origen = 'automatico' then     -- desactivado o sin mínimo
    delete from lista_compra where id = v_linea.id;
  end if;

  -- 2. Línea de la categoría (fruta, verdura, carne, queso, embutido; RN-42, D-43).
  if v_cat.objetivo_medida is not null and v_cat.objetivo_minimo is not null then
    select raciones into v_rac from raciones_categorias where categoria_id = v_cat.id;
    select * into v_linea from lista_compra
     where categoria_id = v_cat.id and producto_id is null and estado = 'pendiente';
    if v_rac <= v_cat.objetivo_minimo then
      v_falta := greatest(ceil(coalesce(v_cat.objetivo_optimo, v_cat.objetivo_minimo + 1) - v_rac)::integer, 1);
      if v_linea.id is not null then
        update lista_compra set cantidad = v_falta where id = v_linea.id and origen = 'automatico';
      elsif not exists (
        select 1 from lista_compra
         where categoria_id = v_cat.id and producto_id is null and origen = 'automatico' and estado = 'quitado'
           and (cerrado_en at time zone 'Europe/Madrid')::date = hoy_casa())
        and not exists (                       -- ya hay una propuesta pendiente (RN-43)
        select 1 from lista_compra l join productos p on p.id = l.producto_id
         where p.categoria_id = v_cat.id and l.estado = 'pendiente' and l.origen = 'propuesta') then
        insert into lista_compra(categoria_id, cantidad, origen) values (v_cat.id, v_falta, 'automatico');
      end if;
    elsif v_linea.origen = 'automatico' then
      delete from lista_compra where id = v_linea.id;
    end if;
  end if;

  return v_en_lista;
end $$;

insert into categorias(nombre, orden, objetivo_medida, objetivo_unidad, objetivo_minimo, objetivo_optimo) values
  ('Carne',    3, 'envase',   'raciones', 2, 6),
  ('Queso',    4, 'envase',   'cuñas',    1, 3),
  ('Embutido', 5, 'paquetes', 'paquetes', 0, 2)
on conflict (nombre) do update set objetivo_medida = excluded.objetivo_medida, objetivo_unidad = excluded.objetivo_unidad,
  objetivo_minimo = excluded.objetivo_minimo, objetivo_optimo = excluded.objetivo_optimo;
