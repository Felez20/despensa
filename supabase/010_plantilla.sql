-- =====================================================================
-- Despensa · Guion 010 · Plantilla de Miquel (D-44)
-- =====================================================================
-- · Tienda por producto y por categoría (la lista se agrupa por tiendas).
-- · Múltiplo de compra (leche, Actimel y huevos de 6 en 6).
-- · Nombre de la unidad (botellas, latas, botes, cabezas): solo para mostrar.
-- · Fruta y verdura: formas ('unidades', 'paquetes' o 'ambos') y peso de cada
--   paquete, guardado en su código de barras; el paquete cuenta peso ÷ gramos por ración.
-- · Productos «aparte» dentro de una categoría con objetivo (tomate, aguacate):
--   tienen su propio mínimo y no suman a la categoría.

alter table productos add column tienda text;
alter table productos add column multiplo_compra integer not null default 1 check (multiplo_compra > 0);
alter table productos add column nombre_unidad text;
alter table productos add column formas text check (formas in ('unidades', 'paquetes', 'ambos'));
alter table productos add column cuenta_aparte boolean not null default false;
alter table categorias add column tienda text;
alter table codigos_barras add column peso_gramos integer check (peso_gramos > 0);
alter table existencias add column peso_paquete integer check (peso_paquete > 0);

create or replace view raciones_categorias with (security_invoker = true) as
select c.id as categoria_id,
       coalesce(sum(case c.objetivo_medida
                      when 'paquetes' then e.cantidad::numeric
                      when 'envase'   then e.cantidad * coalesce(e.raciones_por_paquete, p.raciones_por_unidad, 1)
                      else case when e.formato = 'paquete' and e.peso_paquete is not null
                                then e.cantidad * e.peso_paquete::numeric / coalesce(c.gramos_racion, 150)
                                else e.cantidad * p.raciones_por_unidad
                                     * case when e.formato = 'paquete' then coalesce(p.unidades_por_paquete, 1) else 1 end
                                     / case when p.admite_cuartos then 4 else 1 end
                           end
                    end), 0)::numeric(10,2) as raciones
from categorias c
left join productos p on p.categoria_id = c.id and p.activo and not p.cuenta_aparte
left join existencias e on e.producto_id = p.id
where c.objetivo_medida is not null
group by c.id;

create function sumar_existencia(p_producto text, p_zona text, p_cantidad integer, p_caducidad date,
                                 p_raciones integer, p_formato text, p_peso integer) returns existencias
language plpgsql security definer set search_path = public as $$
declare
  v_lote  existencias;
  v_cong  date := case when p_zona = 'congelado' then hoy_casa() end;
  v_cad   date := case when p_zona = 'fresco' then p_caducidad end;
begin
  select * into v_lote from existencias
   where producto_id = p_producto and zona = p_zona and formato = p_formato
     and caducidad is not distinct from v_cad
     and fecha_congelacion is not distinct from v_cong
     and raciones_por_paquete is not distinct from p_raciones
     and peso_paquete is not distinct from p_peso
   for update;
  if found then
    update existencias set cantidad = cantidad + p_cantidad where id = v_lote.id returning * into v_lote;
  else
    insert into existencias(producto_id, zona, cantidad, caducidad, fecha_congelacion, raciones_por_paquete, formato, peso_paquete)
    values (p_producto, p_zona, p_cantidad, v_cad, v_cong, p_raciones, p_formato, p_peso) returning * into v_lote;
  end if;
  return v_lote;
end $$;
revoke execute on function sumar_existencia(text, text, integer, date, integer, text, integer) from public, anon, authenticated;

