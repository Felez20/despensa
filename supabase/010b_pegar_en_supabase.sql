-- =====================================================================
-- Despensa · Guion 010b · Peso de los paquetes de fruta y verdura (D-44)
-- Pegar entero en el editor SQL de Supabase y pulsar Run.
-- =====================================================================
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
select 'Hecho' as resultado;
