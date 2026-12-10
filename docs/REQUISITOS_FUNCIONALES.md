# Encanto — Requisitos funcionales y estado

Este documento describe el alcance real de la demo y separa las funciones implementadas de las que siguen siendo requisitos para una versión productiva.

## 1. Funciones disponibles en la demo

### Carta y web pública

- La web pública presenta el restaurante, la carta y los datos de contacto.
- La carta se consulta desde Supabase y excluye productos desactivados o marcados como no disponibles.
- La interfaz ofrece Español, Inglés y Francés.
- La página de reservas crea una solicitud pendiente en la agenda de la aplicación de gestión.
- El formulario de contacto guarda el mensaje en la base de demostración; no envía email ni avisa al restaurante.
- La web reconoce al cliente por teléfono o correo al reservar, contactar o pedir: saluda, completa los datos que faltan de su ficha u ofrece registrarse.
- **Pedido para llevar:** el cliente se identifica con nombre, teléfono y correo, elige entre la carta y el menú del día (precio fijo de 14,50 € con primero, segundo y postre), recoger o llevar a casa, y envía el pedido. Nace «Pendiente» y lo valida y valora el servidor.

### Pedidos y servicio

- El perfil Cliente permite construir pedidos de demostración y elegir mesa/QR, recogida o domicilio.
- Los pedidos quedan registrados en el estado compartido de la demo; no se reciben como pedidos reales.
- Los pedidos que llegan de la web se muestran en la aplicación de gestión, marcados como «Web» y con el contacto y la dirección de entrega.
- Las líneas de un pedido se asignan a Cocina o Barra y tienen estados independientes.
- Mesa puede añadir productos de carta a una comanda y actualizar su ocupación.
- Cocina puede actualizar platos y Barra puede actualizar bebidas o añadir peticiones manuales.
- Cuando todos los platos activos de Cocina de una mesa están en `Listo`, la mesa pasa a `Terminado`. Al añadir una nueva comanda desde Mesa, pasa a `Ocupada`.

### Reservas, proveedores y administración

- El formulario de reservas crea solicitudes en la base de demostración; Administración puede consultarlas y cambiar su estado.
- El directorio permite gestionar proveedores y necesidades de compra de demostración.
- Cocina puede generar una necesidad al rechazar un plato por falta de existencias, siempre que haya un proveedor activo.
- Administración puede configurar categorías y productos, disponibilidad y precios.
- Clientes y pedidos pueden vincularse en la demo; WhatsApp y correo solo abren borradores para revisión manual.
- Cocina puede guardar un menú semanal con tres opciones de primeros, segundos y postres por día. Ese menú es el que el cliente puede pedir desde la web como «Menú del día».

## 2. Funciones simuladas o parciales

- Los perfiles son selectores de interfaz, no cuentas ni permisos reales.
- El panel contiene indicadores y datos ilustrativos; no es un sistema contable ni un TPV.
- El carrito, el seguimiento y las modalidades de pedido no procesan pagos ni envían órdenes al restaurante.
- Las solicitudes de reserva no verifican aforo ni asignan automáticamente mesa o turno.
- La lista de necesidades de compra no genera órdenes de compra reales ni descuenta inventario.
- Los formularios de comunicación no envían email, WhatsApp ni notificaciones.
- La aplicación de gestión no muestra los mensajes de contacto ni las fichas creadas desde la web.
- El contacto y la dirección de los pedidos web se muestran con la clave pública, sin autenticación: es un riesgo asumido solo para la demo.
- Los cambios se guardan en una única instantánea compartida; no hay sincronización en tiempo real ni resolución de conflictos entre sesiones.

## 3. Requisitos pendientes para producción

- Autenticación de personal y permisos por rol comprobados por el servidor.
- Políticas RLS que sustituyan el acceso anónimo de escritura de la demo.
- Proyecto Supabase de producción separado de la demo y proceso de despliegue/configuración.
- API segura para pedidos y reservas públicas, con validación y protección contra abuso.
- Definición operativa de reservas, zonas y costes de reparto, aceptación de pedidos y cancelaciones.
- Integración de pagos, si se decide ofrecer pago online.
- Sincronización en tiempo real, control de concurrencia, auditoría y gestión de pérdida de conexión.
- Inventario real, compras, caja, impresión y notificaciones, si forman parte del alcance del restaurante.
- Revisión legal y de privacidad antes de almacenar datos reales de clientes.

## 4. Estados utilizados

- **Pedido/línea:** `Pendiente`, `Aceptado`, `En preparación`, `Listo`, `Entregado`, `Rechazado` y estados agregados como `Parcialmente rechazado`.
- **Reserva:** `Pendiente`, `Confirmada`, `Cancelada`.
- **Mesa:** `Libre`, `Ocupada`, `Pendiente` y `Terminado`. El estado `Terminado` se almacena como texto en `encanto_tables.state`.

## 5. Requisitos no funcionales previstos

Para una versión productiva deberán verificarse accesibilidad, diseño responsive, privacidad, seguridad de las políticas de base de datos, registros de auditoría, copias de seguridad, monitorización y comportamiento ante desconexiones. La demo no certifica estos requisitos.

## 6. Aviso de datos

La configuración actual de Supabase es únicamente para demostración: cualquier visitante puede leer y modificar datos mediante la clave pública. Usa datos ficticios y no guardes contraseñas, información operativa ni datos personales reales.
