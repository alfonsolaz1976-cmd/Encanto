# Estado del proyecto

**Actualizado:** 10 de diciembre de 2026

**Entorno activo:** demo local conectada a Supabase

**Producción:** aplazada

## Resumen

Encanto dispone de una aplicación de gestión, una web pública y una base Supabase de demostración. La funcionalidad principal de navegación, carta y flujos operativos está implementada como prototipo. No hay autenticación ni seguridad suficiente para operar con información real.

## Entregado

- Aplicación operativa por perfiles simulados: Cliente, Mesa, Barra, Cocina y Administración.
- Plano de 12 mesas, comandas y estados de líneas separados por estación.
- Transición automática de mesa a `Terminado` cuando todos sus platos activos de Cocina están listos; la mesa vuelve a `Ocupada` al añadir un nuevo plato pendiente desde Mesa.
- Gestión de catálogo, reservas, clientes, proveedores y necesidades en el estado de demostración.
- Planificación de menú semanal de Cocina.
- Web pública con carta conectada a Supabase, idiomas Español/Inglés/Francés y página de reservas enlazada con la aplicación.
- Identidad visual de la web pública alineada con <https://encantodelnorte.es/>: paleta naranja `#f67201` y negra, tipografías Playfair Display (títulos) y Plus Jakarta Sans (texto), logo y favicon, portada, «Sobre nosotros», cuatro categorías con foto (Carnes, Entrantes, Postres, Hamburguesas), cuatro características con icono, bloque «Reserva tu mesa» y pie con dirección, horario, teléfono, enlaces legales y un enlace «Volver arriba». Los textos nuevos están en los tres idiomas.
- Las imágenes de esa web (logo, fotos de platos, iconos y fondos) están copiadas en `web_original/img/`. Se descargaron con el visto bueno de la persona responsable, que confirmó el 10 de diciembre de 2026 que puede usarlas.
- La carpeta de la web pública se llama `web_original` (antes `web_originao`, por un error de nombre).
- Esquema Supabase en `supabase/setup.sql` y plantilla de configuración en `supabase/config.example.js`.
- Reconocimiento de clientes en la web pública, al enviar una reserva o un mensaje de contacto. La función `encanto_public_find_client` busca por teléfono y por correo y devuelve solo el nombre de pila (y el id si hay ficha), nunca una lista. Busca, por este orden: una ficha de cliente (solo si es única), la reserva web más reciente con ese contacto y el mensaje de contacto más reciente. El teléfono se compara sin ningún espacio y el correo en mayúsculas, para evitar duplicados.
- El saludo es un diálogo modal accesible (`<dialog>`: foco atrapado, `Esc` para cerrar, foco devuelto al botón de envío):
  - **Con ficha:** «¡Hola de nuevo, …!» y la reserva queda enlazada a su ficha (`client_id`).
  - **Sin ficha:** «Tu reserva ya está guardada» y la oferta de registrarse para conocerle mejor, con cumpleaños y observaciones opcionales. Si acepta, se crea la ficha `CLI-WEB-nnnn` y se enlaza la reserva o el mensaje.
  - Los textos están en español, inglés y francés, y ninguno habla de confirmar la reserva.
