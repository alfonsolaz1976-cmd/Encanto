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
- Reconocimiento de clientes en la web pública: al enviar una reserva o un mensaje de contacto, si el teléfono o el correo coincide con **un único** cliente, la web saluda por su nombre de pila («¡Hola de nuevo, …!») en los tres idiomas y la reserva queda enlazada a su ficha (`client_id`). Si no hay coincidencia o hay varias, todo se guarda igualmente sin el saludo. Lo resuelve la función `encanto_public_find_client` de `supabase/clientes_web.sql`, que devuelve solo el id y el nombre de pila y nunca una lista.
- El formulario de contacto guarda ahora los mensajes en la tabla `encanto_contact_messages`, donde el público solo puede insertar (no leer ni borrar).

## Límites conocidos

- La selección de perfil no inicia sesión ni impone permisos.
- Las políticas actuales conceden lectura y escritura a usuarios anónimos.
- Los pedidos y reservas son registros de demostración; no inician operaciones reales.
- No hay pagos, email, WhatsApp automático, control de aforo, inventario físico, impresoras ni notificaciones en tiempo real.
- La aplicación guarda una instantánea completa. Dos sesiones pueden sobrescribirse entre sí.
- Los mensajes del formulario de contacto se guardan en Supabase pero no llegan por email ni avisan al restaurante: solo se ven en la tabla `encanto_contact_messages`, y la aplicación de gestión no los muestra.
- Con la clave pública, cualquiera puede comprobar si un teléfono o correo concreto es de un cliente y ver su nombre de pila. Es aceptable en la demo; con datos reales habría que limitar intentos y no revelar el nombre hasta confirmar el contacto por otra vía.
- No hay herramientas de build ni una suite automatizada de pruebas configurada.
- Los enlaces legales del pie (aviso legal, privacidad, cookies, accesibilidad) apuntan a las páginas de `encantodelnorte.es`, porque en esta web no existen. No se ha incluido el banner del Kit Digital de esa web.

## Supabase activo

La configuración local `supabase/config.local.js` existe y está excluida de Git. El 10 de diciembre de 2026 se verificó, tras ejecutar `supabase/setup.sql` completo:

- **Lectura:** las 12 tablas `encanto_*` responden al rol anónimo y `encanto_demo_load_state()` devuelve un estado compatible con la aplicación (5 pedidos, 12 mesas, 6 clientes, 5 reservas, 41 platos, 8 categorías).
- **Escritura:** `encanto_demo_save_state()` guarda y el cambio se lee de vuelta. Se probó con un guardado idéntico, un cambio de un campo y la restauración del estado original, que quedó sin diferencias.

Antes de ejecutar el SQL completo, la carta se leía pero el resto de tablas y las dos funciones devolvían `permission denied`: si reaparece, falta aplicar `setup.sql`. La prueba se hizo contra la API, no desde la interfaz; no se ha validado en el navegador. En redes con inspección TLS, Node necesita `NODE_OPTIONS=--use-system-ca` para llamar a Supabase desde scripts; el navegador no se ve afectado.

El 10 de diciembre de 2026 se ejecutó también `supabase/clientes_web.sql` (debe ir después de `setup.sql`) y se comprobó contra la API: `encanto_public_find_client` devuelve una sola fila con el id correcto para un teléfono de cliente (también con prefijo `+34`) y nada para uno desconocido o demasiado corto; el contacto admite inserciones del público y rechaza lecturas, borrados e idiomas no válidos; y una reserva se guarda con el `client_id`. No se ha visto el saludo en el navegador, solo el código y la API.

El estado `Terminado` usa la columna de texto existente `encanto_tables.state`; no requiere actualización de la base de datos.

## Decisiones vigentes

- Mantener la base actual como demo.
- No pasar a producción por ahora.
- Si se inicia producción más adelante, crear un proyecto Supabase separado; no convertir la base demo.
- No incluir `supabase/config.local.js` ni claves privadas en Git.

## Próximos pasos posibles

1. Probar en el navegador el saludo a clientes existentes (reserva y contacto) y mostrar los mensajes de contacto en la aplicación de gestión. Validar visualmente los perfiles operativos con datos ficticios. La web pública (escritorio y móvil), el pie de reservas y el horario del pie ya los verificó la persona responsable el 10 de diciembre de 2026.
2. Sustituir los indicadores ilustrativos por métricas reales solo cuando se defina el alcance de caja y ventas.
3. Antes de producción, diseñar autenticación, permisos, RLS, API pública para pedidos/reservas y política de copias de seguridad.
4. Definir pasarela de pago, zonas/costes de reparto y reglas de confirmación si se quieren pedidos online reales.

No ejecutar el punto de producción sobre el proyecto actual sin un proyecto separado, un plan de migración y políticas revisadas.
