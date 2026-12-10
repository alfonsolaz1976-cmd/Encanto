# Encanto del Norte

Prototipo web para la gestión de un restaurante y una web pública informativa. La aplicación operativa y la web pública comparten el catálogo de una base de datos Supabase de demostración.

> **Estado:** demo funcional. No es un sistema de producción ni debe usarse con datos personales o pedidos reales.

## Ejecutar en local

No hay proceso de compilación ni dependencias locales. Se recomienda servir el repositorio por HTTP para que funcionen los scripts y las llamadas a Supabase:

```bash
python3 -m http.server 8000
```

Abre:

- Aplicación de gestión: <http://localhost:8000/index.html>
- Web pública: <http://localhost:8000/web_original/>
- Página de reservas: <http://localhost:8000/web_original/reservas.html>

Detén el servidor con `Ctrl+C`. Consulta [Configuración de Supabase](docs/CONFIGURACION_SUPABASE.md) para conectar una copia local.

## Qué incluye

- **Aplicación de gestión** en `index.html`: perfiles simulados de Cliente, Mesa, Barra, Cocina y Administración.
- **Operaciones de sala:** plano de 12 mesas, comandas y estado de mesa. La mesa pasa a `Terminado` cuando todos sus platos activos de Cocina están en `Listo`.
- **Cocina y Barra:** estados por línea de pedido y separación por estación. Cocina puede planificar menús semanales y generar necesidades de compra al rechazar un plato por falta de existencias.
- **Administración:** carta, clientes, reservas, proveedores y necesidades de compra.
- **Web pública** en `web_original/`: portada, carta desde Supabase, selector Español/Inglés/Francés, formulario de reservas conectado a la agenda de Administración y **pedido para llevar** (de la carta o del menú del día, recogiendo o a domicilio).
- **Reconocimiento de clientes:** al reservar, contactar o pedir, la web reconoce por teléfono o correo si ya hay ficha, saluda y completa los datos que faltan, o ofrece registrarse.

Las solicitudes enviadas desde la web se guardan en Supabase como `Pendiente` y aparecen en la agenda de Administración; el restaurante debe revisarlas y confirmarlas. Los pedidos web (`WEB-nnnn`) llegan a la aplicación de gestión, marcados como «Web» y con el contacto y la dirección de entrega, en la tabla de pedidos y en Cocina. Son datos de demostración, no reservas ni pedidos reales. El formulario de contacto guarda los mensajes en Supabase, pero no los envía por email ni los muestra la aplicación.

## Supabase

La demo usa `supabase/setup.sql` para el esquema y las funciones de persistencia, y `supabase/clientes_web.sql` (después del anterior) para los clientes, los pedidos y los mensajes de la web. Hay que ejecutar los dos, en ese orden, cada vez que cambien. La configuración local se guarda en `supabase/config.local.js`, que está excluido de Git. No añadas claves de servicio ni contraseñas al repositorio. La configuración actual y sus límites se describen en [Configuración de Supabase](docs/CONFIGURACION_SUPABASE.md).

La base actualmente conectada es de **demostración** y permite acceso anónimo de lectura y escritura. No la uses con datos reales. La producción está aplazada; cualquier despliegue productivo deberá utilizar un proyecto Supabase separado, autenticación y políticas de acceso revisadas.

## Documentación

- [Estado del proyecto](docs/ESTADO_PROYECTO.md): qué está implementado, límites y trabajo pendiente.
- [Guía de uso](docs/GUIA_DE_USO.md): operaciones disponibles por perfil.
- [Configuración de Supabase](docs/CONFIGURACION_SUPABASE.md): instalación local, esquema y diagnóstico.
- [Arquitectura](docs/ARQUITECTURA.md): componentes, persistencia y límites técnicos.
- [Requisitos funcionales](docs/REQUISITOS_FUNCIONALES.md): alcance actual y requisitos pendientes.

## Estructura principal

- `index.html`: aplicación operativa autocontenida.
- `web_original/`: web pública, estilos, traducciones y página de reservas.
- `supabase/setup.sql`: esquema relacional, políticas de demo y funciones de carga/guardado.
- `supabase/clientes_web.sql`: clientes, direcciones, pedidos y mensajes de la web, y las funciones que usan la web y la aplicación de gestión.
- `supabase/config.example.js`: plantilla no sensible para la configuración local.