- En la reserva, el teléfono (obligatorio) y el correo (opcional) van en casillas y columnas separadas, `phone` y `email`. La columna `contact` se sigue rellenando con «teléfono · correo» porque la aplicación de gestión la lee. Las reservas anteriores se repartieron solas al ejecutar `clientes_web.sql`.
- Al reconocer a un cliente con ficha, la web completa en ella los datos que faltan y acaba de escribir, y se lo dice en el popup («hemos añadido tu correo electrónico a tu ficha»). Solo rellena huecos: un dato que la ficha ya tiene no se sobrescribe, tampoco se usa un contacto que ya sea de otra ficha ni se cambia el nombre. La ficha se toma de la propia reserva web y no del navegador. Registrarse sobre una ficha existente también la completa.
- El formulario de contacto guarda los mensajes en la tabla `encanto_contact_messages`, donde el público solo puede insertar (no leer ni borrar).
- `encanto_demo_save_state` conserva las fichas `CLI-WEB-*` y las reservas `RSV-WEB-*` creadas desde la web (de la app solo toma el estado y las notas de estas reservas) y deriva `phone` y `email` de `contact` en las reservas de la app. Sin ese cambio, un guardado de la aplicación habría borrado lo creado desde la web. También guarda y devuelve los enlaces de reservas y pedidos web a fichas de la aplicación (`CLI-001`…), que se perdían al borrar y reinsertar los clientes.
- **Pedido para llevar desde la web.** En «Comidas para llevar», junto al botón del teléfono, hay un botón «Hacer pedido» que abre un formulario modal accesible:
  - **Identificación:** nombre, teléfono y correo, obligatorios. No hay contraseña ni código: es identificación, no autenticación.
  - **Autorrelleno:** al salir del teléfono o del correo, si pertenece a una ficha se cargan nombre, teléfono, correo y dirección. Solo rellena campos vacíos y no pisa lo que la persona ya haya escrito. Lo resuelve `encanto_public_client_profile`.
  - **Carta o menú del día:** un selector al principio de «Platos» (no se pueden mezclar en un mismo pedido).
    - **Carta:** los platos de la carta de Supabase con cantidad de 0 a 20 y total. Un plato «Consultar» se pide sin sumar al total y se avisa.
    - **Menú del día:** el cliente elige el día entre los que tienen menú publicado (de hoy a 14 días), cuántos menús quiere y, para cada uno, un primero, un segundo y un postre de ese día. Precio fijo de **14,50 €** por menú. Si no hay ningún día publicado, la opción queda desactivada con un aviso. El menú sale de la tabla `encanto_weekly_menu_days`, la misma que rellena Cocina en «Menú semanal».
  - **Recoger o llevar a casa:** al recoger se elige la hora (cada 15 minutos, desde 30 minutos después de ahora). A casa muestra calle y número, piso o puerta (opcional), código postal de 5 cifras y localidad. La dirección que ya tenga la ficha se rellena sola.
  - **Resultado:** el pedido nace «Pendiente», de tipo «Para llevar» y ubicación «Recogida» o «A domicilio» y «Domicilio», con id `WEB-nnnn`, y el restaurante lo acepta desde la aplicación. El diálogo dice «recibido», no «confirmado», saluda si hay ficha u ofrece registrarse si no, y registrarse enlaza el pedido a la ficha.
  - **El servidor valida todo** (`encanto_public_place_order`): los precios salen de la carta y no del navegador, solo se admiten platos activos y disponibles, 1 a 20 por línea, 1 a 30 líneas, hora y dirección válidas, y hasta 5 pedidos pendientes al día por teléfono o correo. Todo va a la estación Cocina, porque la carta no tiene bebidas. En un pedido de menú, valida que la fecha esté entre hoy y 14 días y tenga menú, que cada plato sea de ese día y no esté marcado como no disponible, y aplica él el precio fijo. Cada menú es una línea del pedido, «Menú del día · primero / segundo / postre», con la fecha elegida como fecha de servicio.
  - **Dónde se guardan los datos:** la dirección de las fichas en `encanto_client_addresses`, y el teléfono, correo y dirección de entrega de cada pedido en `encanto_web_order_info` (la dirección también desglosada en calle, piso, código postal y localidad). Las dos tablas están cerradas al rol anónimo: solo las leen y escriben las funciones. Una dirección que la ficha ya tiene nunca se sobrescribe.
  - **Dirección y registro posterior:** si el cliente no tenía ficha y se registra después en el popup, la dirección del pedido a domicilio pasa a la ficha nueva (la toma `encanto_public_register_client` del pedido guardado en el servidor, no del navegador). Antes se perdía. Los pedidos hechos antes de este arreglo no recuperan la dirección.
  - Los textos están en español, inglés y francés. Las notas se quitaron del formulario.
