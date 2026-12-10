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

create or replace function public.encanto_public_register_client(
  p_name text,
  p_phone text default '',
  p_email text default '',
  p_birth_date date default null,
  p_observations text default '',
  p_reservation_id text default null,
  p_link_contact boolean default false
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

revoke all on function public.encanto_public_register_client(text, text, text, date, text, text, boolean) from public;
grant execute on function public.encanto_public_register_client(text, text, text, date, text, text, boolean) to anon;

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
