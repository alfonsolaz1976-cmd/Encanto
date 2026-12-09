# ENCANTO — Arquitectura funcional

## 1. Objetivo
Aplicación web adaptable a móvil, tablet y ordenador para gestionar un único restaurante: Encanto del Norte. Los módulos son independientes en interfaz y permisos, pero comparten un núcleo central de datos y reglas de negocio.

## 2. Modelo de acceso
Acceso centralizado con selección de perfil. Perfiles previstos:
1. Cliente
2. Mesa
3. Barra
4. Cocina
5. Administración

En producción, cada empleado tendrá una cuenta y permisos asignados. La selección de perfil de la demo solo simula el acceso; no constituye autenticación ni control de seguridad real.

## 3. Módulos y dashboards

### Cliente
- Inicio y carta digital.
- Categorías, productos, fotografías, ingredientes, alérgenos, precios, extras y variantes.
- Pedidos desde QR de mesa y pedidos externos para recogida o domicilio.
- Reservas y seguimiento de pedidos.
- Solicitudes de atención desde la mesa.
- Enlace al perfil de Instagram: https://www.instagram.com/encantodelnorte/

### Mesa
- Plano de sala por zonas y mesas.
- Estado de ocupación y reservas.
- Apertura y asignación de mesas.
- Comandas, modificaciones y solicitudes de atención.
- Avisos de platos listos y proceso de cobro/cierre.

### Barra
- Cola de comandas de bebidas.
- Estados: pendiente, preparando y lista.
- Priorización y avisos de productos agotados.
- Confirmación de entrega a sala o pedido externo.

### Cocina
- Pantalla de cocina (KDS).
- Comandas ordenadas por prioridad y antigüedad.
- División por estaciones y gestión por plato.
- Estados de preparación, incidencias y avisos de platos listos.
- No cerrar una comanda completa mientras queden platos pendientes; permitir notificar cada plato individualmente.

### Administración
- Indicadores globales, ventas, ticket medio y reservas.
- Configuración de carta, precios, extras y disponibilidad.
- Recetas, ingredientes, alérgenos y escandallos.
- Inventario, mermas, compras y proveedores.
- Personal, roles y permisos.
- Clientes, reservas, reparto, caja, cierres e informes.

## 4. Arquitectura técnica propuesta
- Frontend: aplicación web responsive y PWA.
- Backend: API central con reglas de negocio y autorización.
- Base de datos: PostgreSQL.
- Comunicación: eventos en tiempo real para sincronizar pedidos y estados.
- Dispositivos: tablets como equipo principal para Mesa, Barra y Cocina; Administración en tablet u ordenador.
- Integraciones futuras: impresoras de cocina/barra, pasarela de pago, notificaciones y servicios de reparto.
- Despliegue: nube, con revisión de seguridad, copias de respaldo y normativa fiscal española antes de producción.

## 5. Entidades principales
Usuarios, roles, permisos, clientes, zonas, mesas, reservas, productos, categorías, ingredientes, alérgenos, recetas, pedidos, líneas de pedido, comandas, estaciones, pagos, cierres de caja, inventario, movimientos de stock, proveedores, compras, repartos, solicitudes de atención y auditoría.

## 6. Principios
- Un pedido se registra una sola vez.
- Un pedido mixto se distribuye automáticamente entre Barra y Cocina.
- La disponibilidad del producto se comparte con la carta digital.
- Los platos listos notifican a Mesa y al cliente cuando corresponda.
- Recogida y domicilio siguen circuitos diferenciados.
- El pago confirmado cierra la cuenta y actualiza Administración.
- Los cambios relevantes guardan usuario, fecha y hora.
- Los módulos comparten datos, pero cada perfil solo accede a las funciones autorizadas.
