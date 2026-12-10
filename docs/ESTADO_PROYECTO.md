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
- `encanto_demo_save_state` conserva las fichas `CLI-WEB-*` y las reservas `RSV-WEB-*` creadas desde la web (de la app solo toma el estado y las notas de estas reservas) y deriva `phone` y `email` de `contact` en las reservas de la app. Sin ese cambio, un guardado de la aplicación habría borrado lo creado desde la web.

## Límites conocidos

- La selección de perfil no inicia sesión ni impone permisos.
- Las políticas actuales conceden lectura y escritura a usuarios anónimos.
- Los pedidos y reservas son registros de demostración; no inician operaciones reales.
- No hay pagos, email, WhatsApp automático, control de aforo, inventario físico, impresoras ni notificaciones en tiempo real.
- La aplicación guarda una instantánea completa. Dos sesiones pueden sobrescribirse entre sí.
- Los mensajes del formulario de contacto se guardan en Supabase pero no llegan por email ni avisan al restaurante: solo se ven en la tabla `encanto_contact_messages`, y la aplicación de gestión no los muestra.
- Con la clave pública, cualquiera puede comprobar si un teléfono o correo concreto es de un cliente o ha reservado antes, y ver su nombre de pila. También puede crear fichas y borrar clientes (la política de demo concede escritura anónima). Es aceptable en la demo; con datos reales habría que limitar intentos, no revelar el nombre hasta confirmar el contacto por otra vía y quitar la escritura anónima.
- Las reservas y fichas creadas desde la web no se pueden borrar desde la aplicación de gestión: `save_state` las conserva. La aplicación hoy solo permite cambiar el estado de una reserva (Pendiente, Confirmada, Cancelada).
- No hay herramientas de build ni una suite automatizada de pruebas configurada.
- Los enlaces legales del pie (aviso legal, privacidad, cookies, accesibilidad) apuntan a las páginas de `encantodelnorte.es`, porque en esta web no existen. No se ha incluido el banner del Kit Digital de esa web.

## Supabase activo

La configuración local `supabase/config.local.js` existe y está excluida de Git. El 10 de diciembre de 2026 se verificó, tras ejecutar `supabase/setup.sql` completo:

- **Lectura:** las 12 tablas `encanto_*` responden al rol anónimo y `encanto_demo_load_state()` devuelve un estado compatible con la aplicación (5 pedidos, 12 mesas, 6 clientes, 5 reservas, 41 platos, 8 categorías).
- **Escritura:** `encanto_demo_save_state()` guarda y el cambio se lee de vuelta. Se probó con un guardado idéntico, un cambio de un campo y la restauración del estado original, que quedó sin diferencias.

Antes de ejecutar el SQL completo, la carta se leía pero el resto de tablas y las dos funciones devolvían `permission denied`: si reaparece, falta aplicar `setup.sql`. La prueba se hizo contra la API, no desde la interfaz; no se ha validado en el navegador. En redes con inspección TLS, Node necesita `NODE_OPTIONS=--use-system-ca` para llamar a Supabase desde scripts; el navegador no se ve afectado.

Orden de instalación: primero `supabase/setup.sql` y después `supabase/clientes_web.sql`; los dos se pueden repetir sin borrar datos. `setup.sql` crea también las funciones de normalización y las columnas `phone` y `email` de las reservas, porque `save_state` las usa. Si las funciones `encanto_norm_phone` y `encanto_norm_email` no son ejecutables por el rol anónimo, el guardado de la aplicación falla con `permission denied for function encanto_norm_phone`: se vio y se corrigió el 10 de diciembre de 2026.

Verificación del 10 de diciembre de 2026, contra la API con copia del estado y limpieza posterior (el estado final quedó idéntico al inicial):

- **Reconocimiento:** por teléfono con espacios, por correo en mayúsculas o minúsculas, por cualquiera de los dos, sin ficha (por reserva anterior) y con ficha. No devuelve nada con valores desconocidos o demasiado cortos.
- **Registro y completado:** crea la ficha sin duplicar, enlaza la reserva, completa huecos, no sobrescribe un correo distinto, rechaza reservas ajenas o inexistentes, y las funciones internas no se pueden invocar desde fuera.
- **Guardado de la aplicación:** conserva las fichas y reservas web, toma de la aplicación el estado y las notas de las reservas web y deriva `phone` de las reservas propias.

No se ha visto el popup en el navegador: Edge sin ventana no abre el puerto de depuración en el equipo donde se desarrolló, así que la interfaz solo está comprobada leyendo el código y con la API.

El estado `Terminado` usa la columna de texto existente `encanto_tables.state`; no requiere actualización de la base de datos.

## Decisiones vigentes

- Mantener la base actual como demo.
- No pasar a producción por ahora.
- Si se inicia producción más adelante, crear un proyecto Supabase separado; no convertir la base demo.
- No incluir `supabase/config.local.js` ni claves privadas en Git.

## Próximos pasos posibles

1. Probar en el navegador el popup (cliente con ficha, sin ficha y registro, en reserva y contacto) y mostrar los mensajes de contacto y las fichas web en la aplicación de gestión. Validar visualmente los perfiles operativos con datos ficticios. La web pública (escritorio y móvil), el pie de reservas y el horario del pie ya los verificó la persona responsable el 10 de diciembre de 2026.
2. Sustituir los indicadores ilustrativos por métricas reales solo cuando se defina el alcance de caja y ventas.
3. Antes de producción, diseñar autenticación, permisos, RLS, API pública para pedidos/reservas y política de copias de seguridad.
4. Definir pasarela de pago, zonas/costes de reparto y reglas de confirmación si se quieren pedidos online reales.

No ejecutar el punto de producción sobre el proyecto actual sin un proyecto separado, un plan de migración y políticas revisadas.
