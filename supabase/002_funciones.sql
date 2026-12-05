-- =====================================================================
-- Despensa · Guion 002 · Funciones de inventario y lista de la compra
-- Tarea T-02. Se pega entero en Supabase > SQL Editor > Run,
-- después del guion 001.
-- Las reglas viven aquí para que ningún dispositivo pueda saltárselas
-- (iPhone, Mudita o Raspberry llaman a las mismas funciones).
-- =====================================================================

-- La lista solo se cambia con funciones.
revoke insert, update, delete on lista_compra from authenticated;

-- ---------- Stock por producto ----------
-- «medida» es lo que se compara con el mínimo: paquetes o unidades, salvo en
-- la carne, donde cuenta las raciones de sus paquetes (RN-38).
create view stock_productos with (security_invoker = true) as
select p.id as producto_id,
       coalesce(sum(e.cantidad) filter (where e.zona = 'fresco'), 0)    as fresco,
       coalesce(sum(e.cantidad) filter (where e.zona = 'congelado'), 0) as congelado,
       coalesce(sum(e.cantidad), 0)                                      as total,
       coalesce(sum(e.cantidad * coalesce(e.raciones_por_paquete, 1)), 0) as medida
from productos p
left join existencias e on e.producto_id = p.id
group by p.id;

-- Raciones de fruta y verdura por categoría (RN-42). Los cuartos cuentan ¼.
create view raciones_categorias with (security_invoker = true) as
select c.id as categoria_id,
       coalesce(sum(e.cantidad * p.raciones_por_unidad
                    / case when p.admite_cuartos then 4 else 1 end), 0)::numeric(10,2) as raciones
from categorias c
left join productos p on p.categoria_id = c.id and p.activo
left join existencias e on e.producto_id = p.id
where c.objetivo_medida = 'raciones'
group by c.id;

grant select on stock_productos, raciones_categorias to authenticated;

-- «Hoy» en la hora de casa, para la regla del día siguiente (RN-47).
create function hoy_casa() returns date language sql stable as $$
  select (now() at time zone 'Europe/Madrid')::date
$$;

-- ---------- Actualizar la lista tras un movimiento (RN-39 a RN-42, RN-47) ----------
create function actualizar_lista(p_producto text) returns boolean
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

  -- 1. Línea del producto (no aplica a fruta y verdura, que no tienen mínimo).
  select * into v_linea from lista_compra
   where producto_id = p_producto and estado = 'pendiente';

  if v_prod.activo and v_prod.minimo is not null then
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

  -- 2. Línea de la categoría (fruta y verdura, RN-42).
  select * into v_cat from categorias where id = v_prod.categoria_id;
  if v_cat.objetivo_medida = 'raciones' and v_cat.objetivo_minimo is not null then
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
           and (cerrado_en at time zone 'Europe/Madrid')::date = hoy_casa()) then
        insert into lista_compra(categoria_id, cantidad, origen) values (v_cat.id, v_falta, 'automatico');
      end if;
    elsif v_linea.origen = 'automatico' then
      delete from lista_compra where id = v_linea.id;
    end if;
  end if;

  return v_en_lista;
end $$;

-- ---------- Elegir el lote del que restar (RN-24, RN-25) ----------
-- Si hay que preguntar, avisa con el código ELEGIR_ZONA o ELEGIR_LOTE para
-- que la app muestre la pregunta y vuelva a llamar indicando zona o lote.
create function elegir_lote(p_producto text, p_zona text, p_lote bigint) returns existencias
language plpgsql security definer set search_path = public as $$
declare
  v_lote  existencias;
  v_n     integer;
  v_zonas integer;
