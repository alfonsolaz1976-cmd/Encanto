# Guion de pruebas y recorridos de la demo

**Fecha de este guion:** 10 de diciembre de 2026
**Para qué sirve:** comprobar a mano que la demo funciona y tener un recorrido corto para enseñarla.
**Datos:** todo es ficticio. No uses datos reales: cualquiera con la clave pública puede leer el contacto y la dirección de los pedidos.

Marca cada casilla al hacerla. Si algo no sale como dice la columna «Debe pasar», anótalo con la hora y la pantalla.

---

## 0. Antes de empezar (5 minutos)

- [ ] **Arranca el servidor** desde la carpeta del proyecto: `python -m http.server 8000 --bind 127.0.0.1`. No abras los ficheros con `file://`: no funciona.
- [ ] **Web pública:** <http://127.0.0.1:8000/web_original/>
- [ ] **App de gestión:** <http://127.0.0.1:8000/index.html>
- [ ] **Recarga las dos con `Ctrl+F5`** para que el navegador no use una versión vieja.
- [ ] **La app dice «Supabase sincronizado» o «Supabase conectado»** (pantalla de elegir perfil, abajo). Si dice «Modo local» o «Sin conexión», para: falta `supabase/config.local.js` o la red.
- [ ] **Hora del día:** la hora de recogida ofrece huecos de las 12:00 a las 23:45, cada 15 minutos, y solo desde 30 minutos después de ahora. Pasadas las 23:15 no queda ninguno y no se puede pedir.
- [ ] **Fecha:** los menús publicados van **del 10 al 31 de diciembre, solo de lunes a viernes**. En enero «Menú del día» sale desactivado hasta que se publiquen más.
- [ ] **Base limpia:** en la app, Administración › Resumen no debe mostrar pedidos `WEB-…`. Los de ejemplo (`#1042` a `#1047`) sí.

**Tienes que saber esto antes de repetir pruebas:** el servidor admite como mucho **5 pedidos pendientes por teléfono o correo al día**. Al sexto sale «Demasiados pedidos pendientes; llama al restaurante». Para repetir, cambia el teléfono y el correo (por ejemplo `699000001`, `699000002`…).

---

## 1. Recorrido corto de demostración (10 minutos)

Es el que enseñaría a alguien que no conoce el proyecto. Cada paso lleva lo que hay que decir y lo que debe verse.

### 1.1 La web pública (2 min)

- [ ] Abre la web. **Debe verse:** portada naranja y negra, logo, «Sabores que reúnen», sin errores.
- [ ] Cambia el idioma arriba (Español → English → Français). **Debe pasar:** todos los textos cambian, también los nombres de platos y categorías.
- [ ] Baja a **Menú** (la carta). **Debe verse:** categorías con platos y precios; «Consultar» donde no hay precio.

### 1.2 Hacer un pedido de la carta, para recoger (3 min)

- [ ] En «Comidas para llevar», pulsa **Hacer pedido**.
- [ ] Rellena: nombre `Demo Uno`, teléfono `699000001`, correo `demo1@example.com`.
- [ ] En «Platos» deja **Carta** y pon cantidades (por ejemplo 2 Bravas y 1 Parrillada). **Debe pasar:** el total se actualiza al momento («Total: 39,00 €»).
- [ ] Elige una hora y **Recoger en el restaurante**. Pulsa **Enviar pedido**.
- [ ] **Debe verse:** «¡Gracias, Demo!» y «Hemos recibido tu pedido WEB-nnnn… ¿Quieres registrarte?». Dice **recibido**, nunca «confirmado».
- [ ] Pulsa **Sí, registrarme** (puedes poner una fecha de cumpleaños y una observación).

### 1.3 Hacer un pedido del menú del día, a domicilio (3 min)

- [ ] **Hacer pedido** otra vez. Pon otro nombre y teléfono (`Demo Dos`, `699000002`).
- [ ] En «Platos» elige **Menú del día**. **Debe pasar:** se oculta la carta y aparece «primero, segundo y postre por 14,50 € cada uno», un desplegable con el día y el número de menús.
- [ ] Elige un día. Elige primero, segundo y postre. Sube a **2 menús**. **Debe pasar:** salen dos bloques y el total es **29,00 €**.
- [ ] Elige **Llevar a casa** y escribe una dirección (calle, piso opcional, código postal de 5 cifras y localidad). Envía.
- [ ] **Debe verse:** «…para llevar a casa a las …».

### 1.4 La app de gestión (2 min)

