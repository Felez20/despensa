-- =====================================================================
-- Despensa · Guion 005 · La lista se recalcula al editar un producto
-- Al cambiar el mínimo o el ideal, la categoría, o al desactivar un producto,
-- su línea automática de la lista se pone al día (RN-03, RN-39 a RN-42).
-- =====================================================================
create function productos_tras_editar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform actualizar_lista(new.id);
  if new.categoria_id is distinct from old.categoria_id then
    -- La categoría anterior también puede cambiar sus raciones.
    perform actualizar_lista(p.id) from productos p where p.categoria_id = old.categoria_id and p.activo limit 1;
  end if;
  return null;
end $$;

create trigger productos_tras_editar
  after update of minimo, ideal, activo, categoria_id, raciones_por_unidad, admite_cuartos on productos
  for each row execute function productos_tras_editar();

revoke execute on function productos_tras_editar() from public, anon, authenticated;
