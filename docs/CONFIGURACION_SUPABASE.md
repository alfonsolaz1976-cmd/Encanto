# Configuración de Supabase para la demo

> Esta guía es solo para la demo. Las políticas actuales permiten operaciones anónimas de lectura y escritura. No uses datos reales ni esta configuración en producción.

## Archivos de configuración

- `supabase/config.example.js`: plantilla que se puede guardar en Git.
- `supabase/config.local.js`: configuración local activa, excluida de Git.
- La aplicación carga `./supabase/config.local.js`; la web de `web_original/` carga `../supabase/config.local.js`.

La configuración necesita la URL del proyecto Supabase y la clave pública `publishable` o `anon`. No pongas claves `service_role`, contraseñas de base de datos ni tokens privados en archivos cliente.

Si `config.local.js` todavía no existe, copia la plantilla:

```bash
cp supabase/config.example.js supabase/config.local.js
```

Edita la copia local con los valores del proyecto. Si ya existe, no la sobrescribas: contiene la configuración de esta máquina.

## Crear otra base de demo

1. Crea un proyecto Supabase separado para pruebas.
2. Revisa `supabase/setup.sql` antes de ejecutarlo en el SQL Editor del proyecto.
3. Ejecuta el script para crear las tablas, las políticas demo y las funciones de carga/guardado.
4. Ejecuta después `supabase/clientes_web.sql`. Crea las tablas de los mensajes de contacto, de las direcciones de los clientes y de los datos de los pedidos web, y las funciones con las que la web reconoce a un cliente, lo registra, completa su ficha, rellena el formulario de pedido y crea el pedido (de carta o de menú del día), además de la que entrega los pedidos web a la aplicación de gestión. Sin él, el contacto y los pedidos no se guardan y la web no saluda por el nombre. Cada vez que cambies `setup.sql` o `clientes_web.sql`, ejecuta los dos en ese orden.
5. Configura `supabase/config.local.js` con la URL y la clave pública de ese proyecto.
6. Sirve el repositorio por HTTP y abre la aplicación. Si la función de carga no encuentra estado compartido, la aplicación inicializa el estado de demostración.

### Reconocer a un cliente desde la web

Al enviar una reserva o un mensaje de contacto, la web llama a `encanto_public_find_client` con el teléfono o el correo. Si coincide **un único** cliente, saluda por su nombre de pila y la reserva queda enlazada a su ficha. Si no hay coincidencia, o hay varias, no saluda por el nombre y todo se guarda igualmente. La reserva guarda el teléfono (obligatorio) y el correo (opcional) en columnas separadas, `phone` y `email`, y sigue rellenando `contact` con «teléfono · correo» porque la aplicación de gestión lo lee. Las reservas anteriores se reparten solas al ejecutar `clientes_web.sql`. Para evitar duplicados, del teléfono se eliminan todos los espacios en blanco antes de compararlo (`600 000 101` y `600000101` son el mismo), y el correo se compara en mayúsculas. La web guarda el teléfono ya sin espacios. Un prefijo distinto (`+34600000101` frente a `600000101`) cuenta como otro teléfono.

La función solo devuelve el id y el nombre de pila, nunca una lista, y la web no lee la tabla de clientes. Aun así, con la clave pública cualquiera puede comprobar si un teléfono o correo concreto es de un cliente. Con datos reales habría que limitar los intentos y no revelar el nombre hasta confirmar el contacto por otra vía.

### Pedidos para llevar desde la web

El botón «Hacer pedido» llama a `encanto_public_place_order`, que valida y calcula todo en el servidor (los precios salen de la carta, no del navegador) y crea un pedido `WEB-nnnn` en estado Pendiente, de tipo «Para llevar» o «A domicilio». Antes, al salir del teléfono o del correo, el formulario llama a `encanto_public_client_profile` para rellenar los campos vacíos con la ficha.

- **`encanto_client_addresses`**: la dirección de entrega de cada cliente. Va aparte de `encanto_clients` porque `encanto_demo_save_state` borra y reinserta esa tabla y la aplicación no conoce la dirección.
- **`encanto_web_order_info`**: el teléfono, el correo y la dirección de entrega de cada pedido (también desglosada en `street`, `extra`, `postal_code` y `city`, para poder pasarla a la ficha si el cliente se registra después de pedir). La lee la función `encanto_demo_web_orders()`, que es la que usa la aplicación de gestión para mostrar el contacto.
- Las dos tablas están cerradas al rol anónimo: solo las leen y escriben las funciones.
- **Si el cliente no tenía ficha** y se registra en el popup después de hacer el pedido, `encanto_public_register_client` copia la dirección del pedido a `encanto_client_addresses`, sin sobrescribir una que ya exista. La toma del pedido guardado en el servidor y solo si el pedido se acaba de enlazar a esa ficha.
- **Riesgo asumido en la demo:** `encanto_public_client_profile` devuelve el nombre completo, el correo y la dirección con un solo dato. Con clientes reales habría que exigir dos datos que coincidan, o autenticación, y limitar intentos.
- Si cambia la firma de una función, hay que borrar la anterior (`drop function`): en PostgreSQL otra firma crea otra función y las dos quedarían a la vez. `clientes_web.sql` ya lo hace.