- [ ] Abre la app y elige el perfil **Cocina**.
- [ ] **Debe verse:** los pedidos que acabas de hacer, con la marca **Web**, nombre, teléfono y correo, y para el de domicilio «Entrega: calle, CP localidad».
- [ ] Cambia el estado de un plato (Pendiente → Aceptado → En preparación → Listo).
- [ ] Si la app ya estaba abierta, **cambia de pestaña y vuelve**: debe salir el aviso «N pedidos web nuevos».

---

## 2. Pruebas completas de la web

### 2.1 Pedido: validaciones

| # | Haz esto | Debe pasar |
|---|---|---|
| W1 | Pulsa **Enviar pedido** sin rellenar nada | No se envía; el navegador marca los campos obligatorios |
| W2 | Rellena los datos, sin platos, y envía | «Elige al menos un plato» |
| W3 | Pon el teléfono `123` y envía | No se envía; avisa de que hacen falta al menos 9 cifras |
| W4 | Escribe `99` en la cantidad de un plato y sal del campo | El campo pasa a **20** (máximo) |
| W5 | Elige **A domicilio** sin dirección y envía | Avisa de calle, código postal de 5 cifras y localidad |
| W6 | Código postal `2800` (4 cifras) | No se envía |
| W7 | Pulsa **Cancelar** o `Esc` | El pedido se cierra sin enviar nada |
| W8 | Pulsa **Enviar pedido** dos o tres veces seguidas | Se crea **un solo** pedido; el botón dice «Enviando…» |

### 2.2 Menú del día

| # | Haz esto | Debe pasar |
|---|---|---|
| M1 | Elige **Menú del día** | Se oculta la carta; sale el precio fijo de 14,50 € |
| M2 | Mira el desplegable de días | Solo días de hoy en adelante, de lunes a viernes, hasta el 31/12 |
| M3 | Envía sin elegir los tres platos | «Elige primero, segundo y postre en cada menú» |
| M4 | Pon `50` en «Número de menús» y sal del campo | Pasa a **20** |
| M5 | Elige platos, cambia a **Carta** y vuelve a **Menú del día** | La elección se conserva |
| M6 | Pon 2 platos de la carta, cambia a **Menú del día** y envía un menú | El pedido lleva **solo el menú**: la carta no se mezcla |
| M7 | Elige un postre un día y cambia a otro día | Los desplegables se rehacen con los platos del nuevo día |
| M8 | Abre el pedido en inglés y en francés | Todo el bloque del menú está traducido |

### 2.3 Reconocer al cliente

Necesitas el teléfono de una ficha que ya exista. Míralo en la app: Administración › Clientes. Si no quieres usar uno de ejemplo, haz primero el recorrido 1.2 y regístrate: esa ficha vale.

| # | Haz esto | Debe pasar |
|---|---|---|
| C1 | En «Hacer pedido» escribe el teléfono de una ficha y sal del campo | Se rellenan **nombre y correo** de la ficha |
| C2 | Elige **Llevar a casa** | Se rellena la **dirección**, si la ficha ya la tiene |
| C3 | Envía el pedido | Sale «¡Hola de nuevo, …!» y **no** ofrece registrarse |
| C4 | Pon el teléfono con espacios (`699 000 001`) | Lo reconoce igual |
| C5 | Pon el correo en mayúsculas | Lo reconoce igual |
| C6 | Haz un pedido a domicilio sin ficha, regístrate en el popup y repite el pedido con ese teléfono | Se autorrellena la **dirección que pusiste antes** |

### 2.4 Reservas (`reservas.html`)

| # | Haz esto | Debe pasar |
|---|---|---|
| R1 | Envía el formulario vacío | No se envía |
| R2 | Teléfono `123` | No se envía |
| R3 | Rellena nombre, teléfono (9 cifras o más), fecha futura, hora y comensales | Sale «Tu reserva ya está guardada» (no «confirmada») |
| R4 | Mira la fecha mínima del selector | No permite fechas pasadas |
| R5 | Regístrate en el popup y haz otra reserva con el mismo teléfono | Sale «¡Hola de nuevo!» |
| R6 | Reserva para un día y hora en que ya hay mucha gente | **Se acepta igual.** No hay control de aforo (está pendiente) |

### 2.5 Contacto

| # | Haz esto | Debe pasar |
|---|---|---|
| K1 | Rellena el formulario con teléfono `123` | No se envía |
| K2 | Rellena todo bien y marca la casilla de privacidad | Sale el popup y el formulario se vacía |
| K3 | Envía un mensaje con el teléfono de una ficha existente | Saluda por el nombre |

### 2.6 Móvil

