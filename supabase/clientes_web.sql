-- Encanto del Norte · reconocimiento de clientes desde la web pública (demo).
--
-- Ejecutar DESPUÉS de setup.sql, en el SQL Editor de Supabase. Se puede repetir.
--
-- Qué añade:
--   1. encanto_public_find_client(p_phone, p_email): devuelve el id y el nombre de pila
--      de UN cliente que coincida por teléfono o correo. Nunca devuelve una lista ni
--      datos de contacto, y si hay 0 o varios coincidentes no devuelve nada, para que
--      la web no sirva de buscador de clientes.
--   2. encanto_contact_messages: mensajes del formulario de contacto. El público solo
--      puede INSERTAR; no puede leerlos ni modificarlos.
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
  phone_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  email_norm text := lower(btrim(coalesce(p_email, '')));
  found_count integer;
begin
  -- Un teléfono necesita al menos 9 cifras y un correo un "@": evita coincidencias
  -- por valores casi vacíos.
  if length(phone_digits) < 9 then
    phone_digits := '';
  end if;
  if position('@' in email_norm) < 2 then
    email_norm := '';
  end if;
  if phone_digits = '' and email_norm = '' then
    return;
  end if;

  select count(*) into found_count
  from public.encanto_clients as c
  where (phone_digits <> '' and right(regexp_replace(c.phone, '\D', '', 'g'), 9) = right(phone_digits, 9))
     or (email_norm <> '' and lower(btrim(c.email)) = email_norm);

  -- Solo se responde si la coincidencia es única.
  if found_count <> 1 then
    return;
  end if;

  return query
  select c.id, split_part(btrim(c.name), ' ', 1)
  from public.encanto_clients as c
  where (phone_digits <> '' and right(regexp_replace(c.phone, '\D', '', 'g'), 9) = right(phone_digits, 9))
     or (email_norm <> '' and lower(btrim(c.email)) = email_norm);
end;
$$;

revoke all on function public.encanto_public_find_client(text, text) from public;
grant execute on function public.encanto_public_find_client(text, text) to anon;
