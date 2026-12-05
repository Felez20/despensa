-- =====================================================================
-- Despensa · Guion 006 · Fruta y verdura: paquetes y unidades por separado (D-38)
-- El stock se guarda tal cual: paquetes o unidades, en lotes distintos.
-- Al restar se resta lo que se pica; si hay de los dos, la app pregunta.
-- Las raciones de un paquete (estándar) solo se usan para los objetivos y la lista.
-- =====================================================================

alter table existencias add column formato text not null default 'unidad'
  check (formato in ('unidad', 'paquete'));
alter table movimientos add column formato text not null default 'unidad'
  check (formato in ('unidad', 'paquete'));

-- Raciones por categoría: un paquete vale raciones_por_unidad × unidades_por_paquete.
create or replace view raciones_categorias with (security_invoker = true) as
select c.id as categoria_id,
       coalesce(sum(e.cantidad * p.raciones_por_unidad
                    * case when e.formato = 'paquete' then coalesce(p.unidades_por_paquete, 1) else 1 end
                    / case when p.admite_cuartos then 4 else 1 end), 0)::numeric(10,2) as raciones
from categorias c
left join productos p on p.categoria_id = c.id and p.activo
left join existencias e on e.producto_id = p.id
where c.objetivo_medida = 'raciones'
group by c.id;

-- Elegir lote: ahora también filtra por formato. Si hay varios lotes (por
-- ejemplo, un paquete y unas unidades), avisa con ELEGIR_LOTE y la app pregunta.
drop function elegir_lote(text, text, bigint);
create function elegir_lote(p_producto text, p_zona text, p_lote bigint, p_formato text default null) returns existencias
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
    select count(distinct zona) into v_zonas from existencias
     where producto_id = p_producto and (p_formato is null or formato = p_formato);
    if v_zonas > 1 then
      raise exception 'Elige Nevera o Congelado.' using errcode = 'P0001', hint = 'ELEGIR_ZONA';
    end if;
  end if;

  select count(*) into v_n from existencias
   where producto_id = p_producto and (p_zona is null or zona = p_zona) and (p_formato is null or formato = p_formato);
  if v_n > 1 then
    raise exception 'Elige de qué lote.' using errcode = 'P0001', hint = 'ELEGIR_LOTE';
  end if;

  select * into v_lote from existencias
   where producto_id = p_producto and (p_zona is null or zona = p_zona) and (p_formato is null or formato = p_formato)
   for update;
  return v_lote;
end $$;

drop function sumar_lote(text, text, integer, date, integer);
create function sumar_lote(p_producto text, p_zona text, p_cantidad integer,
                           p_caducidad date, p_raciones integer, p_formato text default 'unidad') returns existencias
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
   for update;
  if found then
    update existencias set cantidad = cantidad + p_cantidad where id = v_lote.id returning * into v_lote;
  else
    insert into existencias(producto_id, zona, cantidad, caducidad, fecha_congelacion, raciones_por_paquete, formato)
    values (p_producto, p_zona, p_cantidad, v_cad, v_cong, p_raciones, p_formato) returning * into v_lote;
  end if;
  return v_lote;
end $$;

-- registrar_movimiento con p_formato ('unidad' o 'paquete'; vacío = cualquiera al restar, unidad al sumar).
drop function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text);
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
  p_formato     text    default null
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
      v_lote := sumar_lote(p_producto, coalesce(p_zona, 'fresco'), p_cantidad, p_caducidad, p_raciones, coalesce(p_formato, 'unidad'));
    end if;
    v_cant := p_cantidad;
  else
    v_lote := elegir_lote(p_producto, p_zona, p_lote, p_formato);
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

-- Congelar conserva el formato del lote.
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

  v_lote := elegir_lote(p_producto, 'fresco', p_lote);
  if v_lote.id is null or v_lote.zona <> 'fresco' then raise exception 'No hay nada fresco que congelar.'; end if;
  v_cant := least(p_cantidad, v_lote.cantidad);

  update existencias set cantidad = cantidad - v_cant where id = v_lote.id;
  v_nuevo := sumar_lote(p_producto, 'congelado', v_cant, null, v_lote.raciones_por_paquete, v_lote.formato);

  insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, usuario_id, dispositivo, formato) values
    (p_producto, v_lote.id,  'congelar', -v_cant, 'fresco',    'ficha', auth.uid(), p_dispositivo, v_lote.formato),
    (p_producto, v_nuevo.id, 'congelar',  v_cant, 'congelado', 'ficha', auth.uid(), p_dispositivo, v_lote.formato);
  delete from existencias where id = v_lote.id and cantidad = 0;

  return jsonb_build_object('congelado', v_cant);
end $$;

-- marcar_comprado llama a registrar_movimiento con la firma nueva.
create or replace function marcar_comprado(p_linea bigint, p_cantidad integer default null,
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
                                  'fresco', null, null, p_raciones, 'lista', null, p_dispositivo, null);
  end if;
  return v_res;
end $$;

revoke execute on function elegir_lote(text, text, bigint, text),
                           sumar_lote(text, text, integer, date, integer, text) from public, anon, authenticated;
revoke execute on function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text, text) from public, anon;
grant execute on function registrar_movimiento(text, text, integer, text, bigint, date, integer, text, text, text, text) to authenticated;