Abre las herramientas del navegador (`F12`) y activa la vista de móvil (390 px de ancho), o usa un teléfono real en la misma red.

- [ ] La web no se desplaza hacia los lados.
- [ ] El pedido cabe en la pantalla y los desplegables del menú se pueden tocar con el dedo.
- [ ] La página de reservas tampoco se desplaza hacia los lados.

---

## 3. Pruebas completas de la app de gestión

### 3.1 Pedidos de la web

| # | Haz esto | Debe pasar |
|---|---|---|
| A1 | Haz un pedido en la web y ve a Cocina › Producción | Aparece con la marca **Web**, nombre, teléfono y correo |
| A2 | Pedido a domicilio | Sale «Entrega: calle, piso, CP localidad» |
| A3 | Pedido para recoger | **No** sale línea de «Entrega» |
| A4 | App abierta, haz otro pedido en la web y vuelve a la pestaña de la app | Aviso «1 pedido web nuevo» y el pedido aparece sin recargar |
| A5 | Escribe algo en un campo (por ejemplo la reserva del cliente), deja que llegue un pedido nuevo y vuelve | **No se borra** lo que estabas escribiendo |
| A6 | Pedido de menú del día | Una línea «Menú del día · primero / segundo / postre», 1 unidad a 14,50 € |

### 3.2 Estados de los pedidos

| # | Haz esto | Debe pasar |
|---|---|---|
| E1 | Cambia un plato a **Listo** y otro a **Pendiente**, y pulsa **Actualizar pedido** | El plato **Listo** no retrocede; el otro avanza |
| E2 | Pulsa **Actualizar pedido** en un pedido **Entregado** | No cambia; avisa «ya está entregado» |
| E3 | Cambia estados, espera un momento y recarga la app | Los estados se conservan |
| E4 | Cambia el estado de un pedido web y vuelve a la pestaña | **No** vuelve atrás |

### 3.3 Seguimiento (perfil Cliente › Seguimiento)

- [ ] `#1042` lo encuentra.
- [ ] `1042` (sin la almohadilla) lo encuentra.
- [ ] `WEB-0001` (el id de un pedido web que acabas de hacer) lo encuentra, también en minúsculas.
- [ ] Un número que no existe (`WEB-9999`) avisa de que no se encuentra.
- [ ] El campo vacío avisa de que no se encuentra.

### 3.4 Recorrido por todos los perfiles

Pulsa «Cambiar perfil» y entra en cada uno. **En ninguna pantalla debe aparecer** `undefined`, `null` ni `NaN`.

- [ ] **Cliente:** carta, reserva y seguimiento.
- [ ] **Mesa:** plano de 12 mesas; elegir una mesa y **Nueva comanda**. El número de la comanda nueva es el siguiente al mayor que haya (con los pedidos de ejemplo, `#1048`), nunca `#NaN`.
- [ ] **Barra:** estados de las bebidas.
- [ ] **Cocina:** Producción y Menú semanal.
- [ ] **Administración:** Resumen, Carta, Clientes, Reservas y Proveedores.

### 3.5 Menú semanal (Cocina › Menú semanal)

- [ ] Elige la semana del 7 de diciembre. **Debe verse:** jueves 10 con Bravas, Parrillada de verduras y Torreznos de Soria en primeros, y los segundos y postres cargados.
- [ ] Los días 7, 8 y 9 salen vacíos: los menús empiezan el 10.
- [ ] **Cuidado:** si tienes la app abierta de antes de cargar menús por fuera, **recárgala antes de guardar** el menú semanal. Una copia vieja borra los menús que haya cargados.

### 3.6 Lo que la app NO muestra (no lo enseñes como si lo hiciera)

- La **dirección de las fichas de cliente**: está en una tabla cerrada. Sí se ve la dirección de entrega de cada pedido web.
- Los **mensajes del formulario de contacto**.
- Las **fichas creadas desde la web** se ven en Administración › Clientes, pero no se pueden borrar desde la app.

---

## 4. Seguridad: comprobaciones rápidas

No hacen falta para una demo, pero conviene saber qué cubre y qué no.

- [ ] En la web, escribe en el nombre `<b>hola</b>` y haz un pedido. En la app debe verse **como texto**, sin negrita.
- [ ] Un nombre con comillas, como `O'Brien", x`, se guarda y se muestra tal cual, sin romper nada.
- [ ] El precio siempre lo calcula el servidor: aunque alguien lo manipule en el navegador, se cobra el de la carta.

