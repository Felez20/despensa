-- =====================================================================
-- Despensa · Guion 008 · Propuesta de fruta y verdura (T-17, RN-43, RN-47)
-- =====================================================================
-- La app calcula la propuesta; aquí se guarda: cada pieza pasa a ser una
-- línea de la lista con origen 'propuesta' y la línea de la categoría se cierra.
-- Mientras queden piezas de la propuesta pendientes, la línea de la categoría
-- no vuelve a aparecer.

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

create function guardar_propuesta(p_categoria bigint, p_piezas jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_pieza jsonb;
  v_prod  productos;
  v_n     integer;
  v_total integer := 0;
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  if jsonb_typeof(p_piezas) <> 'array' then raise exception 'Propuesta no válida.'; end if;

  for v_pieza in select * from jsonb_array_elements(p_piezas) loop
    select * into v_prod from productos where id = v_pieza->>'producto';
    if not found or v_prod.categoria_id <> p_categoria then raise exception 'Pieza no válida.'; end if;
    v_n := (v_pieza->>'cantidad')::integer;
    if v_n is null or v_n < 1 then continue; end if;
    update lista_compra set cantidad = v_n, origen = 'propuesta'
     where producto_id = v_prod.id and estado = 'pendiente';
    if not found then
      insert into lista_compra(producto_id, cantidad, origen) values (v_prod.id, v_n, 'propuesta');
    end if;
    v_total := v_total + 1;
  end loop;

  update lista_compra set estado = 'comprado', cerrado_en = now()
   where categoria_id = p_categoria and producto_id is null and estado = 'pendiente';
  return v_total;
end $$;
revoke execute on function guardar_propuesta(bigint, jsonb) from public, anon;
grant execute on function guardar_propuesta(bigint, jsonb) to authenticated;
