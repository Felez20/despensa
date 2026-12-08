-- Despensa · Guion 011 · marcar_comprado llama a la versión de registrar_movimiento con peso (D-44)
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
                                  'fresco', null, null, p_raciones, 'lista', null, p_dispositivo, null, null::integer);
  end if;
  return v_res;
end $$;