- **Pedidos web en la aplicación de gestión.** La función `encanto_demo_web_orders()` devuelve los pedidos `WEB-*` de los últimos 60 días con teléfono, correo y dirección de entrega. La aplicación los incorpora al abrirse y al volver a la pestaña, avisa de los nuevos y los marca «Web» con el contacto y la dirección, en la tabla de pedidos y en los tickets de Cocina. Un pedido que ya estaba conserva el estado que le dio el personal. También se corrigió `nextOrderId`, que daba `#NaN` en cuanto existía un pedido `WEB-nnnn`.
- **Menús de diciembre de 2026.** Se cargaron 16 días laborables (del 10 al 31 de diciembre) en `encanto_weekly_menu_days`, con platos reales de la carta y postres genéricos, porque la carta no tiene postres. Se escribieron directamente en la base con un script temporal y no están en el repositorio.

## Límites conocidos

- La selección de perfil no inicia sesión ni impone permisos.
- Las políticas actuales conceden lectura y escritura a usuarios anónimos.
- Los pedidos y reservas son registros de demostración; no inician operaciones reales.
- No hay pagos, email, WhatsApp automático, control de aforo, inventario físico, impresoras ni notificaciones en tiempo real.
- La aplicación guarda una instantánea completa. Dos sesiones pueden sobrescribirse entre sí.
- Los mensajes del formulario de contacto se guardan en Supabase pero no llegan por email ni avisan al restaurante: solo se ven en la tabla `encanto_contact_messages`, y la aplicación de gestión no los muestra.
- Con la clave pública, cualquiera puede comprobar si un teléfono o correo concreto es de un cliente o ha reservado antes, y ver su nombre de pila. También puede crear fichas y borrar clientes (la política de demo concede escritura anónima). Es aceptable en la demo; con datos reales habría que limitar intentos, no revelar el nombre hasta confirmar el contacto por otra vía y quitar la escritura anónima.
- **El autorrelleno del pedido devuelve datos personales con un solo dato** (nombre completo, correo y dirección) a cualquiera con la clave pública que escriba el teléfono o el correo de una ficha. Es un riesgo asumido para la demo, con datos ficticios, y no es aceptable con clientes reales: habría que exigir dos datos que coincidan o autenticación, y limitar intentos.
- **La aplicación de gestión muestra el contacto y la dirección de los pedidos web con la misma clave pública**, así que `encanto_demo_web_orders()` los devuelve a cualquiera que la tenga (últimos 60 días). Es un riesgo elegido para la demo, solo válido con datos ficticios. Con datos reales hay que exigir autenticación antes de exponerlos. Los mensajes de contacto y las fichas web siguen sin mostrarse en la aplicación.
- Una dirección que la ficha ya tiene no se actualiza si el cliente escribe otra en un pedido: la nueva solo queda en el pedido. No hay cobro, ni zonas ni costes de reparto, y el pedido no comprueba el horario del restaurante.
- **El precio del menú del día está en dos sitios:** `DAILY_MENU_PRICE` en `web_original/script.js` (solo para mostrar) y `v_menu_price` en `clientes_web.sql` (el que manda). Si cambia, hay que tocar los dos.
- **Una copia vieja de `index.html` abierta puede borrar los menús.** Al guardar, `encanto_demo_save_state` borra y reescribe los menús semanales con lo que la aplicación tiene en memoria. Hay que recargar la aplicación antes de tocar nada cuando se hayan cargado menús por fuera.
- Las reservas y fichas creadas desde la web no se pueden borrar desde la aplicación de gestión: `save_state` las conserva. La aplicación hoy solo permite cambiar el estado de una reserva (Pendiente, Confirmada, Cancelada).
- No hay herramientas de build ni una suite automatizada de pruebas configurada.
- Los enlaces legales del pie (aviso legal, privacidad, cookies, accesibilidad) apuntan a las páginas de `encantodelnorte.es`, porque en esta web no existen. No se ha incluido el banner del Kit Digital de esa web.

## Supabase activo