create function registrar_movimiento(
  p_producto    text,
  p_tipo        text,
  p_cantidad    integer,
  p_zona        text    default null,
  p_lote        bigint  default null,
  p_caducidad   date    default null,
  p_raciones    integer default null,
  p_origen      text    default 'qr',
  p_codigo      text    default null,
  p_dispositivo text    default null,
  p_formato     text    default null,
  p_peso        integer default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_prod     productos;
  v_lote     existencias;
  v_cant     integer;
  v_mov      bigint;
  v_en_lista boolean;
  v_quedan   integer;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  if p_tipo not in ('consumo', 'compra', 'ajuste') then
    raise exception 'Tipo de movimiento no válido: %', p_tipo;
  end if;
  if p_formato is not null and p_formato not in ('unidad', 'paquete') then
    raise exception 'Formato no válido: %', p_formato;
  end if;
  if p_cantidad is null or p_cantidad = 0 or (p_tipo <> 'ajuste' and p_cantidad < 0) then
    raise exception 'Cantidad no válida.';
  end if;

  select * into v_prod from productos where id = p_producto for update;
  if not found or not v_prod.activo then raise exception 'Producto desconocido o desactivado: %', p_producto; end if;

  if p_tipo = 'compra' or (p_tipo = 'ajuste' and p_cantidad > 0) then
    if p_lote is not null then
      select * into v_lote from existencias where id = p_lote and producto_id = p_producto for update;
      if not found then raise exception 'Ese lote no es de este producto.'; end if;
      update existencias set cantidad = cantidad + p_cantidad where id = p_lote returning * into v_lote;
    else
      v_lote := sumar_existencia(p_producto, coalesce(p_zona, 'fresco'), p_cantidad, p_caducidad, p_raciones, coalesce(p_formato, 'unidad'), p_peso);
    end if;
    v_cant := p_cantidad;
  else
    v_lote := elegir_existencia(p_producto, p_zona, p_lote, p_formato);
    v_cant := -least(abs(p_cantidad), coalesce(v_lote.cantidad, 0));       -- RN-14
    if v_cant <> 0 then
      update existencias set cantidad = cantidad + v_cant where id = v_lote.id;
    end if;
  end if;

  if v_cant <> 0 then
    insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, codigo_leido, usuario_id, dispositivo, formato)
    values (p_producto, v_lote.id, p_tipo, v_cant, v_lote.zona, p_origen, p_codigo, auth.uid(), p_dispositivo, v_lote.formato)
    returning id into v_mov;
    delete from existencias where id = v_lote.id and cantidad = 0;
    if p_tipo in ('consumo', 'compra') then
      update productos set veces_usado = veces_usado + 1 where id = p_producto;
    end if;
  end if;

  v_en_lista := actualizar_lista(p_producto);
  select total into v_quedan from stock_productos where producto_id = p_producto;

  return jsonb_build_object('quedan', v_quedan, 'en_lista', v_en_lista,
                            'movimiento_id', v_mov, 'cantidad', v_cant);
end $$;
revoke execute on function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text, text, integer) from public, anon;
grant execute on function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text, text, integer) to authenticated;

create or replace function congelar(p_producto text, p_cantidad integer, p_lote bigint default null,
                                    p_dispositivo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_lote  existencias;
  v_nuevo existencias;
  v_cant  integer;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'Cantidad no válida.'; end if;
  perform 1 from productos where id = p_producto and activo for update;
  if not found then raise exception 'Producto desconocido o desactivado: %', p_producto; end if;

  v_lote := elegir_existencia(p_producto, 'fresco', p_lote);
  if v_lote.id is null or v_lote.zona <> 'fresco' then raise exception 'No hay nada fresco que congelar.'; end if;
  v_cant := least(p_cantidad, v_lote.cantidad);

  update existencias set cantidad = cantidad - v_cant where id = v_lote.id;
  v_nuevo := sumar_existencia(p_producto, 'congelado', v_cant, null, v_lote.raciones_por_paquete, v_lote.formato, v_lote.peso_paquete);

  insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, usuario_id, dispositivo, formato) values
    (p_producto, v_lote.id,  'congelar', -v_cant, 'fresco',    'ficha', auth.uid(), p_dispositivo, v_lote.formato),
    (p_producto, v_nuevo.id, 'congelar',  v_cant, 'congelado', 'ficha', auth.uid(), p_dispositivo, v_lote.formato);
  delete from existencias where id = v_lote.id and cantidad = 0;

  return jsonb_build_object('congelado', v_cant);
end $$;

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

  if v_prod.activo and v_prod.minimo is not null and (v_cat.objetivo_medida is null or v_prod.cuenta_aparte) then
    select medida into v_medida from stock_productos where producto_id = p_producto;
    if v_medida <= v_prod.minimo then
      v_falta := greatest(coalesce(v_prod.ideal, v_prod.minimo + 1) - v_medida, 1);
      v_falta := ceil(v_falta::numeric / v_prod.multiplo_compra)::integer * v_prod.multiplo_compra;   -- de 6 en 6…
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

create or replace trigger productos_tras_editar
  after update of minimo, ideal, activo, categoria_id, raciones_por_unidad, admite_cuartos, cuenta_aparte, multiplo_compra on productos
  for each row execute function productos_tras_editar();
