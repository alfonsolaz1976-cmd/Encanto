-- Encanto demo: relational tables for the shared prototype state.
-- DEMO ONLY: anon users can read and modify this data. Never store real
-- customer or operational data while using these policies.

create table if not exists public.encanto_menu_categories (
  name text primary key,
  position integer not null,
  notice text
);

create table if not exists public.encanto_clients (
  id text primary key,
  position integer not null,
  name text not null,
  phone text not null default '',
  email text not null default '',
  birth_date date,
  observations text not null default ''
);

create table if not exists public.encanto_suppliers (
  id text primary key,
  position integer not null,
  name text not null,
  category text not null,
  contact text not null,
  phone text not null default '',
  email text not null default '',
  status text not null,
  last_order text not null default ''
);

create table if not exists public.encanto_products (
  id text primary key,
  position integer not null,
  name text not null,
  description text not null,
  price numeric(10, 2) check (price is null or price >= 0),
  category text not null references public.encanto_menu_categories(name)
    on update cascade on delete restrict,
  icon text not null default '',
  active boolean not null default true
);

create table if not exists public.encanto_tables (
  id text primary key,
  position integer not null,
  state text not null,
  people integer not null default 0 check (people >= 0)
);

create table if not exists public.encanto_orders (
  id text primary key,
  position integer not null,
  location text not null,
  service_type text not null,
  time_label text not null,
  service_date date,
  client_id text references public.encanto_clients(id) on delete set null,
  client_name text not null default '',
  status text not null,
  source text
);

create table if not exists public.encanto_order_items (
  order_id text not null references public.encanto_orders(id) on delete cascade,
  position integer not null,
  product_id text references public.encanto_products(id) on delete set null,
  name text not null,
  quantity numeric(10, 2) not null check (quantity > 0),
  unit_price numeric(10, 2) check (unit_price is null or unit_price >= 0),
  station text not null,
  status text not null,
  primary key (order_id, position)
);

create table if not exists public.encanto_reservations (
  id text primary key,
  position integer not null,
  client_id text references public.encanto_clients(id) on delete set null,
  name text not null,
  contact text not null,
  reservation_date date not null,
  reservation_time text not null,
  people integer not null check (people > 0),
  status text not null,
  notes text not null default ''
);

-- Teléfono y correo de la reserva por separado (la web los rellena; `contact` sigue siendo
-- lo que lee la aplicación de gestión). Las reservas anteriores se reparten en clientes_web.sql.
alter table public.encanto_reservations add column if not exists phone text not null default '';
alter table public.encanto_reservations add column if not exists email text not null default '';

create table if not exists public.encanto_purchase_needs (
  id text primary key,
  position integer not null,
  item text not null,
  quantity numeric(10, 2) not null check (quantity > 0),
  unit text not null,
  source text not null,
  detail text not null default '',
  status text not null,
  supplier_id text references public.encanto_suppliers(id) on delete set null,
  menu_item_name text,
  order_id text references public.encanto_orders(id) on delete set null
);

create table if not exists public.encanto_weekly_menu_days (
  week_start date not null,
  service_date date not null,
  first1 text not null default '',
  first2 text not null default '',
  first3 text not null default '',
  second1 text not null default '',
  second2 text not null default '',
  second3 text not null default '',
  dessert1 text not null default '',
  dessert2 text not null default '',
  dessert3 text not null default '',
  primary key (week_start, service_date)
);

create table if not exists public.encanto_unavailable_menu_items (
  name text primary key
);

