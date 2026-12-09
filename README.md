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

Cada perfil tiene una pantalla de entrada propia. Administración puede navegar por todos los módulos; los perfiles operativos ven su área asignada. La información de ejemplo se comparte entre las pantallas dentro de la demo.

En el perfil Cliente, la cesta permite ajustar cantidades y crear un pedido de demostración que aparece en el seguimiento y en las listas de pedidos de Mesa y Administración durante la sesión. El formulario de reservas valida los datos y muestra una confirmación simulada. Ninguna solicitud se envía al restaurante ni se conserva al recargar la página.

Cocina permite planificar, para cada día de lunes a domingo, tres primeros, tres segundos y tres postres. Al guardar el menú, queda disponible en el perfil Cliente, donde se puede consultar por semana durante la sesión. Los datos no se conservan al recargar la demo.

Cocina gestiona los platos y Barra las bebidas, cada producto con su propio estado incluso cuando pertenecen al mismo pedido. Barra permite añadir peticiones manuales con origen, bebida y cantidad; aparecen en su cola como pendientes. Desde Cocina se puede rechazar un plato por falta de existencias; al confirmar, se oculta de la carta del cliente y se genera una necesidad de compra asignada a un proveedor activo. Al marcar esa necesidad como recibida, el producto vuelve a la carta. El estado general del pedido refleja el progreso de sus productos y el seguimiento del cliente muestra el estado individual de cada línea. Administración permite configurar la carta: añadir y editar productos, cambiar categoría, descripción y precio, y activar o desactivar su publicación. El catálogo inicial usa los platos, precios y secciones publicados en la [carta del restaurante](https://encantodelnorte.es/menu/), con categorías como Entrantes, Ensaladas, Del mar, Carnes, Hamburguesas y Para los pequeños. Las categorías se comparten en Administración, donde se editan, en Cliente, donde agrupan los productos publicados, y en Mesa, donde se muestran como grupos al crear comandas. Los postres aparecen como consulta porque la web no publica productos ni precios concretos. Administración también incluye una agenda de reservas de ejemplo con filtros por fecha/estado y cambio de estado, además de un directorio de proveedores con alta, categoría de suministro seleccionable y activación/desactivación. La lista de necesidades reúne alertas de Cocina y entradas manuales. No se puede desactivar un proveedor mientras tenga necesidades abiertas vinculadas. Todos estos cambios son locales a la sesión y no se guardan en una base de datos.

El precio unitario del catálogo se guarda en cada línea de pedido y se muestra en Cliente, Mesa, Cocina, Barra y seguimiento. Al actualizar el precio de un producto en Administración, se actualizan también las líneas de pedidos existentes que corresponden a ese producto. Las comandas manuales requieren precio; si falta un precio en los datos de ejemplo, se indica como pendiente y no se muestra un total incompleto como si fuera exacto.

La carta del perfil Cliente usa una presentación propia, con navegación por categorías y tarjetas construidas a partir del catálogo local. Muestra nombres, precios e iconos; no reutiliza el diseño, las fotografías ni las descripciones del sitio externo. Los cambios hechos en esta demo no modifican la web original.

Administración incluye “Clientes y enlaces”: busca coincidencias por nombre en el directorio de la sesión, carga los datos existentes y permite guardar fecha de nacimiento y observaciones. El historial muestra pedidos vinculados a cada cliente; al confirmar un pedido desde Cliente, se puede indicar el nombre para asociarlo y crear una ficha básica si no existe. Los pedidos de ejemplo antiguos no se asignan a clientes porque no contienen esa relación. WhatsApp y correo se abren como borradores para revisión y envío manual; hace falta introducir la URL pública de la aplicación. La demo no envía mensajes automáticamente y los cambios de clientes se pierden al recargar.

Desde Mesa, al añadir a una comanda activa, se puede seleccionar un plato o bebida de la carta y su cantidad; el producto se incorpora como nueva línea pendiente con precio y estación automáticos. También se permiten bebidas manuales: se indica su nombre y, si no tienen precio configurado en la carta, su precio; se envían a Barra.

Desde Barra se pueden añadir bebidas de carta o bebidas manuales, indicando el origen y la cantidad. Si el origen es una mesa con una comanda activa, la bebida se agrega a esa comanda como una nueva línea pendiente; si no hay una comanda activa, se crea una nueva. Las bebidas sin precio configurado requieren indicar su precio.

Al añadir una comanda desde Mesa, su estado pasa a Ocupada y los contadores de mesas libres/ocupadas se recalculan.

## Supabase para la demo
El archivo `supabase/setup.sql` crea una fila JSONB compartida para guardar el estado completo de la demo. La aplicación carga esa fila al iniciar y guarda los cambios automáticamente. Para configurar otra copia, duplica `supabase/config.example.js` como `supabase/config.local.js` y completa la URL y la clave pública `publishable`/`anon`. El archivo local está excluido de Git.

Las políticas del SQL permiten que cualquier visitante anónimo con la clave pública lea y modifique el estado completo; no hay autenticación ni sincronización en tiempo real. Es solo para probar con datos ficticios y un usuario a la vez. No guardes clientes reales, contraseñas ni información operativa; los cambios se comparten al recargar, pero dos sesiones simultáneas pueden sobrescribirse entre sí.

## Alcance y límites
Esta entrega es un prototipo frontend conectado a una base Supabase de demostración. Los datos son ficticios y las políticas de acceso no son seguras para producción. No incluye autenticación segura, TPV, cobros reales, impresión de comandas ni reservas/pedidos reales. No debe utilizarse para operar el restaurante.

## Estructura
- `index.html`: aplicación de demostración autocontenida.
- `docs/ARQUITECTURA.md`: arquitectura funcional acordada.
- `docs/REQUISITOS_FUNCIONALES.md`: requisitos y reglas de negocio.