La configuración local `supabase/config.local.js` existe y está excluida de Git. El 10 de diciembre de 2026 se verificó, tras ejecutar `supabase/setup.sql` completo:

- **Lectura:** las 12 tablas `encanto_*` responden al rol anónimo y `encanto_demo_load_state()` devuelve un estado compatible con la aplicación (en la primera verificación: 5 pedidos, 12 mesas, 6 clientes, 5 reservas, 41 platos y 8 categorías; los recuentos de clientes y reservas crecen con las pruebas hechas desde la web).
- **Escritura:** `encanto_demo_save_state()` guarda y el cambio se lee de vuelta. Se probó con un guardado idéntico, un cambio de un campo y la restauración del estado original, que quedó sin diferencias.

Antes de ejecutar el SQL completo, la carta se leía pero el resto de tablas y las dos funciones devolvían `permission denied`: si reaparece, falta aplicar `setup.sql`. La prueba se hizo contra la API, no desde la interfaz; no se ha validado en el navegador. En redes con inspección TLS, Node necesita `NODE_OPTIONS=--use-system-ca` para llamar a Supabase desde scripts; el navegador no se ve afectado.

Orden de instalación: primero `supabase/setup.sql` y después `supabase/clientes_web.sql`; los dos se pueden repetir sin borrar datos y hay que ejecutar los dos cada vez que cambien. `clientes_web.sql` borra y vuelve a crear las funciones cuya firma cambia (`encanto_public_register_client` y `encanto_public_place_order`, esta última con `p_menu_date` y `p_menus` para el menú del día): en PostgreSQL otra firma crea otra función y no sustituye a la anterior. `setup.sql` crea también las funciones de normalización y las columnas `phone` y `email` de las reservas, porque `save_state` las usa. Si las funciones `encanto_norm_phone` y `encanto_norm_email` no son ejecutables por el rol anónimo, el guardado de la aplicación falla con `permission denied for function encanto_norm_phone`: se vio y se corrigió el 10 de diciembre de 2026.

Verificación del 10 de diciembre de 2026, contra la API con copia del estado y limpieza posterior (el estado final quedó idéntico al inicial):

- **Reconocimiento:** por teléfono con espacios, por correo en mayúsculas o minúsculas, por cualquiera de los dos, sin ficha (por reserva anterior) y con ficha. No devuelve nada con valores desconocidos o demasiado cortos.
- **Registro y completado:** crea la ficha sin duplicar, enlaza la reserva, completa huecos, no sobrescribe un correo distinto, rechaza reservas ajenas o inexistentes, y las funciones internas no se pueden invocar desde fuera.
- **Guardado de la aplicación:** conserva las fichas y reservas web, toma de la aplicación el estado y las notas de las reservas web y deriva `phone` de las reservas propias.

Verificación del pedido, el 10 de diciembre de 2026, contra la API con copia del estado y limpieza posterior (41 comprobaciones, estado final idéntico al inicial):

- **Pedido:** recoger y a domicilio crean el tipo y la ubicación correctos en estado Pendiente; los precios los pone el servidor aunque el navegador mande otros; se rechazan cantidades, líneas, hora, teléfono, correo, nombre, dirección y platos no válidos o no disponibles sin dejar pedidos a medias; y se aplica el tope de 5 pendientes por contacto.
- **Ficha y dirección:** el perfil se obtiene por teléfono o por correo (en mayúsculas), la dirección se guarda solo si la ficha no tenía, una distinta no la sobrescribe, y registrarse tras el pedido enlaza el pedido a la ficha, no a la de otra persona.
- **Cierres:** las direcciones, el contacto y la dirección de entrega no se pueden leer ni escribir con la clave pública (401).
- **Guardado de la aplicación:** conserva los pedidos web con sus líneas, la dirección de las fichas y los enlaces a fichas de la aplicación, y toma de la aplicación el estado del pedido y de cada línea.

Fallos que aparecieron al verificar y ya están corregidos: el guardado de la aplicación anulaba el enlace de una reserva web a una ficha de la aplicación, y una referencia ambigua a `client_id` en `encanto_public_place_order` impedía los pedidos a domicilio de clientes con ficha.

