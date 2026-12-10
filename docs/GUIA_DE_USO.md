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
- En **Menú semanal**, introduce hasta tres opciones de primeros, segundos y postres para cada día y guarda la semana.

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

En `web_original/` se puede consultar la información del restaurante y la carta cargada desde Supabase. El selector permite Español, Inglés y Francés. En `reservas.html`, completa nombre, teléfono o correo, fecha, hora y comensales para enviar una solicitud a Supabase. Administración la verá en **Agenda de reservas** con estado `Pendiente`; debe revisarla y confirmarla. Si la app ya estaba abierta, vuelve a ella para que actualice las nuevas solicitudes. El formulario de contacto es de muestra y no envía datos.

## Datos de prueba

Los cambios realizados en la aplicación y las solicitudes del formulario público se guardan en Supabase y son compartidos por las sesiones conectadas. Usa únicamente información ficticia. No hay sincronización en tiempo real para los demás cambios operativos.
