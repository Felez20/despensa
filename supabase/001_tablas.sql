-- =====================================================================
-- Despensa · Guion 001 · Tablas, ID automático y seguridad
-- Tarea T-01. Se pega entero en Supabase > SQL Editor > Run.
-- Ver docs/DATA_MODEL.md y docs/BUSINESS_RULES.md.
-- =====================================================================

-- ---------- Categorías ----------
create table categorias (
  id               bigint generated always as identity primary key,
  nombre           text    not null unique,
  orden            integer not null default 0,
  qr_id            text    unique check (qr_id ~ '^CAT-[A-Z]+$'),     -- RN-05
  objetivo_medida  text    check (objetivo_medida in ('raciones')),   -- RN-42
  objetivo_minimo  integer check (objetivo_minimo >= 0),
  objetivo_optimo  integer check (objetivo_optimo >= 0),
  gramos_racion    integer check (gramos_racion > 0)
);

-- ---------- Ubicaciones ----------
create table ubicaciones (
  id      bigint generated always as identity primary key,
  nombre  text    not null unique,
  orden   integer not null default 0
);

-- ---------- Productos ----------
-- RN-01: el ID DSP-0001 lo genera un contador que nunca retrocede.
create sequence productos_num_seq start 1 no cycle;

create table productos (
  id                    text primary key
                        default ('DSP-' || lpad(nextval('productos_num_seq')::text, 4, '0'))
                        check (id ~ '^DSP-[0-9]{4,}$'),
  nombre                text    not null check (length(trim(nombre)) > 0),
  categoria_id          bigint  not null references categorias(id),
  ubicacion_id          bigint  not null references ubicaciones(id),            -- RN-04
  cuenta_por            text    not null default 'unidades'
                        check (cuenta_por in ('paquetes', 'unidades')),         -- RN-07
  unidades_por_paquete  integer check (unidades_por_paquete > 0),
  admite_cuartos        boolean not null default false,                         -- RN-09
  raciones_por_unidad   numeric(6,3) check (raciones_por_unidad > 0),           -- RN-31
  temporada             smallint[] check (temporada <@ array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]),
  grupo                 text,
  minimo                integer check (minimo >= 0),
  ideal                 integer check (ideal >= 0),
  activo                boolean not null default true,                          -- RN-03
  veces_usado           integer not null default 0,                             -- RN-43
  icono                 text,
  creado_en             timestamptz not null default now()
);

-- RN-01: el ID no se puede cambiar. RN-03: los productos no se borran.
create function productos_proteger_id() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.id <> old.id then
    raise exception 'El ID de un producto no se puede cambiar (%).', old.id;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Los productos no se borran: desactívalo (%).', old.id;
  end if;
  return coalesce(new, old);
end $$;

create trigger productos_proteger_id
  before update or delete on productos
  for each row execute function productos_proteger_id();

-- ---------- Existencias (lotes) ----------
create table existencias (
  id                    bigint generated always as identity primary key,
  producto_id           text    not null references productos(id),
  zona                  text    not null check (zona in ('fresco', 'congelado')),  -- RN-22
  cantidad              integer not null check (cantidad >= 0),                    -- RN-06
  caducidad             date,
  fecha_congelacion     date,
  raciones_por_paquete  integer check (raciones_por_paquete > 0),                  -- RN-35
  creado_en             timestamptz not null default now(),
  check (zona = 'fresco' or caducidad is null),            -- RN-26: congelado sin caducidad
  check (zona = 'congelado' or fecha_congelacion is null)  -- RN-23
);
create index existencias_producto on existencias(producto_id);

-- ---------- Códigos de barras ----------
create table codigos_barras (
  codigo            text primary key check (codigo ~ '^[0-9]{8}$|^[0-9]{13}$'),  -- RN-49: único
  producto_id       text    not null references productos(id),                  -- RN-48
  marca             text,
  suma_por_escaneo  integer not null default 1 check (suma_por_escaneo > 0),
  raciones          integer check (raciones > 0)
);
create index codigos_barras_producto on codigos_barras(producto_id);