### Menú del día en el pedido

`encanto_public_place_order` admite también `p_menu_date` y `p_menus` (una lista `[{first, second, dessert}]`, un elemento por menú). Con fecha, el pedido es de menús y se ignora la lista de platos de la carta. El servidor comprueba que la fecha esté entre hoy y 14 días, que exista menú ese día en `encanto_weekly_menu_days`, y que cada plato elegido sea de ese día y no figure en `encanto_unavailable_menu_items`. El precio fijo es la constante `v_menu_price` de la función (14,50 €), y no se acepta ninguno del navegador. Cada menú queda como una línea del pedido, con `product_id` nulo. La web lee `encanto_weekly_menu_days` con la clave pública, igual que la aplicación de gestión; no hace falta abrir ningún permiso nuevo.

Para que haya menús que pedir, hay que publicarlos: desde Cocina → «Menú semanal» en la aplicación, o insertando filas en `encanto_weekly_menu_days` (`week_start` es el lunes de esa semana). **Antes de guardar desde la aplicación hay que recargarla** si se han insertado filas por fuera: al guardar, `encanto_demo_save_state` borra y reescribe esa tabla con lo que la aplicación tiene en memoria.

### Pedidos web en la aplicación de gestión

`encanto_demo_web_orders()` devuelve, como JSON, los pedidos `WEB-*` de los últimos 60 días con su teléfono, correo, dirección de entrega y líneas. La aplicación la llama al abrirse y al volver a la pestaña, incorpora los pedidos que no conocía y a los que ya conocía solo les completa el contacto y la dirección, sin tocar el estado que les dio el personal. **Riesgo asumido en la demo:** la función es `security definer` y ejecutable por el rol anónimo, así que cualquiera con la clave pública puede leer el contacto y la dirección de esos pedidos. Con datos reales hay que exigir autenticación antes de exponerla. Si no se ha ejecutado `clientes_web.sql`, la aplicación sigue funcionando sin pedidos web y lo dice en la consola.

El script incluye una migración desde la antigua tabla `encanto_demo_state` y, tras migrar, elimina esa tabla. Antes de volver a ejecutar el SQL en una base con datos, revisa el script y realiza una copia de seguridad.

## Ejecutar la demo local

Desde la raíz del repositorio:

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000/index.html` para la aplicación operativa o `http://localhost:8000/web_original/` para la web pública. No se recomienda abrir los archivos con `file://`.

## Cómo se usa la base

- La aplicación operativa carga el estado compartido mediante `encanto_demo_load_state()` y persiste cambios mediante `encanto_demo_save_state(jsonb)`.
- La web pública consulta las tablas del catálogo y crea solicitudes en `encanto_reservations` con estado `Pendiente`.
- Los pedidos, las solicitudes de reserva y los cambios de operación se guardan en la base demo; no son pedidos ni reservas confirmados del restaurante.
- La columna `encanto_tables.state` es de tipo texto. El estado `Terminado` no necesita una migración SQL.

La persistencia del panel operativo reemplaza la instantánea completa dentro de una transacción. Antes de guardarla, la app incorpora las solicitudes que hayan llegado desde la web para que no se pierdan; al volver a la app, también consulta si hay solicitudes nuevas. No hay sincronización en tiempo real ni protección ante cambios simultáneos de otros datos operativos.

La escritura anónima del formulario es solo para la demo, cuyas políticas permiten acceso público amplio. No envíes datos personales reales ni uses estas políticas en producción.

## Comprobación y diagnóstico

- La aplicación debe indicar **Supabase conectado**.
- La web pública debe mostrar la carta o un mensaje explícito de error, no una carta estática alternativa.
- Si aparece **Modo local: falta configurar Supabase**, revisa que `config.local.js` exista, se cargue desde la ruta correcta y contenga ambos valores requeridos.
- Si aparece **Sin conexión a Supabase**, revisa URL, clave, disponibilidad del proyecto y que `setup.sql` se haya aplicado.
- No pegues claves privadas ni datos de clientes en incidencias, capturas o repositorios públicos.

## Situación de la base actual

La base activa de la demo fue comprobada el 10 de diciembre de 2026: las tablas de catálogo respondían y la función de carga devolvía un estado con la versión esperada. No es necesario volver a ejecutar `setup.sql` por el estado `Terminado`.
