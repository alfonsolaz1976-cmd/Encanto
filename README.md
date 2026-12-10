# ENCANTO DEL NORTE
Demo web de gestión integral para un único restaurante.

## Abrir
Abre `index.html` en Chrome o en otro navegador moderno. No requiere instalación ni servidor para la demo local.

## Perfiles de acceso
- Cliente: carta digital, menús semanales, carrito simulado, reservas y seguimiento.
- Mesa: plano de sala, ocupación y comandas.
- Barra: cola de bebidas, peticiones manuales y actualización de estados.
- Cocina: comandas, estaciones, estados de preparación y planificación de menús semanales.
- Administración: indicadores, configuración de carta, agenda de reservas y proveedores.

Cada perfil tiene una pantalla de entrada propia. Administración puede navegar por todos los módulos; los perfiles operativos ven su área asignada. La información de ejemplo se comparte entre las pantallas y se carga y guarda en el proyecto Supabase de la demo.

En el perfil Cliente, la cesta permite ajustar cantidades y crear un pedido de demostración que aparece en el seguimiento y en las listas de pedidos de Mesa y Administración. Las solicitudes de reserva se guardan en la agenda de demostración y crean o actualizan la ficha del cliente. No se envían pedidos ni reservas reales al restaurante.

Cocina permite planificar, para cada día de lunes a domingo, tres primeros, tres segundos y tres postres. Al guardar el menú, queda disponible en el perfil Cliente y se conserva en Supabase.

Administración permite configurar la carta y gestionar proveedores, necesidades y reservas. Cocina gestiona los platos y Barra las bebidas, cada producto con su propio estado incluso cuando pertenecen al mismo pedido. Barra permite añadir peticiones manuales; desde Cocina se pueden rechazar platos por falta de existencias y generar necesidades de compra. Estos datos se guardan en sus tablas de Supabase.

El precio unitario del catálogo se guarda en cada línea de pedido y se muestra en Cliente, Mesa, Cocina, Barra y seguimiento. Al actualizar el precio de un producto en Administración, se actualizan también las líneas de pedidos existentes que corresponden a ese producto. Las comandas manuales requieren precio; si falta un precio en los datos de ejemplo, se indica como pendiente y no se muestra un total incompleto como si fuera exacto.

La carta del perfil Cliente usa una presentación propia, con navegación por categorías y tarjetas construidas a partir del catálogo local. Muestra nombres, precios e iconos; no reutiliza el diseño, las fotografías ni las descripciones del sitio externo. Los cambios hechos en esta demo no modifican la web original.

Administración incluye “Clientes y enlaces”: busca clientes en el directorio compartido, carga sus datos y permite guardar fecha de nacimiento y observaciones. El historial muestra pedidos vinculados; al confirmar un pedido desde Cliente se puede indicar el nombre para asociarlo. Los pedidos de ejemplo antiguos no se asignan a clientes porque no contienen esa relación. WhatsApp y correo se abren como borradores para revisión y envío manual.

Desde Mesa, al añadir a una comanda activa, se puede seleccionar un plato o bebida de la carta y su cantidad; el producto se incorpora como nueva línea pendiente con precio y estación automáticos. También se permiten bebidas manuales: se indica su nombre y, si no tienen precio configurado en la carta, su precio; se envían a Barra.

Desde Barra se pueden añadir bebidas de carta o bebidas manuales, indicando el origen y la cantidad. Si el origen es una mesa con una comanda activa, la bebida se agrega a esa comanda como una nueva línea pendiente; si no hay una comanda activa, se crea una nueva. Las bebidas sin precio configurado requieren indicar su precio.

Al añadir una comanda desde Mesa, su estado pasa a Ocupada y los contadores de mesas libres/ocupadas se recalculan. Cuando todos los platos activos de Cocina están listos, la mesa pasa a Terminado y se refleja en el plano y los indicadores.

## Supabase para la demo
Ejecuta `supabase/setup.sql` en el SQL Editor del proyecto. El script crea tablas separadas para clientes, proveedores, categorías, productos, mesas, pedidos y líneas de pedido, reservas, necesidades de compra, menús semanales y ajustes. Si encuentra el estado JSONB de la versión anterior, lo migra a las nuevas tablas y elimina la tabla antigua. La aplicación carga y guarda el conjunto de datos mediante funciones transaccionales de Supabase.

El estado de mesa `Terminado` se guarda en la columna de texto `encanto_tables.state`; no requiere actualizar el esquema ni volver a ejecutar el SQL.

Para configurar otra copia, duplica `supabase/config.example.js` como `supabase/config.local.js` y completa la URL y la clave pública `publishable`/`anon`. El archivo local está excluido de Git.

La web pública de `web_originao/` usa esa misma configuración y carga categorías, platos, descripciones y precios desde `encanto_menu_categories` y `encanto_products`; también respeta los productos desactivados y los marcados como no disponibles. Si falta la configuración o falla la conexión, muestra un aviso en lugar de sustituir la carta por datos estáticos.

La web pública ofrece Español, English y Français. La interfaz y el catálogo actual tienen traducciones en `web_originao/translations.js`; si se añade un plato que aún no está traducido, se muestra su texto original de la base de datos. El idioma elegido se conserva en el navegador.

La página `web_originao/reservas.html` enlaza directamente con el formulario de reservas del perfil Cliente de la aplicación (`../index.html?reservation=1`); las solicitudes aparecen en la agenda compartida de la demo.

Las políticas del SQL permiten que cualquier visitante anónimo con la clave pública lea y modifique las tablas; no hay autenticación ni sincronización en tiempo real. Es solo para probar con datos ficticios. No guardes clientes reales, contraseñas ni información operativa; dos sesiones simultáneas pueden sobrescribirse entre sí.

## Alcance y límites
Esta entrega es un prototipo frontend conectado a una base Supabase de demostración. Los datos son ficticios y las políticas de acceso no son seguras para producción. No incluye autenticación segura, TPV, cobros reales, impresión de comandas ni reservas/pedidos reales. No debe utilizarse para operar el restaurante.

## Estructura
- `index.html`: aplicación de demostración autocontenida.
- `docs/ARQUITECTURA.md`: arquitectura funcional acordada.
- `docs/REQUISITOS_FUNCIONALES.md`: requisitos y reglas de negocio.
