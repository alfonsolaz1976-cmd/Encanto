-- Encanto del Norte · reconocimiento de clientes desde la web pública (demo).
--
-- Ejecutar DESPUÉS de setup.sql, en el SQL Editor de Supabase. Se puede repetir.
--
-- Qué añade:
--   1. encanto_public_find_client(p_phone, p_email): reconoce a quien ya conocemos por
--      teléfono o correo y devuelve su nombre de pila (y su id si tiene ficha). Busca,
--      por este orden: un cliente con ficha (solo si es único), la reserva web más
--      reciente con ese contacto y el mensaje de contacto más reciente. Nunca devuelve
--      una lista ni datos de contacto, y si no hay coincidencia no devuelve nada.
--   2. encanto_contact_messages: mensajes del formulario de contacto. El público solo
--      puede INSERTAR; no puede leerlos ni modificarlos.
--
-- Cómo se comparan los contactos (para evitar duplicados):
--   · Teléfono: se eliminan TODOS los espacios en blanco de la cadena, y se comparan
--     los valores resultantes tal cual ("600 000 101" = "600000101").
--   · Correo: se compara en MAYÚSCULAS y sin espacios en los extremos.
--
-- Límite conocido: la función es invocable por cualquiera con la clave pública, así que
-- permite comprobar si un teléfono o un correo concreto es de un cliente y ver su
-- nombre de pila. Con datos reales haría falta limitar intentos (p. ej. con una Edge
-- Function) y no devolver el nombre hasta confirmar el contacto por otra vía.

create table if not exists public.encanto_contact_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 1 and 40),
  email text not null check (char_length(email) between 1 and 160),
  message text not null check (char_length(message) between 1 and 2000),
  client_id text references public.encanto_clients(id) on delete set null,
  language text not null default 'es' check (language in ('es', 'en', 'fr'))
);

alter table public.encanto_contact_messages enable row level security;

revoke all on public.encanto_contact_messages from anon;
grant insert on public.encanto_contact_messages to anon;

drop policy if exists contact_anon_insert on public.encanto_contact_messages;
create policy contact_anon_insert on public.encanto_contact_messages
  for insert to anon with check (true);

-- El publico no decide a que ficha pertenece un mensaje ni cuando se escribio. Sin esto, quien
-- inserte un mensaje con el client_id de otra persona y la fecha de ahora podria hacer que
-- encanto_public_complete_client le rellene los huecos de la ficha con su propio contacto.
-- La web sigue mandando client_id, pero aqui se ignora y se calcula con el telefono y el
-- correo del propio mensaje: solo vale la ficha unica que coincida con ellos.
create or replace function public.encanto_contact_message_defaults()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_phone text := public.encanto_norm_phone(new.phone);
  v_email text := public.encanto_norm_email(new.email);
  v_ids text[];
begin
  new.created_at := now();
  select array_agg(c.id) into v_ids
  from public.encanto_clients as c
  where (v_phone <> '' and public.encanto_norm_phone(c.phone) = v_phone)
     or (v_email <> '' and public.encanto_norm_email(c.email) = v_email);
  new.client_id := case when coalesce(cardinality(v_ids), 0) = 1 then v_ids[1] else null end;
  return new;
end;
$$;

revoke all on function public.encanto_contact_message_defaults() from public, anon, authenticated;

drop trigger if exists contact_message_defaults on public.encanto_contact_messages;
create trigger contact_message_defaults
  before insert on public.encanto_contact_messages
  for each row execute function public.encanto_contact_message_defaults();

-- encanto_norm_phone y encanto_norm_email (criterios de normalización) se definen en setup.sql.

-- ---------------------------------------------------------------------------------------
-- Reservas: teléfono y correo en columnas separadas.
--
-- `contact` se mantiene (la aplicación de gestión lo lee y lo guarda) y la web lo rellena
-- con "teléfono · correo". Las reservas anteriores, que solo tenían `contact`, se reparten
-- aquí: si contiene una "@" es un correo; si no, un teléfono. Se puede repetir sin efecto.
-- ---------------------------------------------------------------------------------------
alter table public.encanto_reservations add column if not exists phone text not null default '';
alter table public.encanto_reservations add column if not exists email text not null default '';