begin
  if p_lote is not null then
    select * into v_lote from existencias where id = p_lote and producto_id = p_producto for update;
    if not found then raise exception 'Ese lote no es de este producto.'; end if;
    return v_lote;
  end if;

  if p_zona is null then
    select count(distinct zona) into v_zonas from existencias where producto_id = p_producto;
    if v_zonas > 1 then
      raise exception 'Elige Nevera o Congelado.' using errcode = 'P0001', hint = 'ELEGIR_ZONA';
    end if;
  end if;

  select count(*) into v_n from existencias
   where producto_id = p_producto and (p_zona is null or zona = p_zona);
  if v_n > 1 then
    raise exception 'Elige de qué lote.' using errcode = 'P0001', hint = 'ELEGIR_LOTE';
  end if;

  select * into v_lote from existencias
   where producto_id = p_producto and (p_zona is null or zona = p_zona) for update;
  return v_lote;   -- vacío si no hay nada que restar
end $$;

-- ---------- Sumar a un lote (o crear uno nuevo) ----------
create function sumar_lote(p_producto text, p_zona text, p_cantidad integer,
                           p_caducidad date, p_raciones integer) returns existencias
language plpgsql security definer set search_path = public as $$
declare
  v_lote  existencias;
  v_cong  date := case when p_zona = 'congelado' then hoy_casa() end;
  v_cad   date := case when p_zona = 'fresco' then p_caducidad end;
begin
  -- Se junta con un lote igual (misma zona, caducidad, raciones y fecha de congelación).
  select * into v_lote from existencias
   where producto_id = p_producto and zona = p_zona
     and caducidad is not distinct from v_cad
     and fecha_congelacion is not distinct from v_cong
     and raciones_por_paquete is not distinct from p_raciones
   for update;
  if found then
    update existencias set cantidad = cantidad + p_cantidad where id = v_lote.id returning * into v_lote;
  else
    insert into existencias(producto_id, zona, cantidad, caducidad, fecha_congelacion, raciones_por_paquete)
    values (p_producto, p_zona, p_cantidad, v_cad, v_cong, p_raciones) returning * into v_lote;
  end if;
  return v_lote;
end $$;

-- ---------- Registrar un movimiento (RN-10, RN-14, RN-21, RN-24, RN-25) ----------
-- p_cantidad: siempre positiva en consumo y compra; en ajuste, positiva suma y negativa resta.
-- Devuelve: { quedan, en_lista, movimiento_id, cantidad }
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
  p_dispositivo text    default null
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
  if p_cantidad is null or p_cantidad = 0 or (p_tipo <> 'ajuste' and p_cantidad < 0) then
    raise exception 'Cantidad no válida.';
  end if;

  select * into v_prod from productos where id = p_producto for update;   -- evita dos registros a la vez
  if not found or not v_prod.activo then raise exception 'Producto desconocido o desactivado: %', p_producto; end if;

  if p_tipo = 'compra' or (p_tipo = 'ajuste' and p_cantidad > 0) then
    if p_lote is not null then
      select * into v_lote from existencias where id = p_lote and producto_id = p_producto for update;
      if not found then raise exception 'Ese lote no es de este producto.'; end if;
      update existencias set cantidad = cantidad + p_cantidad where id = p_lote returning * into v_lote;
    else
      v_lote := sumar_lote(p_producto, coalesce(p_zona, 'fresco'), p_cantidad, p_caducidad, p_raciones);
    end if;
    v_cant := p_cantidad;
  else
    v_lote := elegir_lote(p_producto, p_zona, p_lote);
    v_cant := -least(abs(p_cantidad), coalesce(v_lote.cantidad, 0));       -- RN-14: nunca negativo
    if v_cant <> 0 then
      update existencias set cantidad = cantidad + v_cant where id = v_lote.id;
    end if;
  end if;

  if v_cant <> 0 then
    insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, codigo_leido, usuario_id, dispositivo)
    values (p_producto, v_lote.id, p_tipo, v_cant, v_lote.zona, p_origen, p_codigo, auth.uid(), p_dispositivo)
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