**Revisión del SQL del 10 de diciembre de 2026.** Se revisaron `setup.sql` y `clientes_web.sql` leyendo el código, sin una base donde ejecutarlos. Se corrigieron cinco cosas. La persona responsable ejecutó los dos scripts en el Supabase de demostración el 10 de diciembre de 2026 sin errores, y después se comprobaron contra la API y en Chrome real (ver «Pruebas del 10 de diciembre» más abajo):

- **El guardado de la aplicación borraba la dirección de las fichas.** `encanto_demo_save_state` borraba y reinsertaba todos los clientes, y la dirección de entrega se borra en cascada con su ficha; los mensajes de contacto también perdían su enlace. Ahora las fichas se actualizan en su sitio y solo se borran las que la aplicación ya no tiene (al borrar una ficha se va con ella su dirección, a propósito).
- **Las ediciones de la aplicación sobre fichas `CLI-WEB-*` se descartaban.** Ahora el nombre, el teléfono, el correo, el cumpleaños y las observaciones se toman de la aplicación, pero un campo vacío no borra el que ya hay.
- **Un mensaje de contacto con un `client_id` forjado** permitía rellenar la ficha de otra persona con el propio contacto. Un `trigger` antes de insertar (`encanto_contact_message_defaults`) ignora el `client_id` y la fecha que mande el cliente: pone la hora del servidor y la ficha única que coincide con el teléfono o el correo del propio mensaje.
- **Pedidos sin líneas y fecha en UTC.** Con `p_items` o `p_menus` en NULL la validación no lanzaba y entraba un pedido vacío; ahora se rechaza. El pedido de carta usaba `current_date` (UTC) y a las 00:30 de Madrid guardaba el día anterior; ahora usa la fecha de Madrid.
- **El orden de las listas saltaba al guardar.** La aplicación vuelve a numerar sus pedidos, reservas y fichas desde 1 y las de la web conservaban su posición antigua, así que dos filas podían tener la misma (se vio con `WEB-0004` y `#1045`, ambas en la 9). No se perdía ningún dato, solo cambiaba el orden. Ahora `save_state` renumera las tres tablas de forma contigua: primero las de la aplicación y detrás las de la web, por orden de llegada. Comprobado contra la base de demostración tras ejecutar `setup.sql`: sin posiciones repetidas, numeración contigua en las tres tablas, un pedido nuevo de la aplicación queda donde ella lo pone y uno web al final, y un segundo guardado no cambia nada (22 comprobaciones).

**Revisado y sin corregir, por decisión de demo:** la validación de `save_state` no detecta una colección ausente (la aplicación siempre manda el estado completo); el alta de fichas no es atómica y dos envíos simultáneos con el mismo contacto pueden duplicarla; el tope de 5 pedidos pendientes se evade cambiando el formato del teléfono; `register_client` enlaza reservas ajenas y, con un solo dato coincidente, se escriben datos en la ficha de otra persona; no hay límite de longitud ni de volumen en teléfono y correo. Los dos primeros de esta lista, el tope y el enlace de reservas, se comprobaron con un ataque real y siguen abiertos. Con datos reales hay que cerrarlos junto con la autenticación.

**Revisión de la web y de la aplicación de gestión (10 de diciembre de 2026).** Se revisó el código de `index.html` y de `web_original/`. No hay XSS explotable: la web no usa `innerHTML` y la aplicación escapa cada dato de usuario. Se corrigieron diez errores: «Actualizar pedido» daba la vuelta y retrocedía líneas; un pedido sin líneas salía «Entregado»; `escapeHTML` pintaba «null»; el seguimiento no encontraba los `WEB-nnnn`; la aplicación se repintaba mientras se escribía en un formulario; cerrar el pedido a mitad de envío vaciaba el siguiente; una carta que cargaba tarde dejaba el pedido vacío; la elección de otro día del menú se colaba; las cantidades no se corregían en pantalla; y el contacto no limitaba longitudes ni validaba el teléfono. **Sin corregir:** `supabase-js@2` se carga sin versión fija ni `integrity` y no hay CSP; la web carga `../supabase/config.local.js`, fuera de su carpeta; un reintento tras perder la respuesta puede duplicar una reserva o un pedido; y la accesibilidad de los modales de la aplicación (sin foco ni `Escape`, mesas sin teclado).