update public.encanto_reservations
set phone = case when position('@' in contact) = 0 then public.encanto_norm_phone(contact) else '' end,
    email = case when position('@' in contact) > 0 then btrim(contact) else '' end
where phone = '' and email = '' and btrim(contact) <> '';

create or replace function public.encanto_public_find_client(
  p_phone text default '',
  p_email text default ''
)
returns table (client_id text, first_name text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  phone_norm text := public.encanto_norm_phone(p_phone);
  email_norm text := public.encanto_norm_email(p_email);
  found_count integer;
  found_name text;
begin
  -- Un teléfono necesita al menos 9 caracteres y un correo un "@": evita coincidencias
  -- por valores casi vacíos.
  if length(phone_norm) < 9 then
    phone_norm := '';
  end if;
  if position('@' in email_norm) < 2 then
    email_norm := '';
  end if;
  if phone_norm = '' and email_norm = '' then
    return;
  end if;

  select count(*) into found_count
  from public.encanto_clients as c
  where (phone_norm <> '' and public.encanto_norm_phone(c.phone) = phone_norm)
     or (email_norm <> '' and public.encanto_norm_email(c.email) = email_norm);

  -- 1) Con ficha de cliente: solo se responde si la coincidencia es única.
  if found_count = 1 then
    return query
    select c.id, split_part(btrim(c.name), ' ', 1)
    from public.encanto_clients as c
    where (phone_norm <> '' and public.encanto_norm_phone(c.phone) = phone_norm)
       or (email_norm <> '' and public.encanto_norm_email(c.email) = email_norm);
    return;
  end if;
  if found_count > 1 then
    return;
  end if;

  -- 2) Sin ficha: quien ya reservó por la web con ese teléfono o correo. Se usa el
  --    nombre de la reserva más reciente y client_id sale vacío.
  select split_part(btrim(r.name), ' ', 1) into found_name
  from public.encanto_reservations as r
  where (phone_norm <> '' and public.encanto_norm_phone(r.phone) = phone_norm)
     or (email_norm <> '' and public.encanto_norm_email(r.email) = email_norm)
  order by r.position desc
  limit 1;

  -- 3) Sin reservas: quien ya escribió por el formulario de contacto.
  if coalesce(found_name, '') = '' then
    select split_part(btrim(m.name), ' ', 1) into found_name
    from public.encanto_contact_messages as m
    where (phone_norm <> '' and public.encanto_norm_phone(m.phone) = phone_norm)
       or (email_norm <> '' and public.encanto_norm_email(m.email) = email_norm)
    order by m.created_at desc
    limit 1;
  end if;

  if coalesce(found_name, '') <> '' then
    return query select null::text, found_name;
  end if;
end;
$$;

revoke all on function public.encanto_public_find_client(text, text) from public;
grant execute on function public.encanto_public_find_client(text, text) to anon;

