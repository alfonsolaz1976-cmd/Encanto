# Guía de uso de la demo

La aplicación operativa se abre desde `index.html`. Selecciona un perfil en la pantalla inicial. La selección es solo una simulación visual: no hay inicio de sesión ni permisos reales.

## Cliente

- Consulta la carta y añade productos al carrito.
- Selecciona la modalidad disponible en la pantalla y confirma para crear un pedido de demostración.
- Usa la pestaña de seguimiento para consultar los pedidos de ejemplo.
- El formulario de reserva crea una solicitud pendiente en la agenda compartida de la demo.

Los pedidos y las reservas no se envían al restaurante como operaciones reales ni implican pagos o confirmación de disponibilidad.

## Mesa

- Selecciona una mesa en el plano para ver su estado y las comandas asociadas.
- Usa **Nueva comanda** o **Añadir comanda** para incorporar productos y cantidades.
- Los platos se envían a Cocina y las bebidas a Barra según la categoría del producto.
- La mesa pasa a `Terminado` cuando todos sus platos activos de Cocina están en `Listo`.
- Al añadir un nuevo plato desde Mesa, la mesa vuelve a `Ocupada` mientras el plato está pendiente.

## Cocina

- Cambia el estado de cada plato de forma independiente.
- Los estados incluyen pendiente, aceptado, en preparación y listo.
- Rechazar un plato por falta de existencias requiere un proveedor activo; la demo marca el producto como no disponible y crea una necesidad de compra.
- En **Menú semanal**, introduce hasta tres opciones de primeros, segundos y postres para cada día y guarda la semana. Lo que publiques ahí es lo que el cliente puede elegir en «Menú del día» al hacer un pedido en la web. Si has cargado menús por fuera de la aplicación, recárgala antes de guardar, o se borrarán.

## Barra

- Actualiza cada bebida por separado.
- **Añadir bebida** permite registrar una bebida de carta o una petición manual y asignarla a una mesa, recogida o domicilio.
- Las bebidas de una mesa con una comanda activa se agregan a esa comanda.

## Administración

- **Carta:** crea o edita productos, categorías, precios y disponibilidad.
- **Agenda de reservas:** consulta solicitudes por fecha y cambia su estado entre pendiente, confirmada y cancelada.
- **Clientes y enlaces:** consulta fichas asociadas a pedidos; los enlaces de WhatsApp o correo abren borradores manuales.
- **Proveedores:** gestiona el directorio y las necesidades de compra de demostración.
- El resumen contiene indicadores ilustrativos y no equivale a informes contables.

## Web pública

En `web_original/` se puede consultar la información del restaurante y la carta cargada desde Supabase. El selector permite Español, Inglés y Francés. En `reservas.html`, completa nombre, teléfono (obligatorio), correo (opcional), fecha, hora y comensales para enviar una solicitud a Supabase. Administración la verá en **Agenda de reservas** con estado `Pendiente`; debe revisarla y confirmarla. Si la app ya estaba abierta, vuelve a ella para que actualice las nuevas solicitudes. El formulario de contacto guarda el mensaje en Supabase, pero no lo envía por email ni lo muestra la aplicación.

Si el teléfono o el correo pertenecen a una ficha, la web saluda por el nombre y completa en la ficha los datos que faltan; si no, ofrece registrarse.

### Hacer un pedido

En «Comidas para llevar», **Hacer pedido** abre el formulario. Escribe nombre, teléfono y correo (si ya hay ficha, se rellenan solos el nombre y la dirección al salir de esos campos). En «Platos» elige **Carta** o **Menú del día**:

- **Carta:** cantidad de cada plato, de 0 a 20.
- **Menú del día:** el día (solo los que tienen menú publicado), cuántos menús y, para cada uno, primero, segundo y postre. Son 14,50 € por menú. Si no hay menús publicados, la opción aparece desactivada.

Después elige recoger en el restaurante (con la hora) o llevar a casa (con la dirección). El pedido llega como **Pendiente**: el restaurante lo revisa y lo acepta.

### Ver los pedidos web en la aplicación

Los pedidos de la web (`WEB-nnnn`) aparecen en la tabla de pedidos y en Cocina, con la marca **Web**, el nombre, el teléfono, el correo y, si es a domicilio, la dirección de entrega. Entran al abrir la aplicación y al volver a su pestaña, con un aviso. Cambiar el estado de sus platos funciona como en cualquier otro pedido y no se pierde al volver a la pestaña.

## Datos de prueba

Los cambios realizados en la aplicación y las solicitudes del formulario público se guardan en Supabase y son compartidos por las sesiones conectadas. Usa únicamente información ficticia. No hay sincronización en tiempo real para los demás cambios operativos.