-- ---------- Congelar (RN-23) ----------
create function congelar(p_producto text, p_cantidad integer, p_lote bigint default null,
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

  v_lote := elegir_lote(p_producto, 'fresco', p_lote);
  if v_lote.id is null or v_lote.zona <> 'fresco' then raise exception 'No hay nada fresco que congelar.'; end if;
  v_cant := least(p_cantidad, v_lote.cantidad);

  update existencias set cantidad = cantidad - v_cant where id = v_lote.id;
  v_nuevo := sumar_lote(p_producto, 'congelado', v_cant, null, v_lote.raciones_por_paquete);

  insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, usuario_id, dispositivo) values
    (p_producto, v_lote.id,  'congelar', -v_cant, 'fresco',    'ficha', auth.uid(), p_dispositivo),
    (p_producto, v_nuevo.id, 'congelar',  v_cant, 'congelado', 'ficha', auth.uid(), p_dispositivo);
  delete from existencias where id = v_lote.id and cantidad = 0;

  return jsonb_build_object('congelado', v_cant);
end $$;

-- ---------- Lista: marcar comprado (RN-46) ----------
-- En la carne, la app puede indicar paquetes y raciones por paquete.
create function marcar_comprado(p_linea bigint, p_cantidad integer default null,
                                p_raciones integer default null, p_dispositivo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_linea lista_compra;
  v_res   jsonb := '{}'::jsonb;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  select * into v_linea from lista_compra where id = p_linea and estado = 'pendiente' for update;
  if not found then raise exception 'Esa línea ya no está en la lista.'; end if;

  update lista_compra set estado = 'comprado', cerrado_en = now() where id = p_linea;

  if v_linea.producto_id is not null then
    v_res := registrar_movimiento(v_linea.producto_id, 'compra', coalesce(p_cantidad, v_linea.cantidad, 1),
                                  'fresco', null, null, p_raciones, 'lista', null, p_dispositivo);
  end if;
  return v_res;
end $$;

-- ---------- Lista: quitar con × (RN-47) ----------
create function quitar_de_lista(p_linea bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  update lista_compra set estado = 'quitado', cerrado_en = now()
   where id = p_linea and estado = 'pendiente';
end $$;

-- ---------- Lista: añadir a mano (RN-45, RN-40) ----------
create function anadir_a_lista(p_producto text default null, p_texto text default null,
                               p_cantidad integer default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  if p_producto is null and coalesce(trim(p_texto), '') = '' then raise exception 'Falta qué añadir.'; end if;

  if p_producto is not null then
    update lista_compra set cantidad = coalesce(p_cantidad, cantidad), origen = 'manual'
     where producto_id = p_producto and estado = 'pendiente' returning id into v_id;
    if v_id is not null then return v_id; end if;
  end if;

  insert into lista_compra(producto_id, texto, cantidad, origen)
  values (p_producto, nullif(trim(p_texto), ''), p_cantidad, 'manual') returning id into v_id;
  return v_id;
end $$;

-- ---------- Revisar la lista cada día ----------
-- Recalcula todas las líneas automáticas (para que vuelvan las quitadas ayer).
-- La app la llama al abrirse.
create function revisar_lista() returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  for r in select id from productos where activo loop
    perform actualizar_lista(r.id);
  end loop;
end $$;

-- ---------- Permisos ----------
-- Supabase da permiso de ejecutar a todos por defecto: se quita y se da solo a las cuentas.
revoke execute on all functions in schema public from public, anon;
grant execute on function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text),
                          congelar(text, integer, bigint, text),
                          marcar_comprado(bigint, integer, integer, text),
                          quitar_de_lista(bigint),
                          anadir_a_lista(text, text, integer),
                          revisar_lista()
  to authenticated;
-- Las funciones internas no se llaman desde la app.
revoke execute on function actualizar_lista(text), elegir_lote(text, text, bigint),
                           sumar_lote(text, text, integer, date, integer) from authenticated;
