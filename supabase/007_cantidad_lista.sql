-- =====================================================================
-- Despensa · Guion 007 · Cambiar la cantidad de una línea de la lista
-- =====================================================================
create function cambiar_cantidad_lista(p_linea bigint, p_cantidad integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hay que entrar con una cuenta de la casa.'; end if;
  if p_cantidad is null or p_cantidad < 1 then raise exception 'Cantidad no válida.'; end if;
  update lista_compra set cantidad = p_cantidad where id = p_linea and estado = 'pendiente';
end $$;
revoke execute on function cambiar_cantidad_lista(bigint, integer) from public, anon;
grant execute on function cambiar_cantidad_lista(bigint, integer) to authenticated;
