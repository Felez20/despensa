-- 012 · Stock por marca (D-45).
-- Cada lote recuerda con qué código de barras entró; la marca sale de ese código.
-- Al quitar escaneando un código de barras se resta del lote de esa marca.

alter table existencias add column if not exists codigo text
  references codigos_barras(codigo) on delete set null;

drop function if exists sumar_existencia(text, text, integer, date, integer, text, integer);

create function sumar_existencia(p_producto text, p_zona text, p_cantidad integer, p_caducidad date,
                                 p_raciones integer, p_formato text, p_peso integer,
                                 p_codigo text default null) returns existencias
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
     and codigo is not distinct from p_codigo
   for update;
  if found then
    update existencias set cantidad = cantidad + p_cantidad where id = v_lote.id returning * into v_lote;
  else
    insert into existencias(producto_id, zona, cantidad, caducidad, fecha_congelacion, raciones_por_paquete, formato, peso_paquete, codigo)
    values (p_producto, p_zona, p_cantidad, v_cad, v_cong, p_raciones, p_formato, p_peso, p_codigo) returning * into v_lote;
  end if;
  return v_lote;
end $$;
revoke execute on function sumar_existencia(text, text, integer, date, integer, text, integer, text) from public, anon, authenticated;

create or replace function registrar_movimiento(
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
  v_cb       text;       -- código de barras de este producto, si lo que se leyó lo es
  v_ids      bigint[];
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

  select codigo into v_cb from codigos_barras where codigo = p_codigo and producto_id = p_producto;

  if p_tipo = 'compra' or (p_tipo = 'ajuste' and p_cantidad > 0) then
    if p_lote is not null then
      select * into v_lote from existencias where id = p_lote and producto_id = p_producto for update;
      if not found then raise exception 'Ese lote no es de este producto.'; end if;
      update existencias set cantidad = cantidad + p_cantidad where id = p_lote returning * into v_lote;
    else
      v_lote := sumar_existencia(p_producto, coalesce(p_zona, 'fresco'), p_cantidad, p_caducidad, p_raciones,
                                 coalesce(p_formato, 'unidad'), p_peso, v_cb);
    end if;
    v_cant := p_cantidad;
  else
    -- Escaneando un código de barras: si solo hay un lote de esa marca, se resta de ese (D-45).
    if p_lote is null and v_cb is not null then
      select array_agg(id) into v_ids from existencias
       where producto_id = p_producto and codigo = v_cb
         and (p_zona is null or zona = p_zona) and (p_formato is null or formato = p_formato);
      if array_length(v_ids, 1) = 1 then p_lote := v_ids[1]; end if;
    end if;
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
  v_nuevo := sumar_existencia(p_producto, 'congelado', v_cant, null, v_lote.raciones_por_paquete, v_lote.formato,
                              v_lote.peso_paquete, v_lote.codigo);

  insert into movimientos(producto_id, existencia_id, tipo, cantidad, zona, origen, usuario_id, dispositivo, formato) values
    (p_producto, v_lote.id,  'congelar', -v_cant, 'fresco',    'ficha', auth.uid(), p_dispositivo, v_lote.formato),
    (p_producto, v_nuevo.id, 'congelar',  v_cant, 'congelado', 'ficha', auth.uid(), p_dispositivo, v_lote.formato);
  delete from existencias where id = v_lote.id and cantidad = 0;

  return jsonb_build_object('congelado', v_cant);
end $$;

-- Lo que ya entró escaneando: si todas las entradas de un lote vinieron del mismo código, se le pone.
update existencias e set codigo = m.codigo
  from (select existencia_id, min(codigo_leido) as codigo from movimientos
         where tipo = 'compra' group by existencia_id
        having count(*) = count(codigo_leido) and count(distinct codigo_leido) = 1) m
  join codigos_barras cb on cb.codigo = m.codigo
 where e.id = m.existencia_id and cb.producto_id = e.producto_id and e.codigo is null;