**Pruebas del 10 de diciembre de 2026.** Se ejecutaron contra el Supabase de demostración y en Chrome real, con datos `ZZTEST` que se borraron al terminar (el estado final de pedidos, fichas, reservas y menús quedó igual que al empezar). Resultado: 36 comprobaciones estáticas (sintaxis, idiomas, referencias, estructura del SQL), 69 contra la API (pedido de carta y de menú, validaciones, direcciones, `save_state`, permisos), 50 en la web en Chrome (pedido, menú del día, domicilio, registro, autorrelleno, idiomas, doble clic), 44 en la aplicación de gestión, 22 en reservas, contacto y móvil, y 15 de intentos de abuso con la clave pública. Todos pasan una vez corregidas varias pruebas mal escritas. **Limitaciones:** no se probó con un lector de pantalla ni en Safari o Firefox; el móvil se emuló en Chrome a 390 px, no en un teléfono; y los mensajes `ZZTEST` del formulario de contacto no se pueden borrar con la clave pública, así que quedan en `encanto_contact_messages` hasta que se borren desde el panel de Supabase (`delete from encanto_contact_messages where name like 'ZZTEST%'`).

No se ha visto el popup ni el formulario de pedido en el navegador: Edge sin ventana no abre el puerto de depuración en el equipo donde se desarrolló, así que la interfaz solo está comprobada leyendo el código y con la API. La persona responsable comprobó a mano el 10 de diciembre de 2026 que, sin ficha, la dirección de un pedido a domicilio llega a la ficha al registrarse. La persona responsable también probó a mano, el 10 de diciembre de 2026, el menú del día en el pedido y la muestra de pedidos web en la aplicación de gestión (lo declara ella; no se comprobó contra la API ni con un navegador automatizado). La lógica de la aplicación (mezcla de pedidos, marca «Web», `nextOrderId`) además se probó aislada, sin red.

El estado `Terminado` usa la columna de texto existente `encanto_tables.state`; no requiere actualización de la base de datos.

## Decisiones vigentes

- Mantener la base actual como demo.
- No pasar a producción por ahora.
- Si se inicia producción más adelante, crear un proyecto Supabase separado; no convertir la base demo.
- No incluir `supabase/config.local.js` ni claves privadas en Git.

## Próximos pasos posibles

1. Mostrar en la aplicación de gestión los mensajes de contacto y las fichas web (exige autenticación real). Validar visualmente los perfiles operativos con datos ficticios. La web pública (escritorio y móvil), el pie de reservas y el horario del pie ya los verificó la persona responsable el 10 de diciembre de 2026.
2. Sustituir los indicadores ilustrativos por métricas reales solo cuando se defina el alcance de caja y ventas.
3. Antes de producción, diseñar autenticación, permisos, RLS, API pública para pedidos/reservas y política de copias de seguridad.
4. Definir pasarela de pago, zonas/costes de reparto y reglas de confirmación si se quieren pedidos online reales.
5. **Reservas sin hueco (pendiente, pedido por la persona responsable el 10 de diciembre de 2026):** cuando se pide una reserva y no hay hueco, la web debe decirlo y ofrecer opciones ese mismo día (otras horas con sitio). Hoy no se comprueba nada: las solicitudes no verifican aforo y siempre se guardan como `Pendiente`. Antes hay que decidir qué es «hueco»: capacidad total por turno, mesas del plano, duración de la reserva y horario del restaurante; ninguno de esos datos existe hoy en la base.

No ejecutar el punto de producción sobre el proyecto actual sin un proyecto separado, un plan de migración y políticas revisadas.