-- ---------------------------------------------------------------------------------------
-- Registro desde la web: crea la ficha de cliente y enlaza la reserva o el mensaje.
--
-- Los ids de ficha creados aquí empiezan por CLI-WEB- para no chocar nunca con los CLI-001…
-- que genera la aplicación de gestión, y encanto_demo_save_state (setup.sql) los conserva.
-- Si el teléfono o el correo ya pertenecen a una ficha, no se crea otra: se devuelve esa.
-- Devuelve solo el id de la ficha, nunca datos de otros clientes.
-- ---------------------------------------------------------------------------------------
-- ---------------------------------------------------------------------------------------
-- Completar la ficha con lo que el cliente acaba de escribir.
--
-- Regla: solo se RELLENAN huecos; un dato que la ficha ya tiene nunca se sobrescribe, porque
-- quien conozca el teléfono de otra persona podría cambiarle el correo y desviar sus avisos.
-- Si el teléfono o el correo escritos chocan con otra ficha distinta, tampoco se rellena
-- (daría dos fichas con el mismo contacto). El nombre no se toca: lo fija el restaurante.
-- Es interna: solo la llaman las funciones de este fichero.
-- ---------------------------------------------------------------------------------------
create or replace function public.encanto_fill_client(
  p_client_id text,
  p_phone text default '',
  p_email text default '',
  p_birth_date date default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_phone text := public.encanto_norm_phone(p_phone);
  v_email text := public.encanto_norm_email(p_email);
  v_row public.encanto_clients%rowtype;
begin
  if length(v_phone) < 9 then
    v_phone := '';
  end if;
  if position('@' in v_email) < 2 then
    v_email := '';
  end if;

  select * into v_row from public.encanto_clients where id = p_client_id for update;
  if not found then
    return;
  end if;

  if v_phone <> '' and btrim(v_row.phone) = ''
     and not exists (
       select 1 from public.encanto_clients as o
       where o.id <> v_row.id and public.encanto_norm_phone(o.phone) = v_phone) then
    update public.encanto_clients set phone = v_phone where id = v_row.id;
  end if;

  if v_email <> '' and btrim(v_row.email) = ''
     and not exists (
       select 1 from public.encanto_clients as o
       where o.id <> v_row.id and public.encanto_norm_email(o.email) = v_email) then
    update public.encanto_clients set email = lower(v_email) where id = v_row.id;
  end if;

  if p_birth_date is not null and v_row.birth_date is null
     and p_birth_date <= current_date and p_birth_date >= date '1900-01-01' then
    update public.encanto_clients set birth_date = p_birth_date where id = v_row.id;
  end if;
end;
$$;

revoke all on function public.encanto_fill_client(text, text, text, date) from public, anon, authenticated;

-- La firma cambió (se añadió p_order_id): en PostgreSQL otra firma crea otra función y no
-- sustituye a la anterior, así que se borra la antigua para que no queden las dos.
drop function if exists public.encanto_public_register_client(text, text, text, date, text, text, boolean);

create or replace function public.encanto_public_register_client(
  p_name text,
  p_phone text default '',
  p_email text default '',
  p_birth_date date default null,
  p_observations text default '',
  p_reservation_id text default null,
  p_link_contact boolean default false,
  p_order_id text default null
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := public.encanto_norm_phone(p_phone);
  v_email text := public.encanto_norm_email(p_email);
  v_id text;
  v_position integer;
begin
  if char_length(v_name) not between 1 and 120 then
    raise exception 'Nombre no válido';
  end if;
  if length(v_phone) < 9 then
    v_phone := '';
  end if;
  if position('@' in v_email) < 2 then
    v_email := '';
  end if;
  if v_phone = '' and v_email = '' then
    raise exception 'Hace falta un teléfono o un correo';
  end if;
  if p_birth_date is not null and (p_birth_date > current_date or p_birth_date < date '1900-01-01') then
    raise exception 'Fecha de nacimiento no válida';
  end if;
  if char_length(coalesce(p_observations, '')) > 500 then
    raise exception 'Observaciones demasiado largas';
  end if;

  -- Si ya hay una ficha única con ese contacto, no se duplica.
  select c.id into v_id
  from public.encanto_clients as c
  where (v_phone <> '' and public.encanto_norm_phone(c.phone) = v_phone)
     or (v_email <> '' and public.encanto_norm_email(c.email) = v_email)
  order by c.position
  limit 1;

  if v_id is not null then
    -- Ya existía: no se duplica, y se completan los huecos con lo que acaba de escribir.
    perform public.encanto_fill_client(v_id, v_phone, v_email, p_birth_date);
  else
    -- Evita dos altas simultáneas con el mismo contacto.
    perform pg_advisory_xact_lock(hashtext('encanto_public_register_client'));
    v_id := 'CLI-WEB-' || lpad((
      coalesce((
        select max(substring(c.id from 9)::integer)
        from public.encanto_clients as c
        where c.id ~ '^CLI-WEB-[0-9]+$'
      ), 0) + 1)::text, 4, '0');
    select coalesce(max(c.position), 0) + 1 into v_position from public.encanto_clients as c;
    insert into public.encanto_clients (id, position, name, phone, email, birth_date, observations)
    values (v_id, v_position, v_name, v_phone, case when v_email <> '' then lower(v_email) else '' end,
            p_birth_date, btrim(coalesce(p_observations, '')));
  end if;

  -- Solo se pueden enlazar elementos creados desde la web y todavía sin ficha.
  if p_reservation_id is not null then
    update public.encanto_reservations
    set client_id = v_id
    where id = p_reservation_id and id like 'RSV-WEB-%' and client_id is null;
  end if;
  -- Solo un pedido de la web, reciente y todavía sin ficha, cuyo contacto coincide con el que
  -- se registra: nadie puede colgar un pedido ajeno de su ficha.
  if p_order_id is not null then
    update public.encanto_orders as o
    set client_id = v_id
    where o.id = p_order_id and o.id like 'WEB-%' and o.client_id is null
      and exists (
        select 1 from public.encanto_web_order_info as i
        where i.order_id = o.id
          and i.created_at > now() - interval '30 minutes'
          and ((v_phone <> '' and public.encanto_norm_phone(i.phone) = v_phone)
            or (v_email <> '' and public.encanto_norm_email(i.email) = v_email)));
    -- Si el pedido era a domicilio, su direccion pasa a la ficha (nunca se sobrescribe una
    -- existente). Solo si el pedido acaba de quedar enlazado a esta ficha.
    insert into public.encanto_client_addresses (client_id, street, extra, postal_code, city)
    select v_id, i.street, i.extra, i.postal_code, i.city
    from public.encanto_orders as o
    join public.encanto_web_order_info as i on i.order_id = o.id
    where o.id = p_order_id and o.client_id = v_id and i.street <> '' and i.postal_code ~ '^[0-9]{5}$'
    on conflict on constraint encanto_client_addresses_pkey do nothing;
  end if;
  -- El público no puede leer el id del mensaje que acaba de enviar, así que se enlaza el
  -- más reciente (últimos 10 minutos) con ese mismo teléfono o correo y sin ficha.
  if p_link_contact then
    update public.encanto_contact_messages
    set client_id = v_id
    where id = (
      select m.id
      from public.encanto_contact_messages as m
      where m.client_id is null
        and m.created_at > now() - interval '10 minutes'
        and ((v_phone <> '' and public.encanto_norm_phone(m.phone) = v_phone)
          or (v_email <> '' and public.encanto_norm_email(m.email) = v_email))
      order by m.created_at desc
      limit 1
    );
  end if;

  return v_id;
end;
$$;

revoke all on function public.encanto_public_register_client(text, text, text, date, text, text, boolean, text) from public;
grant execute on function public.encanto_public_register_client(text, text, text, date, text, text, boolean, text) to anon;

-- ---------------------------------------------------------------------------------------
-- Completar la ficha de un cliente reconocido, desde la reserva o el mensaje que se acaba
-- de guardar. La web NO manda el id de la ficha: se toma de la propia reserva (que tiene que
-- ser de la web y reciente), así nadie puede completar la ficha de otra persona a ciegas.
-- Devuelve qué campos se han rellenado, para que la web pueda decírselo al cliente.
-- ---------------------------------------------------------------------------------------
create or replace function public.encanto_public_complete_client(
  p_reservation_id text default null,
  p_link_contact boolean default false,
  p_phone text default '',
  p_email text default ''
)
returns table (filled_phone boolean, filled_email boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_client text;
  v_before public.encanto_clients%rowtype;
  v_after public.encanto_clients%rowtype;
begin
  if p_reservation_id is not null then
    select r.client_id into v_client
    from public.encanto_reservations as r
    where r.id = p_reservation_id and r.id like 'RSV-WEB-%';
  elsif p_link_contact then
    select m.client_id into v_client
    from public.encanto_contact_messages as m
    where m.client_id is not null
      and m.created_at > now() - interval '10 minutes'
      and ((public.encanto_norm_phone(p_phone) <> '' and public.encanto_norm_phone(m.phone) = public.encanto_norm_phone(p_phone))
        or (public.encanto_norm_email(p_email) <> '' and public.encanto_norm_email(m.email) = public.encanto_norm_email(p_email)))
    order by m.created_at desc
    limit 1;
  end if;

  if v_client is null then
    return;
  end if;

  select * into v_before from public.encanto_clients where id = v_client;
  perform public.encanto_fill_client(v_client, p_phone, p_email, null);
  select * into v_after from public.encanto_clients where id = v_client;

  return query select (btrim(v_before.phone) = '' and btrim(v_after.phone) <> ''),
                      (btrim(v_before.email) = '' and btrim(v_after.email) <> '');
end;
$$;

revoke all on function public.encanto_public_complete_client(text, boolean, text, text) from public;
grant execute on function public.encanto_public_complete_client(text, boolean, text, text) to anon;

-- ---------------------------------------------------------------------------------------
-- Pedidos para llevar desde la web.
--
-- encanto_public_place_order crea un pedido "Para llevar" en estado Pendiente (el restaurante
-- lo acepta desde la aplicación) con id WEB-nnnn, que encanto_demo_save_state conserva.
-- El servidor valida y calcula todo: los precios salen de la carta, no del navegador; solo
-- se admiten platos activos y no marcados como no disponibles; y hay topes de cantidad,
-- de líneas y de pedidos recientes con el mismo contacto para que la clave pública no sirva
-- para llenar la cocina de pedidos falsos.
--
-- Pedir identifica con nombre, teléfono y correo, sin contraseña: no es una verificación
-- real (quien conozca un teléfono puede pedir con él), y por eso el pedido nace Pendiente.
-- ---------------------------------------------------------------------------------------
-- Direccion de entrega de los clientes. Va aparte de encanto_clients porque esa tabla la
-- borra y reinserta encanto_demo_save_state (la aplicacion no conoce la direccion) y se
-- perderia; aqui la clave foranea es "on delete cascade" y el guardado la deja intacta salvo
-- que desaparezca la ficha. Sin permisos para el rol anonimo: solo la leen y escriben las
-- funciones de este fichero (security definer).
create table if not exists public.encanto_client_addresses (
  client_id text primary key references public.encanto_clients(id) on delete cascade,
  street text not null check (char_length(street) between 1 and 160),
  extra text not null default '' check (char_length(extra) <= 80),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  city text not null check (char_length(city) between 1 and 80),
  updated_at timestamptz not null default now()
);
alter table public.encanto_client_addresses enable row level security;
revoke all on public.encanto_client_addresses from anon, authenticated;

-- Datos de los pedidos de la web que la aplicación de gestión no conoce (su esquema de
-- pedidos no tiene notas ni contacto). El público solo puede insertar a través de la función.
create table if not exists public.encanto_web_order_info (
  order_id text primary key references public.encanto_orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  phone text not null,
  email text not null,
  notes text not null default '',
  delivery_address text not null default ''
);
alter table public.encanto_web_order_info add column if not exists delivery_address text not null default '';
-- La direccion tambien desglosada, para poder pasarla a la ficha si el cliente se registra
-- despues de hacer el pedido (en ese momento el pedido aun no tenia ficha donde guardarla).
alter table public.encanto_web_order_info add column if not exists street text not null default '';
alter table public.encanto_web_order_info add column if not exists extra text not null default '';
alter table public.encanto_web_order_info add column if not exists postal_code text not null default '';
alter table public.encanto_web_order_info add column if not exists city text not null default '';
alter table public.encanto_web_order_info enable row level security;
-- Sin ningún permiso para el rol anónimo: con la clave pública (que usa también la aplicación)
-- cualquiera podría volcar los teléfonos, correos y notas de todos los pedidos. Solo la función
-- encanto_public_place_order (security definer) escribe aquí. Para ver las notas y el contacto
-- hay que mirar esta tabla en el panel de Supabase; mostrarlos en la aplicación de gestión
-- exige autenticación real (ver ESTADO_PROYECTO.md).
revoke all on public.encanto_web_order_info from anon, authenticated;

-- La firma cambia (sin notas, con modo de entrega y direccion): se borra la anterior para que
-- no queden dos funciones con el mismo nombre.
drop function if exists public.encanto_public_place_order(text, text, text, text, text, jsonb);
-- Firma anterior (sin menu del dia): al anadir parametros PostgreSQL crearia otra funcion.
drop function if exists public.encanto_public_place_order(text, text, text, text, jsonb, boolean, text, text, text, text);

create or replace function public.encanto_public_place_order(
  p_name text,
  p_phone text,
  p_email text,
  p_pickup_time text,
  p_items jsonb default '[]'::jsonb,
  p_delivery boolean default false,
  p_street text default '',
  p_extra text default '',
  p_postal_code text default '',
  p_city text default '',
  -- Menu del dia: si viene la fecha, el pedido es de menus (p_items se ignora) y p_menus es
  -- una lista [{first, second, dessert}], un elemento por menu. Precio fijo de v_menu_price.
  p_menu_date date default null,
  p_menus jsonb default '[]'::jsonb
)
returns table (order_id text, total numeric, has_unpriced boolean, client_id text, first_name text, known boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := public.encanto_norm_phone(p_phone);
  v_email text := public.encanto_norm_email(p_email);
  v_street text := btrim(coalesce(p_street, ''));
  v_extra text := btrim(coalesce(p_extra, ''));
  v_postal text := btrim(coalesce(p_postal_code, ''));
  v_city text := btrim(coalesce(p_city, ''));
  v_address text := '';
  v_item jsonb;
  v_prod public.encanto_products%rowtype;
  v_qty numeric;
  v_lines integer := 0;
  v_total numeric := 0;
  v_unpriced boolean := false;
  v_id text;
  v_position integer;
  v_known record;
  v_client text;
  v_first text;
  v_recent integer;
  v_menu_price constant numeric := 14.50;
  v_today date := (now() at time zone 'Europe/Madrid')::date;
  v_day record;
  v_menu jsonb;
  v_course text;
  v_pick text;
  v_opts text[];
  v_desc text;
begin
  if char_length(v_name) not between 1 and 120 then
    raise exception 'Nombre no válido';
  end if;
  if length(v_phone) < 9 then
    raise exception 'Teléfono no válido';
  end if;
  if position('@' in v_email) < 2 then
    raise exception 'Correo no válido';
  end if;
  if p_pickup_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Hora de recogida no válida';
  end if;
  if p_delivery then
    if char_length(v_street) not between 1 and 160 or char_length(v_city) not between 1 and 80
       or char_length(v_extra) > 80 or v_postal !~ '^[0-9]{5}$' then
      raise exception 'Dirección no válida';
    end if;
    v_address := v_street || case when v_extra <> '' then ', ' || v_extra else '' end || ', ' || v_postal || ' ' || v_city;
  end if;
  if p_menu_date is not null then
    if p_menu_date < v_today or p_menu_date > v_today + 14 then
      raise exception 'Fecha de menú no válida';
    end if;
    select d.first1, d.first2, d.first3, d.second1, d.second2, d.second3,
           d.dessert1, d.dessert2, d.dessert3
    into v_day
    from public.encanto_weekly_menu_days as d
    where d.service_date = p_menu_date
    order by d.week_start desc
    limit 1;
    if not found then
      raise exception 'Menú no disponible';
    end if;
    if coalesce(jsonb_typeof(p_menus), '') <> 'array' or jsonb_array_length(p_menus) not between 1 and 20 then
      raise exception 'El pedido debe tener entre 1 y 20 menús';
    end if;
  elsif coalesce(jsonb_typeof(p_items), '') <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'El pedido debe tener entre 1 y 30 líneas';
  end if;

  -- Tope de pedidos recientes con el mismo teléfono o correo.
  select count(*) into v_recent
  from public.encanto_web_order_info as i
  join public.encanto_orders as o on o.id = i.order_id
  where o.status = 'Pendiente'
    and i.created_at > now() - interval '1 day'
    and (public.encanto_norm_phone(i.phone) = v_phone or public.encanto_norm_email(i.email) = v_email);
  if v_recent >= 5 then
    raise exception 'Demasiados pedidos pendientes; llama al restaurante';
  end if;

  perform pg_advisory_xact_lock(hashtext('encanto_public_place_order'));

  v_id := 'WEB-' || lpad((
    coalesce((select max(substring(o.id from 5)::integer) from public.encanto_orders as o where o.id ~ '^WEB-[0-9]+$'), 0) + 1
  )::text, 4, '0');
  select coalesce(max(o.position), 0) + 1 into v_position from public.encanto_orders as o;

  -- Cliente: se reconoce por teléfono o correo; si no hay ficha, el pedido va sin ella.
  select f.client_id, f.first_name into v_known from public.encanto_public_find_client(v_phone, v_email) as f limit 1;
  v_client := v_known.client_id;
  v_first := v_known.first_name;

  insert into public.encanto_orders (id, position, location, service_type, time_label, service_date,
                                     client_id, client_name, status, source)
  values (v_id, v_position, case when p_delivery then 'Domicilio' else 'Recogida' end,
          case when p_delivery then 'A domicilio' else 'Para llevar' end, p_pickup_time,
          coalesce(p_menu_date, v_today),
          v_client, v_name, 'Pendiente', 'Web');

  insert into public.encanto_web_order_info (order_id, phone, email, notes, delivery_address,
                                             street, extra, postal_code, city)
  values (v_id, v_phone, lower(v_email), '', v_address,
          case when p_delivery then v_street else '' end, case when p_delivery then v_extra else '' end,
          case when p_delivery then v_postal else '' end, case when p_delivery then v_city else '' end);

  if p_menu_date is not null then
    -- Menu del dia: cada menu es una linea de cantidad 1 al precio fijo. Los platos elegidos
    -- tienen que ser del menu de esa fecha y no estar marcados como no disponibles.
    for v_menu in select value from jsonb_array_elements(p_menus) loop
      v_desc := '';
      foreach v_course in array array['first', 'second', 'dessert'] loop
        select coalesce(array_agg(o.name), '{}'::text[]) into v_opts
        from unnest(case v_course
                      when 'first' then array[v_day.first1, v_day.first2, v_day.first3]
                      when 'second' then array[v_day.second1, v_day.second2, v_day.second3]
                      else array[v_day.dessert1, v_day.dessert2, v_day.dessert3]
                    end) as o(name)
        where o.name <> ''
          and not exists (select 1 from public.encanto_unavailable_menu_items as u where u.name = o.name);
        v_pick := btrim(coalesce(v_menu->>v_course, ''));
        if cardinality(v_opts) = 0 then
          -- Ese plato no se ofrece ese dia: no se elige nada.
          if v_pick <> '' then
            raise exception 'Menú no disponible';
          end if;
          continue;
        end if;
        if not (v_pick = any (v_opts)) then
          raise exception 'Plato no disponible: %', v_pick;
        end if;
        v_desc := v_desc || case when v_desc = '' then '' else ' / ' end || v_pick;
      end loop;
      if v_desc = '' then
        raise exception 'Menú no disponible';
      end if;
      insert into public.encanto_order_items (order_id, position, product_id, name, quantity, unit_price, station, status)
      values (v_id, v_lines, null, 'Menú del día · ' || v_desc, 1, v_menu_price, 'Cocina', 'Pendiente');
      v_total := v_total + v_menu_price;
      v_lines := v_lines + 1;
    end loop;
  end if;

  for v_item in select value from jsonb_array_elements(case when p_menu_date is null then p_items else '[]'::jsonb end) loop
    v_qty := (v_item->>'quantity')::numeric;
    if v_qty is null or v_qty <> trunc(v_qty) or v_qty not between 1 and 20 then
      raise exception 'Cantidad no válida';
    end if;
    select * into v_prod from public.encanto_products as p where p.id = v_item->>'product_id' and p.active;
    if not found then
      raise exception 'Plato no disponible';
    end if;
    if exists (select 1 from public.encanto_unavailable_menu_items as u where u.name = v_prod.name) then
      raise exception 'Plato no disponible: %', v_prod.name;
    end if;
    insert into public.encanto_order_items (order_id, position, product_id, name, quantity, unit_price, station, status)
    values (v_id, v_lines, v_prod.id, v_prod.name, v_qty, v_prod.price, 'Cocina', 'Pendiente');
    if v_prod.price is null then
      v_unpriced := true;
    else
      v_total := v_total + v_prod.price * v_qty;
    end if;
    v_lines := v_lines + 1;
  end loop;

  if v_client is not null then
    perform public.encanto_fill_client(v_client, v_phone, v_email, null);
    if p_delivery then
      -- Solo se rellena si la ficha aun no tiene direccion: nunca se sobrescribe una existente.
      insert into public.encanto_client_addresses (client_id, street, extra, postal_code, city)
      values (v_client, v_street, v_extra, v_postal, v_city)
      on conflict on constraint encanto_client_addresses_pkey do nothing;
    end if;
  end if;

  return query select v_id, v_total, v_unpriced, v_client, v_first, v_client is not null;
end;
$$;

revoke all on function public.encanto_public_place_order(text, text, text, text, jsonb, boolean, text, text, text, text, date, jsonb) from public;
grant execute on function public.encanto_public_place_order(text, text, text, text, jsonb, boolean, text, text, text, text, date, jsonb) to anon;

-- ---------------------------------------------------------------------------------------
-- Datos de la ficha para rellenar el formulario de pedido.
--
-- Con un telefono o un correo que pertenezca a UNA ficha de cliente devuelve su nombre
-- completo, correo, telefono y direccion. RIESGO ASUMIDO EN LA DEMO: con un solo dato
-- cualquiera con la clave publica puede ver los datos de otra persona probando telefonos.
-- Con clientes reales hay que exigir dos datos que coincidan, o autenticacion, y limitar
-- intentos. Solo se devuelve si la coincidencia con ficha es unica.
-- ---------------------------------------------------------------------------------------
create or replace function public.encanto_public_client_profile(
  p_phone text default '',
  p_email text default ''
)
returns table (client_id text, full_name text, phone text, email text,
               street text, extra text, postal_code text, city text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_phone text := public.encanto_norm_phone(p_phone);
  v_email text := public.encanto_norm_email(p_email);
  v_count integer;
begin
  if length(v_phone) < 9 then v_phone := ''; end if;
  if position('@' in v_email) < 2 then v_email := ''; end if;
  if v_phone = '' and v_email = '' then
    return;
  end if;

  select count(*) into v_count
  from public.encanto_clients as c
  where (v_phone <> '' and public.encanto_norm_phone(c.phone) = v_phone)
     or (v_email <> '' and public.encanto_norm_email(c.email) = v_email);
  if v_count <> 1 then
    return;
  end if;

  return query
  select c.id, c.name, c.phone, c.email,
         coalesce(a.street, ''), coalesce(a.extra, ''), coalesce(a.postal_code, ''), coalesce(a.city, '')
  from public.encanto_clients as c
  left join public.encanto_client_addresses as a on a.client_id = c.id
  where (v_phone <> '' and public.encanto_norm_phone(c.phone) = v_phone)
     or (v_email <> '' and public.encanto_norm_email(c.email) = v_email);
end;
$$;

revoke all on function public.encanto_public_client_profile(text, text) from public;
grant execute on function public.encanto_public_client_profile(text, text) to anon;

-- ---------------------------------------------------------------------------------------
-- Pedidos de la web para la aplicacion de gestion.
--
-- La aplicacion usa la misma clave publica que la web y no tiene autenticacion, asi que esta
-- funcion devuelve el contacto y la direccion de entrega de los pedidos WEB-* a cualquiera
-- que tenga esa clave. RIESGO ASUMIDO EN LA DEMO, solo valido con datos ficticios. Con datos
-- reales hay que exigir autenticacion antes de exponer esto. Solo los de los ultimos 60 dias.
-- ---------------------------------------------------------------------------------------
create or replace function public.encanto_demo_web_orders()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'where', o.location,
    'type', o.service_type,
    'time', o.time_label,
    'date', o.service_date,
    'clientId', o.client_id,
    'clientName', o.client_name,
    'status', o.status,
    'source', o.source,
    'phone', i.phone,
    'email', i.email,
    'address', i.delivery_address,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', it.name, 'quantity', it.quantity, 'price', it.unit_price,
        'station', it.station, 'status', it.status
      ) order by it.position)
      from public.encanto_order_items as it
      where it.order_id = o.id
    ), '[]'::jsonb)
  ) order by o.position), '[]'::jsonb)
  from public.encanto_orders as o
  join public.encanto_web_order_info as i on i.order_id = o.id
  where o.id like 'WEB-%'
    and i.created_at > now() - interval '60 days';
$$;

revoke all on function public.encanto_demo_web_orders() from public;
grant execute on function public.encanto_demo_web_orders() to anon;