**Sigue abierto a propósito, por ser demo:**
- El tope de 5 pedidos se esquiva cambiando el formato del teléfono (`+34…`, con guiones, con puntos).
- Una persona puede colgar una reserva ajena de su propia ficha.
- Con la clave pública se puede leer el contacto y la dirección de los pedidos y comprobar si un teléfono es de un cliente.
- La librería `supabase-js` se carga sin versión fija ni comprobación de integridad.

---

## 5. Cosas que no son un fallo

| Lo que ves | Por qué |
|---|---|
| El pedido no pide confirmación al cliente | Nace «Pendiente» y lo acepta el restaurante |
| Sin ficha, el pedido no tiene cliente asociado | Se enlaza solo si la persona se registra después |
| Una dirección o un correo distintos a los de la ficha no la actualizan | La web solo **rellena huecos**; nunca sobrescribe un dato existente |
| «Menú del día» sale desactivado | No hay menú publicado de hoy en adelante |
| «No quedan horas de recogida» | Es tarde: la hora de recogida llega hasta las 23:45 y exige 30 minutos de margen |
| Un postre del menú sale en español en inglés y francés | Los platos del menú del día no tienen traducción; solo los de la carta |
| El orden de los pedidos cambia al guardar | Los de la app van primero y los web detrás, por orden de llegada |

---

## 6. Al terminar: dejar la base limpia

Cada pedido, reserva y ficha que hagas en la demo queda en la base. Para borrarlos, en el **SQL Editor de Supabase**:

```sql
delete from encanto_orders        where id like 'WEB-%';
delete from encanto_reservations  where id like 'RSV-WEB-%';
delete from encanto_clients       where id like 'CLI-WEB-%';
delete from encanto_contact_messages;
```

Los dos primeros se llevan por delante las líneas, el contacto y la dirección de cada pedido. El tercero se lleva las direcciones de las fichas. Los datos de ejemplo de la app (`#1042`…`#1047`, `RSV-201`…`RSV-205`, `CLI-001`…`CLI-009`) no se tocan.

Comprueba después, también en el SQL Editor, que no queda contacto suelto. Los dos deben dar 0:

```sql
select count(*) from encanto_web_order_info;
select count(*) from encanto_client_addresses;
```

---

## 7. Si algo falla

| Síntoma | Qué mirar |
|---|---|
| «Modo local: falta configurar Supabase» | Existe `supabase/config.local.js` y se carga (en la web, desde `../supabase/config.local.js`) |
| «Sin conexión a Supabase» | URL, clave, red corporativa y que `setup.sql` se haya ejecutado |
| `permission denied` al guardar | Falta ejecutar `setup.sql`; después `clientes_web.sql` |
| `encanto_norm_phone` denegada al guardar | El rol anónimo perdió permiso de ejecutar `encanto_norm_phone` o `encanto_norm_email` |
| Los pedidos web no aparecen en la app | No se ha ejecutado `clientes_web.sql` (falta `encanto_demo_web_orders`). La consola (`F12`) lo dice |
| «Demasiados pedidos pendientes» | Más de 5 pedidos con el mismo teléfono o correo en un día: usa otros |
| La web no tiene carta ni formularios | `config.local.js` no se carga: se está sirviendo solo `web_original/` o se abrió con `file://` |
| Scripts de prueba por línea de comandos con error de certificado | En esta red, `NODE_OPTIONS=--use-system-ca`. El navegador no se ve afectado |

**Orden de instalación del SQL:** primero `supabase/setup.sql`, después `supabase/clientes_web.sql`. Los dos se pueden repetir sin borrar datos, y hay que ejecutar los dos cada vez que cambien.

---

## 8. Lo que ya está comprobado y lo que no

**Comprobado el 10 de diciembre de 2026** contra la base de demostración y en Chrome real, con datos de prueba que se borraron: pedido de carta y de menú, validaciones, direcciones, guardado de la app, reservas, contacto, móvil emulado a 390 px, intentos de abuso y el orden de las listas. Son 258 comprobaciones; todas pasan.

**No comprobado:**
- Un lector de pantalla, ni Firefox ni Safari.
- Un teléfono real (el móvil se emuló en Chrome).
- Que la dirección del pedido **no salga repetida** en alguna pantalla: la persona responsable lo mencionó y no se pudo reproducir. Si lo ves, anota en qué pantalla.
- Que al borrar un pedido o una ficha desaparezcan también su contacto y su dirección (las dos consultas del apartado 6).
- La **reserva sin hueco**: avisar y ofrecer otras horas ese día. Está pendiente y primero hay que definir qué cuenta como «hueco».
