# Encanto — Arquitectura actual y objetivo

## 1. Alcance

Encanto es actualmente un prototipo estático para un único restaurante. Esta documentación separa la arquitectura que existe en el repositorio de las capacidades que se habían planteado para una futura versión. Las funciones de producción enumeradas como pendientes no están implementadas.

## 2. Componentes actuales

### Aplicación operativa

- Punto de entrada: `index.html`.
- HTML, CSS y JavaScript se mantienen en un único archivo, sin framework ni proceso de build.
- Incluye los perfiles Cliente, Mesa, Barra, Cocina y Administración. La selección de perfil solo cambia la pantalla visible; no autentica al usuario ni impone permisos.
- La librería `supabase-js` v2 se carga desde un CDN.

### Web pública

- Archivos: `web_original/index.html`, `styles.css`, `script.js`, `translations.js` y `reservas.html`.
- Sitio estático responsive con portada, sección informativa, carta y contacto.
- Español, Inglés y Francés se aplican en el navegador; la preferencia de idioma se guarda en `localStorage`.
- La carta pública consulta directamente las tablas de categorías, productos y productos no disponibles.
- `reservas.html` inserta solicitudes en `encanto_reservations` con estado `Pendiente`. Administración las consulta desde el estado compartido; al cambiar de pestaña o guardar, la app incorpora las nuevas reservas antes de persistir su instantánea.
- El formulario de contacto guarda el mensaje en `encanto_contact_messages` (el público solo puede insertar); no envía email ni avisa al restaurante.
- «Hacer pedido» abre un formulario modal que crea un pedido `WEB-nnnn` a través de la función `encanto_public_place_order`. El cliente elige entre la carta y el menú del día; en los dos casos el servidor valida y fija los precios.
- Al reservar, contactar o pedir, la web llama a funciones del servidor para reconocer al cliente por teléfono o correo, completar su ficha y, si no la tiene, ofrecerle registrarse. La web no lee nunca la tabla de clientes.
- Las imágenes de la web están copiadas en `web_original/img/`.

### Supabase de demostración

- La configuración cliente se carga desde `supabase/config.local.js`; ese archivo está excluido de Git.
- El esquema relacional está definido en `supabase/setup.sql`; los clientes de la web, las direcciones, los datos de los pedidos y los mensajes, y sus funciones, en `supabase/clientes_web.sql`.
- La aplicación operativa carga y guarda el estado compartido mediante las funciones `encanto_demo_load_state()` y `encanto_demo_save_state(jsonb)`. Los pedidos `WEB-*`, las reservas `RSV-WEB-*` y las fichas `CLI-WEB-*` no vienen en ese estado y `save_state` los conserva.
- Los pedidos web con su contacto y su dirección llegan a la aplicación por separado, con `encanto_demo_web_orders()`, al abrirse y al volver a la pestaña.
- La web pública consulta el catálogo y los menús del día, y crea solicitudes de reserva, mensajes y pedidos a través de funciones. Las políticas actuales de la base demo permiten acceso anónimo; no usar información personal real ni aplicar esta configuración a producción.

## 3. Datos y persistencia

Las tablas de `setup.sql` abarcan categorías y productos, clientes, mesas, pedidos y líneas, reservas, proveedores, necesidades de compra, menús semanales, productos no disponibles y ajustes de la demo.

La aplicación de gestión mantiene un estado común en el navegador y lo guarda como una instantánea mediante una función transaccional que reemplaza el contenido de las tablas. La transacción evita escrituras parciales, pero no resuelve conflictos entre sesiones: si dos sesiones guardan cambios al mismo tiempo, una puede sobrescribir los de la otra. No hay suscripciones en tiempo real.

La web pública lee las tablas `encanto_menu_categories`, `encanto_products`, `encanto_unavailable_menu_items` y, para el menú del día, `encanto_weekly_menu_days`. El precio y la disponibilidad que muestra dependen de esos datos.

Las tablas `encanto_client_addresses`, `encanto_web_order_info` y `encanto_contact_messages` están cerradas al rol anónimo: solo las funciones de `clientes_web.sql` (`security definer`) las leen y escriben. Una de ellas, `encanto_demo_web_orders()`, entrega el contacto de los pedidos a quien tenga la clave pública, y es un riesgo asumido solo para la demo.

## 4. Flujos operativos implementados

- Las líneas de pedido se asignan a Cocina o Barra y mantienen estados individuales.
- Los pedidos de demostración pueden aparecer en las vistas de Cliente, Mesa, Barra, Cocina y Administración.
- Las necesidades pueden introducirse manualmente o generarse al rechazar un plato desde Cocina, si existe un proveedor activo.
- Una mesa pasa a `Terminado` cuando todas sus líneas activas asignadas a Cocina están en `Listo`. Las líneas `Entregado` y `Rechazado` no se consideran activas para ese cálculo. Al añadir un nuevo plato desde Mesa, la comanda queda pendiente y la mesa vuelve a `Ocupada`.
- El estado de la mesa se guarda en la columna de texto `encanto_tables.state`; no requiere una migración de esquema.

## 5. Acceso y límites de seguridad

- La selección de perfil es una simulación, no autenticación.
- No existen cuentas de personal, control de roles en el servidor ni registro de auditoría.
- `setup.sql` habilita políticas de demo que conceden lectura y escritura al rol anónimo (`anon`) en las tablas compartidas y permiten ejecutar las funciones de persistencia.
- La clave `publishable`/`anon` está diseñada para uso en cliente, pero las políticas abiertas hacen que la base no sea segura para datos reales.
- No hay integración de pagos, envío real de pedidos, confirmación de reservas, impresión de comandas ni gestión de inventario físico.

No se debe desplegar esta configuración para operar el restaurante. La producción requiere un proyecto Supabase separado, autenticación, permisos aplicados en servidor, políticas RLS restrictivas, flujos públicos limitados y copias de seguridad.

## 6. Evolución pendiente

La arquitectura prevista para producción deberá sustituir la selección de perfil y la instantánea compartida por autenticación y operaciones autorizadas por rol. También deberá definir cómo se sincronizan los cambios concurrentes, cómo se reciben pedidos y reservas públicas, y qué servicios externos se usarán para pagos, notificaciones e impresión.