create table if not exists public.encanto_demo_settings (
  id text primary key check (id = 'shared'),
  next_need_id integer not null,
  next_menu_id integer not null,
  next_client_id integer not null,
  link_app_url text not null default '',
  checkout_client_name text not null default ''
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'encanto_menu_categories',
    'encanto_clients',
    'encanto_suppliers',
    'encanto_products',
    'encanto_tables',
    'encanto_orders',
    'encanto_order_items',
    'encanto_reservations',
    'encanto_purchase_needs',
    'encanto_weekly_menu_days',
    'encanto_unavailable_menu_items',
    'encanto_demo_settings'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('grant select, insert, update, delete on public.%I to anon', table_name);
    execute format('drop policy if exists demo_anon_access on public.%I', table_name);
    execute format(
      'create policy demo_anon_access on public.%I for all to anon using (true) with check (true)',
      table_name
    );
  end loop;
end;
$$;

-- Criterios de normalización de teléfono y correo, en un solo sitio para que todas las
-- comparaciones coincidan (los usan save_state y clientes_web.sql). Son internas.
create or replace function public.encanto_norm_phone(p_value text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select translate(coalesce(p_value, ''), ' ' || chr(9) || chr(10) || chr(13) || chr(160), '');
$$;

create or replace function public.encanto_norm_email(p_value text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select upper(btrim(coalesce(p_value, '')));
$$;

-- Solo transforman un texto y no tocan datos. save_state se ejecuta con los permisos de quien
-- lo llama (security invoker), así que el rol anónimo tiene que poder usarlas; si no, el
-- guardado de la aplicación falla con "permission denied for function encanto_norm_phone".
revoke all on function public.encanto_norm_phone(text) from public;
revoke all on function public.encanto_norm_email(text) from public;
grant execute on function public.encanto_norm_phone(text) to anon;
grant execute on function public.encanto_norm_email(text) to anon;

create or replace function public.encanto_demo_save_state(p_state jsonb)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  order_record jsonb;
  item_record record;
  week_record record;
  day_record record;
begin
  if jsonb_typeof(p_state) <> 'object' or p_state->>'version' <> '1' then
    raise exception 'Unsupported Encanto demo state version';
  end if;

  if jsonb_typeof(p_state->'menuCategories') <> 'array'
    or jsonb_typeof(p_state->'menuCatalog') <> 'array'
    or jsonb_typeof(p_state->'orders') <> 'array'
    or jsonb_typeof(p_state->'tables') <> 'array'
    or jsonb_typeof(p_state->'reservations') <> 'array'
    or jsonb_typeof(p_state->'clients') <> 'array'
    or jsonb_typeof(p_state->'suppliers') <> 'array'
    or jsonb_typeof(p_state->'purchaseNeeds') <> 'array'
    or jsonb_typeof(p_state->'weeklyMenus') <> 'object'
    or jsonb_typeof(p_state->'unavailableMenuItems') <> 'array' then
    raise exception 'Encanto demo state is missing a required collection';
  end if;

  -- Las reservas y los pedidos de la web apuntan a fichas con client_id, y al borrar los
  -- clientes de la aplicación esa referencia pasaría a nula (on delete set null). Se guardan
  -- los enlaces y se devuelven cuando los clientes se han vuelto a insertar.
  create temp table if not exists _web_links (kind text, id text, client_id text) on commit drop;
  truncate _web_links;
  insert into _web_links (kind, id, client_id)
  select 'reservation', r.id, r.client_id from public.encanto_reservations as r
  where r.id like 'RSV-WEB-%' and r.client_id is not null
  union all
  select 'order', o.id, o.client_id from public.encanto_orders as o
  where o.id like 'WEB-%' and o.client_id is not null;

  delete from public.encanto_purchase_needs where true;
  -- Las reservas y fichas creadas desde la web pública (ids RSV-WEB-* y CLI-WEB-*) no
  -- vienen en el estado de la app y no se borran: así un guardado no las pierde.
  delete from public.encanto_reservations where id not like 'RSV-WEB-%';
  -- Los pedidos de la web pública (ids WEB-*) no vienen en el estado de la app: se conservan.
  delete from public.encanto_order_items where order_id not like 'WEB-%';
  delete from public.encanto_orders where id not like 'WEB-%';
  delete from public.encanto_weekly_menu_days where true;
  delete from public.encanto_unavailable_menu_items where true;
  delete from public.encanto_tables where true;
  delete from public.encanto_products where true;
  delete from public.encanto_suppliers where true;
  -- Las fichas se actualizan en su sitio en vez de borrarlas y reinsertarlas: borrar una ficha
  -- arrastra su direccion de entrega (on delete cascade) y deja sin enlace sus mensajes de
  -- contacto. Solo se borran las que la aplicacion ya no tiene.
  delete from public.encanto_clients as stored
  where stored.id not like 'CLI-WEB-%'
    and not exists (
      select 1 from jsonb_array_elements(p_state->'clients') as kept(value)
      where kept.value->>'id' = stored.id
    );
  delete from public.encanto_menu_categories where true;
  delete from public.encanto_demo_settings where true;

  insert into public.encanto_menu_categories (name, position, notice)
  select category.name, category.position::integer,
    p_state->'menuCategoryNotices'->>category.name
  from jsonb_array_elements_text(p_state->'menuCategories')
    with ordinality as category(name, position);

  insert into public.encanto_clients (
    id, position, name, phone, email, birth_date, observations
  )
  select client.value->>'id', client.position::integer, client.value->>'name',
    coalesce(client.value->>'phone', ''), coalesce(client.value->>'email', ''),
    nullif(client.value->>'birthDate', '')::date,
    coalesce(client.value->>'observations', '')
  from jsonb_array_elements(p_state->'clients')
    with ordinality as client(value, position)
  where client.value->>'id' not like 'CLI-WEB-%'
  on conflict (id) do update
  set position = excluded.position, name = excluded.name, phone = excluded.phone,
      email = excluded.email, birth_date = excluded.birth_date,
      observations = excluded.observations;

  -- Fichas creadas desde la web (CLI-WEB-*): se conservan y de la aplicacion se toman las
  -- ediciones del personal. Un campo vacio en el estado NO borra el que ya hay: la web rellena
  -- huecos de la ficha y una copia antigua de la aplicacion los dejaria en blanco al guardar.
  update public.encanto_clients as stored
  set name = coalesce(nullif(client.value->>'name', ''), stored.name),
      phone = coalesce(nullif(client.value->>'phone', ''), stored.phone),
      email = coalesce(nullif(client.value->>'email', ''), stored.email),
      birth_date = coalesce(nullif(client.value->>'birthDate', '')::date, stored.birth_date),
      observations = coalesce(nullif(client.value->>'observations', ''), stored.observations)
  from jsonb_array_elements(p_state->'clients') as client(value)
  where stored.id = client.value->>'id' and stored.id like 'CLI-WEB-%';

  insert into public.encanto_suppliers (
    id, position, name, category, contact, phone, email, status, last_order
  )
  select supplier.value->>'id', supplier.position::integer,
    supplier.value->>'name', supplier.value->>'category',
    coalesce(supplier.value->>'contact', ''),
    coalesce(supplier.value->>'phone', ''), coalesce(supplier.value->>'email', ''),
    supplier.value->>'status', coalesce(supplier.value->>'lastOrder', '')
  from jsonb_array_elements(p_state->'suppliers')
    with ordinality as supplier(value, position);

  insert into public.encanto_products (
    id, position, name, description, price, category, icon, active
  )
  select product.value->>'id', product.position::integer,
    product.value->>'name', product.value->>'description',
    nullif(product.value->>'price', '')::numeric, product.value->>'category',
    coalesce(product.value->>'icon', ''), coalesce((product.value->>'active')::boolean, true)
  from jsonb_array_elements(p_state->'menuCatalog')
    with ordinality as product(value, position);

  insert into public.encanto_tables (id, position, state, people)
  select table_record.value->>'id', table_record.position::integer,
    table_record.value->>'state', coalesce((table_record.value->>'people')::integer, 0)
  from jsonb_array_elements(p_state->'tables')
    with ordinality as table_record(value, position);

  insert into public.encanto_orders (
    id, position, location, service_type, time_label, service_date,
    client_id, client_name, status, source
  )
  select order_data.value->>'id', order_data.position::integer,
    order_data.value->>'where', order_data.value->>'type',
    coalesce(order_data.value->>'time', ''),
    nullif(order_data.value->>'date', '')::date,
    nullif(order_data.value->>'clientId', ''),
    coalesce(order_data.value->>'clientName', ''),
    order_data.value->>'status', order_data.value->>'source'
  from jsonb_array_elements(p_state->'orders')
    with ordinality as order_data(value, position)
  where order_data.value->>'id' not like 'WEB-%';

  for order_record in
    select value from jsonb_array_elements(p_state->'orders')
    where value->>'id' not like 'WEB-%'
  loop
    if jsonb_typeof(order_record->'items') <> 'array' then
      raise exception 'Order % must contain an items array', order_record->>'id';
    end if;

    for item_record in
      select value, ordinality
      from jsonb_array_elements(order_record->'items') with ordinality
    loop
      insert into public.encanto_order_items (
        order_id, position, product_id, name, quantity, unit_price, station, status
      )
      values (
        order_record->>'id',
        (item_record.ordinality - 1)::integer,
        (select product.id from public.encanto_products as product
          where product.name = item_record.value->>'name' limit 1),
        item_record.value->>'name',
        (item_record.value->>'quantity')::numeric,
        nullif(item_record.value->>'price', '')::numeric,
        coalesce(item_record.value->>'station', ''),
        coalesce(item_record.value->>'status', '')
      );
    end loop;
  end loop;

  -- phone y email se derivan de `contact` (la app solo conoce ese campo): una "@" indica
  -- un correo y, si no, un teléfono sin espacios.
  insert into public.encanto_reservations (
    id, position, client_id, name, contact, phone, email, reservation_date, reservation_time,
    people, status, notes
  )
  select reservation.value->>'id', reservation.position::integer,
    nullif(reservation.value->>'clientId', ''), reservation.value->>'name',
    reservation.value->>'contact',
    case when position('@' in coalesce(reservation.value->>'contact', '')) = 0
      then public.encanto_norm_phone(reservation.value->>'contact') else '' end,
    case when position('@' in coalesce(reservation.value->>'contact', '')) > 0
      then btrim(reservation.value->>'contact') else '' end,
    (reservation.value->>'date')::date,
    reservation.value->>'time', (reservation.value->>'people')::integer,
    reservation.value->>'status', coalesce(reservation.value->>'notes', '')
  from jsonb_array_elements(p_state->'reservations')
    with ordinality as reservation(value, position)
  where reservation.value->>'id' not like 'RSV-WEB-%';

  -- Las reservas web se conservan; de la app solo se toma lo que allí se puede cambiar
  -- (el estado de la reserva y las notas), para no perder una confirmación o cancelación.
  update public.encanto_reservations as stored
  set status = reservation.value->>'status',
      notes = coalesce(reservation.value->>'notes', '')
  from jsonb_array_elements(p_state->'reservations') as reservation(value)
  where stored.id = reservation.value->>'id'
    and stored.id like 'RSV-WEB-%'
    and reservation.value->>'status' in ('Pendiente', 'Confirmada', 'Cancelada');

  -- Pedidos de la web: se conservan; de la app solo se toma el estado del pedido y el de
  -- cada línea (aceptar, preparar, entregar), para no perder lo que haga la cocina.
  update public.encanto_orders as stored
  set status = order_data.value->>'status'
  from jsonb_array_elements(p_state->'orders') as order_data(value)
  where stored.id = order_data.value->>'id' and stored.id like 'WEB-%'
    and coalesce(order_data.value->>'status', '') <> '';

  update public.encanto_order_items as stored
  set status = coalesce(item.value->>'status', stored.status)
  from jsonb_array_elements(p_state->'orders') as order_data(value),
       jsonb_array_elements(order_data.value->'items') with ordinality as item(value, ord)
  where stored.order_id = order_data.value->>'id' and stored.order_id like 'WEB-%'
    and stored.position = (item.ord - 1)::integer;

  update public.encanto_reservations as r
  set client_id = l.client_id
  from _web_links as l
  where l.kind = 'reservation' and l.id = r.id
    and exists (select 1 from public.encanto_clients as c where c.id = l.client_id);

  update public.encanto_orders as o
  set client_id = l.client_id
  from _web_links as l
  where l.kind = 'order' and l.id = o.id
    and exists (select 1 from public.encanto_clients as c where c.id = l.client_id);

  -- Orden de las listas. La aplicacion vuelve a numerar sus filas desde 1 y las de la web
  -- (WEB-*, RSV-WEB-*, CLI-WEB-*) conservan la posicion que tenian, asi que dos filas podian
  -- quedar con la misma y el orden entre ellas dependia del azar. Se renumeran todas de forma
  -- contigua: primero las de la aplicacion, en el orden que ella les da, y detras las de la
  -- web, en el orden en que llegaron. Solo cambia `position`; ningun otro dato se toca.
  update public.encanto_orders as o
  set position = ranked.nueva
  from (
    select id, row_number() over (
      order by (id like 'WEB-%'), position, id
    ) as nueva
    from public.encanto_orders
  ) as ranked
  where o.id = ranked.id and o.position is distinct from ranked.nueva;

  update public.encanto_reservations as r
  set position = ranked.nueva
  from (
    select id, row_number() over (
      order by (id like 'RSV-WEB-%'), position, id
    ) as nueva
    from public.encanto_reservations
  ) as ranked
  where r.id = ranked.id and r.position is distinct from ranked.nueva;

  update public.encanto_clients as c
  set position = ranked.nueva
  from (
    select id, row_number() over (
      order by (id like 'CLI-WEB-%'), position, id
    ) as nueva
    from public.encanto_clients
  ) as ranked
  where c.id = ranked.id and c.position is distinct from ranked.nueva;

  insert into public.encanto_purchase_needs (
    id, position, item, quantity, unit, source, detail, status,
    supplier_id, menu_item_name, order_id
  )
  select need.value->>'id', need.position::integer, need.value->>'item',
    (need.value->>'quantity')::numeric, need.value->>'unit',
    need.value->>'source', coalesce(need.value->>'detail', ''),
    need.value->>'status', nullif(need.value->>'supplierId', ''),
    need.value->>'menuItemName', nullif(need.value->>'orderId', '')
  from jsonb_array_elements(p_state->'purchaseNeeds')
    with ordinality as need(value, position);

  for week_record in
    select key, value from jsonb_each(p_state->'weeklyMenus')
  loop
    for day_record in
      select key, value from jsonb_each(week_record.value)
    loop
      insert into public.encanto_weekly_menu_days (
        week_start, service_date, first1, first2, first3,
        second1, second2, second3, dessert1, dessert2, dessert3
      )
      values (
        week_record.key::date, day_record.key::date,
        coalesce(day_record.value->>'first1', ''),
        coalesce(day_record.value->>'first2', ''),
        coalesce(day_record.value->>'first3', ''),
        coalesce(day_record.value->>'second1', ''),
        coalesce(day_record.value->>'second2', ''),
        coalesce(day_record.value->>'second3', ''),
        coalesce(day_record.value->>'dessert1', ''),
        coalesce(day_record.value->>'dessert2', ''),
        coalesce(day_record.value->>'dessert3', '')
      );
    end loop;
  end loop;

  insert into public.encanto_unavailable_menu_items (name)
  select item.value from jsonb_array_elements_text(p_state->'unavailableMenuItems')
    as item(value);

  insert into public.encanto_demo_settings (
    id, next_need_id, next_menu_id, next_client_id, link_app_url, checkout_client_name
  )
  values (
    'shared', (p_state->>'nextNeedId')::integer,
    (p_state->>'nextMenuId')::integer, (p_state->>'nextClientId')::integer,
    coalesce(p_state->>'linkAppUrl', ''),
    coalesce(p_state->>'checkoutClientName', '')
  );
end;
$$;

create or replace function public.encanto_demo_load_state()
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  state jsonb;
begin
  if not exists (
    select 1 from public.encanto_demo_settings where id = 'shared'
  ) then
    return null;
  end if;

  select jsonb_build_object(
    'version', 1,
    'menuCategories', coalesce((
      select jsonb_agg(category.name order by category.position)
      from public.encanto_menu_categories as category
    ), '[]'::jsonb),
    'menuCategoryNotices', coalesce((
      select jsonb_object_agg(category.name, category.notice)
      from public.encanto_menu_categories as category
      where category.notice is not null
    ), '{}'::jsonb),
    'menuCatalog', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', product.id, 'icon', product.icon, 'name', product.name,
        'description', product.description, 'price', product.price,
        'category', product.category, 'active', product.active
      ) order by product.position)
      from public.encanto_products as product
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', order_record.id, 'where', order_record.location,
        'type', order_record.service_type, 'time', order_record.time_label,
        'date', order_record.service_date, 'clientId', order_record.client_id,
        'clientName', order_record.client_name, 'status', order_record.status,
        'source', order_record.source,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', item.name, 'quantity', item.quantity,
            'price', item.unit_price, 'station', item.station, 'status', item.status
          ) order by item.position)
          from public.encanto_order_items as item
          where item.order_id = order_record.id
        ), '[]'::jsonb)
      ) order by order_record.position)
      from public.encanto_orders as order_record
    ), '[]'::jsonb),
    'tables', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', restaurant_table.id, 'state', restaurant_table.state,
        'people', restaurant_table.people
      ) order by restaurant_table.position)
      from public.encanto_tables as restaurant_table
    ), '[]'::jsonb),
    'reservations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', reservation.id, 'clientId', reservation.client_id,
        'name', reservation.name, 'contact', reservation.contact,
        'date', reservation.reservation_date, 'time', reservation.reservation_time,
        'people', reservation.people, 'status', reservation.status,
        'notes', reservation.notes
      ) order by reservation.position)
      from public.encanto_reservations as reservation
    ), '[]'::jsonb),
    'clients', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', client.id, 'name', client.name, 'phone', client.phone,
        'email', client.email, 'birthDate', client.birth_date,
        'observations', client.observations
      ) order by client.position)
      from public.encanto_clients as client
    ), '[]'::jsonb),
    'suppliers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', supplier.id, 'name', supplier.name, 'category', supplier.category,
        'contact', supplier.contact, 'phone', supplier.phone,
        'email', supplier.email, 'status', supplier.status,
        'lastOrder', supplier.last_order
      ) order by supplier.position)
      from public.encanto_suppliers as supplier
    ), '[]'::jsonb),
    'purchaseNeeds', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', need.id, 'item', need.item, 'quantity', need.quantity,
        'unit', need.unit, 'source', need.source, 'detail', need.detail,
        'status', need.status, 'supplierId', need.supplier_id,
        'menuItemName', need.menu_item_name, 'orderId', need.order_id
      ) order by need.position)
      from public.encanto_purchase_needs as need
    ), '[]'::jsonb),
    'weeklyMenus', coalesce((
      select jsonb_object_agg(menu.week_start, menu.days)
      from (
        select day.week_start::text as week_start,
          jsonb_object_agg(day.service_date::text, jsonb_build_object(
            'first1', day.first1, 'first2', day.first2, 'first3', day.first3,
            'second1', day.second1, 'second2', day.second2, 'second3', day.second3,
            'dessert1', day.dessert1, 'dessert2', day.dessert2, 'dessert3', day.dessert3
          ) order by day.service_date) as days
        from public.encanto_weekly_menu_days as day
        group by day.week_start
      ) as menu
    ), '{}'::jsonb),
    'unavailableMenuItems', coalesce((
      select jsonb_agg(item.name order by item.name)
      from public.encanto_unavailable_menu_items as item
    ), '[]'::jsonb),
    'nextNeedId', settings.next_need_id,
    'nextMenuId', settings.next_menu_id,
    'nextClientId', settings.next_client_id,
    'linkAppUrl', settings.link_app_url,
    'checkoutClientName', settings.checkout_client_name
  )
  into state
  from public.encanto_demo_settings as settings
  where settings.id = 'shared';

  return state;
end;
$$;

revoke all on function public.encanto_demo_save_state(jsonb) from public;
revoke all on function public.encanto_demo_load_state() from public;
grant execute on function public.encanto_demo_save_state(jsonb) to anon;
grant execute on function public.encanto_demo_load_state() to anon;

do $$
declare
  legacy_state jsonb;
begin
  if to_regclass('public.encanto_demo_state') is not null then
    execute 'select data from public.encanto_demo_state where id = $1'
      into legacy_state using 'encanto-demo';

    if legacy_state is not null
      and legacy_state <> '{}'::jsonb
      and legacy_state->>'version' is distinct from '1' then
      raise exception 'Cannot migrate the existing Encanto state: unsupported version';
    end if;

    if legacy_state->>'version' = '1'
      and not exists (
        select 1 from public.encanto_demo_settings where id = 'shared'
      ) then
      perform public.encanto_demo_save_state(legacy_state);
    end if;

    execute 'drop table public.encanto_demo_state';
  end if;
end;
$$;
