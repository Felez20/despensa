-- =====================================================================
-- Despensa · Guion 003 · Limpieza de permisos y categorías de fruta y verdura
-- =====================================================================

-- Solo los permisos que hacen falta (Supabase da algunos extra por defecto).
revoke truncate, references, trigger on all tables in schema public from authenticated, anon;
revoke all on stock_productos, raciones_categorias from anon;

-- Categorías con objetivo por raciones (RN-42, D-28). El resto llega con la plantilla.
insert into categorias (nombre, orden, qr_id, objetivo_medida, objetivo_minimo, objetivo_optimo, gramos_racion) values
  ('Fruta',   1, 'CAT-FRUTA',   'raciones', 5, 15, 150),
  ('Verdura', 2, 'CAT-VERDURA', 'raciones', 3, 10, 250)
on conflict (nombre) do nothing;

-- Ruta de búsqueda fija en las funciones auxiliares (aviso de seguridad de Supabase).
alter function public.hoy_casa() set search_path = public;
alter function public.productos_proteger_id() set search_path = public;
alter function public.movimientos_solo_anadir() set search_path = public;
