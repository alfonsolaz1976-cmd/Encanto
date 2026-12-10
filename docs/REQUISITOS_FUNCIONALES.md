# ENCANTO — Requisitos funcionales y reglas operativas

## Pedidos y servicio
- Permitir pedidos desde móvil en mesa mediante QR y pedidos externos.
- Modalidades externas: recogida y domicilio.
- El cliente puede consultar carta, alérgenos y disponibilidad.
- El pedido puede contener productos de distintas estaciones.
- El sistema genera una única referencia de pedido y distribuye las líneas a las estaciones necesarias.
- Los cambios de estado deben reflejarse en las pantallas autorizadas.

## Reservas y mesas
- Registrar fecha, hora, número de personas y datos de contacto.
- Asociar reservas a mesas y turnos según disponibilidad.
- Mostrar ocupación de sala y solicitudes de atención.
- Cada mesa puede disponer de un QR individual.

## Carta y productos
- Categorías, fotografías, descripciones, ingredientes, alérgenos, precios, extras y variantes.
- Relación de productos con recetas y escandallos.
- La administración puede activar/desactivar productos y marcar agotados.
- Los agotados dejan de estar disponibles para nuevos pedidos.

## Producción
- Barra recibe bebidas y productos asignados a su estación.
- Cocina recibe platos y los distribuye por estación.
- Cada plato puede avanzar de forma individual.
- Mesa recibe avisos de platos listos.
- La mesa pasa a estado Terminado cuando todos sus platos activos de Cocina están listos.
- Incidencias y demoras deben quedar visibles.

## Administración y control
- Consultar ventas, ticket medio, pedidos, reservas y cierres.
- Mantener carta, precios, recetas, inventario, proveedores y compras.
- Gestionar usuarios, roles y permisos.
- Consultar historial y auditoría de cambios.

## Estados orientativos
Pedido: recibido, aceptado, en preparación, parcialmente listo, listo, en reparto, entregado, cancelado.
Línea/plato: pendiente, preparando, listo, entregado, cancelado.
Mesa: libre, reservada, ocupada, terminada, pendiente de cobro, cerrada.

## Requisitos no funcionales
- Interfaz táctil con botones amplios y legibles.
- Diseño responsive para tablets y móviles.
- Actualización en tiempo real en producción.
- Gestión de pérdida de conexión y sincronización segura.
- Control de acceso por rol y registro de auditoría.
- Protección de datos personales y cumplimiento de normativa aplicable.

## Estado actual
El contenido de este repositorio es una demo con datos ficticios y persistencia del estado compartido en Supabase. La configuración actual permite acceso anónimo y no proporciona autenticación, sincronización en tiempo real o protección frente a cambios simultáneos; no incluye pagos ni impresión. No debe usarse con datos reales ni considerarse una configuración de producción.
