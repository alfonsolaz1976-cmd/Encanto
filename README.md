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

## Alcance y límites
Esta entrega es un prototipo frontend. Los datos son ficticios. No incluye backend, autenticación segura, base de datos, sincronización entre dispositivos, TPV, cobros reales, impresión de comandas ni reservas/pedidos reales. No debe utilizarse para operar el restaurante.

## Estructura
- `index.html`: aplicación de demostración autocontenida.
- `docs/ARQUITECTURA.md`: arquitectura funcional acordada.
- `docs/REQUISITOS_FUNCIONALES.md`: requisitos y reglas de negocio.