-- ---------- Movimientos (libro de entradas y salidas) ----------
create table movimientos (
  id             bigint generated always as identity primary key,
  producto_id    text    not null references productos(id),
  existencia_id  bigint,          -- sin clave ajena: el lote se borra al llegar a 0
  tipo           text    not null check (tipo in ('consumo', 'compra', 'ajuste', 'congelar')),  -- RN-11
  cantidad       integer not null check (cantidad <> 0),
  zona           text    not null check (zona in ('fresco', 'congelado')),
  origen         text    not null check (origen in ('qr', 'codigo_barras', 'inventario', 'ficha', 'lista', 'importacion')),
  codigo_leido   text,
  usuario_id     uuid    default auth.uid() references auth.users(id),
  dispositivo    text,
  creado_en      timestamptz not null default now()
);
create index movimientos_producto on movimientos(producto_id, creado_en);

-- Solo se añaden filas: nunca se modifican ni se borran.
create function movimientos_solo_anadir() returns trigger language plpgsql as $$
begin
  raise exception 'Los movimientos no se modifican ni se borran.';
end $$;

create trigger movimientos_solo_anadir
  before update or delete on movimientos
  for each row execute function movimientos_solo_anadir();

-- ---------- Lista de la compra ----------
create table lista_compra (
  id            bigint generated always as identity primary key,
  producto_id   text    references productos(id),
  categoria_id  bigint  references categorias(id),
  texto         text,
  cantidad      integer check (cantidad > 0),
  origen        text    not null check (origen in ('automatico', 'manual', 'propuesta')),
  estado        text    not null default 'pendiente' check (estado in ('pendiente', 'comprado', 'quitado')),
  creado_en     timestamptz not null default now(),
  cerrado_en    timestamptz,
  check (producto_id is not null or categoria_id is not null or length(trim(texto)) > 0)
);
-- RN-40: como mucho una línea pendiente por producto y una por categoría.
create unique index lista_un_producto  on lista_compra(producto_id)  where estado = 'pendiente' and producto_id is not null;
create unique index lista_una_categoria on lista_compra(categoria_id) where estado = 'pendiente' and categoria_id is not null and producto_id is null;

-- ---------- Recetas (vacías en la versión 1) ----------
create table recetas (
  id      bigint generated always as identity primary key,
  nombre  text not null
);
create table receta_ingredientes (
  receta_id    bigint  not null references recetas(id) on delete cascade,
  producto_id  text    not null references productos(id),
  cantidad     integer not null check (cantidad > 0),
  primary key (receta_id, producto_id)
);

-- =====================================================================
-- Seguridad por filas (RLS)
-- Solo las cuentas de la casa (registro de cuentas nuevas cerrado) pueden
-- leer. Las tablas de stock solo se cambian con las funciones del guion 002.
-- =====================================================================
alter table categorias          enable row level security;
alter table ubicaciones         enable row level security;
alter table productos           enable row level security;
alter table existencias         enable row level security;
alter table codigos_barras      enable row level security;
alter table movimientos         enable row level security;
alter table lista_compra        enable row level security;
alter table recetas             enable row level security;
alter table receta_ingredientes enable row level security;

-- Nadie sin cuenta (clave pública sola) ve ni toca nada.
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;

-- Permisos explícitos para las cuentas de la casa (el proyecto no los da solo).
grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on categorias, ubicaciones, codigos_barras, recetas, receta_ingredientes to authenticated;
grant insert, update on productos to authenticated;
grant usage on sequence productos_num_seq to authenticated;

-- Configuración: las cuentas de la casa leen y editan.
create policy casa_todo on categorias          for all to authenticated using (true) with check (true);
create policy casa_todo on ubicaciones         for all to authenticated using (true) with check (true);
create policy casa_todo on codigos_barras      for all to authenticated using (true) with check (true);
create policy casa_todo on recetas             for all to authenticated using (true) with check (true);
create policy casa_todo on receta_ingredientes for all to authenticated using (true) with check (true);

-- Productos: leer, crear y editar (borrar lo impide el disparador).
create policy casa_leer   on productos for select to authenticated using (true);
create policy casa_crear  on productos for insert to authenticated with check (true);
create policy casa_editar on productos for update to authenticated using (true) with check (true);

-- Stock, movimientos y lista: solo lectura directa. Los cambios van por las
-- funciones de la base de datos (RN-10), que se crean en el guion 002.
create policy casa_leer on existencias  for select to authenticated using (true);
create policy casa_leer on movimientos  for select to authenticated using (true);
create policy casa_leer on lista_compra for select to authenticated using (true);
