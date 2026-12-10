const locales = window.ENCANTO_TRANSLATIONS;
const languageSelect = document.querySelector("#language-select");
const languageStorageKey = "encanto-language";
const languageCodes = ["es", "en", "fr"];
let currentLanguage = getSavedLanguage();
let loadedMenuCategories = null;
let menuLoadState = "loading";
let menuAvailableCount = 0;
let contactStatusKey = "form.demo";
let contactSubmitting = false;
let bookingStatusKey = "";
let greeting = null;
let bookingSubmitting = false;

function getSavedLanguage() {
  try {
    const savedLanguage = window.localStorage.getItem(languageStorageKey);
    return languageCodes.includes(savedLanguage) ? savedLanguage : "es";
  } catch (error) {
    console.warn("No se pudo leer el idioma guardado:", error);
    return "es";
  }
}

function translate(key, replacements = {}) {
  const value = locales?.[currentLanguage]?.ui?.[key]
    ?? locales?.es?.ui?.[key]
    ?? key;
  return Object.entries(replacements).reduce(
    (result, [name, replacement]) => result.replaceAll(`{${name}}`, String(replacement)),
    value,
  );
}

function applyLanguage(language, persist = true) {
  currentLanguage = languageCodes.includes(language) ? language : "es";
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translate(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((element) => {
    element.alt = translate(element.dataset.i18nAlt);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", translate(element.dataset.i18nAriaLabel));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = translate(element.dataset.i18nPlaceholder);
  });

  if (languageSelect) {
    languageSelect.value = currentLanguage;
  }

  if (persist) {
    try {
      window.localStorage.setItem(languageStorageKey, currentLanguage);
    } catch (error) {
      console.warn("No se pudo guardar el idioma seleccionado:", error);
    }
  }

  if (menuToggle) {
    updateMenuToggleLabel();
  }
  if (contactStatus) {
    updateContactStatus();
  }
  updateBookingStatus();
  renderGreeting();
  if (typeof orderDialog !== "undefined" && orderDialog?.open) {
    buildOrderMenu();
    applyOrderKind();
    buildPickupTimes();
    applyOrderMode();
    renderOrderSummary();
    renderOrderError();
  }
  if (menuStatus) {
    updateMenuStatus();
  }
  if (loadedMenuCategories) {
    renderDatabaseMenu();
  }
}

function updateMenuToggleLabel() {
  if (!menuToggle || !menuToggleText) {
    return;
  }

  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-label", translate(isOpen ? "nav.close" : "nav.open"));
  menuToggleText.textContent = translate(isOpen ? "nav.mobileClose" : "nav.mobileMenu");
}

const menuToggle = document.querySelector(".nav-toggle");
const primaryNavigation = document.querySelector("#primary-navigation");
const menuToggleText = menuToggle?.querySelector(".nav-toggle-text");

if (menuToggle && primaryNavigation) {
  const mobileViewport = window.matchMedia("(max-width: 42rem)");

  const setMenuOpen = (isOpen) => {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    updateMenuToggleLabel();
    primaryNavigation.classList.toggle("is-open", isOpen);
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  primaryNavigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  mobileViewport.addEventListener("change", (event) => {
    if (!event.matches) {
      setMenuOpen(false);
    }
  });
}

const greetingDialog = document.querySelector("#greeting-dialog");
const greetingTitle = document.querySelector("#greeting-title");
const greetingText = document.querySelector("#greeting-text");
const greetingClose = document.querySelector("#greeting-close");
const greetingForm = document.querySelector("#greeting-form");
const greetingBirth = document.querySelector("#greeting-birth");
const greetingNotes = document.querySelector("#greeting-notes");
const greetingStatus = document.querySelector("#greeting-status");
const greetingRegister = document.querySelector("#greeting-register");
const greetingSkip = document.querySelector("#greeting-skip");

function orderResultText(order) {
  const parts = [
    translate(order.delivery ? "greeting.orderReceivedDelivery" : "greeting.orderReceived", {
      id: order.orderId,
      time: order.time,
    }),
    order.unpriced
      ? translate("greeting.orderTotalUnpriced", { total: formatPrice(order.total) })
      : translate("greeting.orderTotal", { total: formatPrice(order.total) }),
  ];
  return parts.join(" ");
}

function firstNameOf(fullName) {
  return String(fullName ?? "").trim().split(/\s+/)[0] || "";
}

// Diálogo modal nativo (foco atrapado, Esc para cerrar, foco devuelto al botón de envío).
// Tres modos: "welcome" (cliente con ficha), "register" (ofrece registrarse) y "done".
function renderGreeting() {
  if (!greeting || !greetingDialog) {
    return;
  }
  const { mode, kind, name, knownName } = greeting;
  let title;
  let text;
  if (mode === "welcome") {
    title = translate("greeting.title", { name });
    text = kind === "order"
      ? orderResultText(greeting.order)
      : translate(kind === "booking" ? "greeting.booking" : "greeting.contact");
    const added = greeting.added || {};
    if (added.phone || added.email) {
      const what = [
        added.phone ? translate("greeting.fieldPhone") : "",
        added.email ? translate("greeting.fieldEmail") : "",
      ].filter(Boolean).join(` ${translate("greeting.and")} `);
      text += ` ${translate("greeting.added", { what })}`;
    }
  } else if (mode === "done") {
    title = translate("greeting.doneTitle", { name });
    text = translate("greeting.doneText");
  } else {
    title = knownName
      ? translate("greeting.title", { name: knownName })
      : translate("greeting.titleNew", { name });
    text = kind === "order"
      ? `${orderResultText(greeting.order)} ${translate("greeting.orderRegister")}`
      : translate(kind === "booking" ? "greeting.bookingNew" : "greeting.contactNew");
  }
  greetingTitle.textContent = title;
  greetingText.textContent = text;

  const registering = mode === "register";
  greetingForm.hidden = !registering;
  greetingClose.hidden = registering;
  greetingClose.textContent = translate("greeting.close");
  greetingRegister.textContent = translate(greeting.busy ? "greeting.registering" : "greeting.register");
  greetingRegister.disabled = Boolean(greeting.busy);
  greetingSkip.textContent = translate("greeting.skip");
  greetingStatus.textContent = greeting.statusKey ? translate(greeting.statusKey) : "";
}

// Devuelve true si se ha abierto el diálogo. Con cliente con ficha saluda; sin ficha
// pregunta si quiere registrarse. Si el navegador no soporta <dialog>, no hace nada y el
// formulario muestra su mensaje normal.
function presentGreeting(context, known, added = null) {
  if (!greetingDialog || typeof greetingDialog.showModal !== "function") {
    return false;
  }
  if (known?.id) {
    greeting = { mode: "welcome", kind: context.kind, name: known.firstName, added };
  } else {
    greeting = {
      mode: "register",
      kind: context.kind,
      name: firstNameOf(context.fullName),
      knownName: known?.firstName || "",
      context,
    };
    greetingForm.reset();
    greetingBirth.max = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  }
  renderGreeting();
  if (!greetingDialog.open) {
    greetingDialog.showModal();
  }
  return true;
}

// Si el cliente tiene ficha, se completan en ella los datos que acaba de escribir y que
// faltaban (solo huecos: nunca se sobrescribe lo que ya hay). Devuelve qué se ha añadido.
async function completeKnownClient(client, { reservationId = null, kind, phone, email }) {
  if (!email && !phone) {
    return { phone: false, email: false };
  }
  try {
    const { data, error } = await client.rpc("encanto_public_complete_client", {
      p_reservation_id: reservationId,
      p_link_contact: kind === "contact",
      p_phone: phone || "",
      p_email: email || "",
    });
    if (error) {
      throw error;
    }
    const row = Array.isArray(data) ? data[0] : data;
    return { phone: Boolean(row?.filled_phone), email: Boolean(row?.filled_email) };
  } catch (error) {
    console.warn("No se pudo completar la ficha del cliente:", error);
    return { phone: false, email: false };
  }
}

async function registerClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("Supabase no está configurado");
  }
  const { context } = greeting;
  const { error } = await client.rpc("encanto_public_register_client", {
    p_name: context.fullName,
    p_phone: context.phone || "",
    p_email: context.email || "",
    p_birth_date: greetingBirth.value || null,
    p_observations: greetingNotes.value.trim(),
    p_reservation_id: context.reservationId ?? null,
    p_link_contact: context.kind === "contact",
    p_order_id: context.orderId ?? null,
  });
  if (error) {
    throw error;
  }
}

if (greetingDialog && greetingClose && greetingForm) {
  greetingClose.addEventListener("click", () => greetingDialog.close());
  greetingSkip.addEventListener("click", () => greetingDialog.close());
  greetingDialog.addEventListener("click", (event) => {
    // Pedir datos con un clic fuera que cierre sin querer sería molesto: solo en modo aviso.
    if (event.target === greetingDialog && greeting?.mode !== "register") {
      greetingDialog.close();
    }
  });
  greetingDialog.addEventListener("close", () => {
    // El botón de envío estaba desactivado al abrirse el diálogo: se devuelve el foco a mano.
    const trigger = greeting?.kind === "booking"
      ? bookingSubmitButton
      : greeting?.kind === "order"
        ? document.querySelector("#order-open")
        : contactSubmitButton;
    greeting = null;
    trigger?.focus();
  });
  greetingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!greeting || greeting.busy) {
      return;
    }
    greeting.busy = true;
    greeting.statusKey = "";
    renderGreeting();
    try {
      await registerClient();
      greeting = { ...greeting, mode: "done", busy: false, statusKey: "" };
      renderGreeting();
      greetingClose.focus();
    } catch (error) {
      console.error("No se pudo registrar al cliente:", error);
      greeting.busy = false;
      greeting.statusKey = "greeting.registerError";
      renderGreeting();
    }
  });
}

// ---- Pedido para llevar ---------------------------------------------------------------
// El servidor (encanto_public_place_order) valida y calcula todo: los precios salen de la
// carta y no de lo que mande el navegador. Aquí solo se recogen los datos y se muestra.
const orderDialog = document.querySelector("#order-dialog");
const orderOpen = document.querySelector("#order-open");
const orderForm = document.querySelector("#order-form");
const orderMenu = document.querySelector("#order-menu");
const orderTime = document.querySelector("#order-time");
const orderSummary = document.querySelector("#order-summary");
const orderError = document.querySelector("#order-error");
const orderSubmit = document.querySelector("#order-submit");
const orderQuantities = new Map();
// Menu del dia: precio fijo (el servidor aplica el mismo y es el que manda), dias con menu
// publicado y la eleccion de cada menu del pedido.
const DAILY_MENU_PRICE = 14.5;
let dailyMenuDays = null; // null = sin cargar; [] = no hay menu publicado
let dailyMenuChoices = [];
let orderSubmitting = false;
// Se incrementa cada vez que se abre el pedido: distingue "el mismo pedido" de uno nuevo.
let orderSession = 0;
let orderErrorKey = "";

function formatPrice(value) {
  return currencyFormatters[currentLanguage].format(value);
}

function orderKind() {
  return orderForm?.elements.namedItem("kind")?.value === "menu" ? "menu" : "carta";
}

function orderTotals() {
  let total = 0;
  let lines = 0;
  let unpriced = false;
  if (orderKind() === "menu") {
    return { total: DAILY_MENU_PRICE * dailyMenuChoices.length, lines: dailyMenuChoices.length, unpriced: false };
  }
  for (const category of loadedMenuCategories ?? []) {
    for (const product of category.products) {
      const quantity = orderQuantities.get(product.id) ?? 0;
      if (!quantity) {
        continue;
      }
      lines += 1;
      if (Number.isFinite(Number(product.price)) && product.price !== null) {
        total += Number(product.price) * quantity;
      } else {
        unpriced = true;
      }
    }
  }
  return { total, lines, unpriced };
}

function renderOrderSummary() {
  if (!orderSummary) {
    return;
  }
  const { total, lines, unpriced } = orderTotals();
  if (!lines) {
    orderSummary.textContent = translate("order.empty");
    return;
  }
  orderSummary.textContent = `${translate("order.total")}: ${formatPrice(total)}${
    unpriced ? ` ${translate("order.unpriced")}` : ""
  }`;
}

function renderOrderError() {
  if (orderError) {
    orderError.textContent = orderErrorKey ? translate(orderErrorKey) : "";
  }
  if (orderSubmit) {
    orderSubmit.disabled = orderSubmitting;
    orderSubmit.textContent = translate(orderSubmitting ? "order.sending" : "order.submit");
  }
}

function buildOrderMenu() {
  if (!orderMenu || !loadedMenuCategories) {
    return;
  }
  const groups = loadedMenuCategories
    .filter((category) => category.products.length)
    .map((category) => {
      const group = document.createElement("fieldset");
      group.className = "order-group";
      const legend = document.createElement("legend");
      legend.textContent = locales?.[currentLanguage]?.categories?.[category.name] ?? category.name;
      group.append(legend);
      category.products.forEach((product) => {
        const row = document.createElement("div");
        row.className = "order-row";
        const label = document.createElement("label");
        label.htmlFor = `order-qty-${product.id}`;
        const name = document.createElement("span");
        name.className = "order-dish";
        name.textContent = locales?.[currentLanguage]?.dishes?.[product.name]?.name ?? product.name;
        const price = document.createElement("span");
        price.className = "order-price";
        price.textContent = Number.isFinite(Number(product.price)) && product.price !== null
          ? formatPrice(Number(product.price))
          : translate("menu.priceToConsult");
        label.append(name, price);
        const input = document.createElement("input");
        input.id = `order-qty-${product.id}`;
        input.type = "number";
        input.min = "0";
        input.max = "20";
        input.step = "1";
        input.inputMode = "numeric";
        input.value = String(orderQuantities.get(product.id) ?? 0);
        input.addEventListener("input", () => {
          const quantity = Math.max(0, Math.min(20, Math.floor(Number(input.value) || 0)));
          if (quantity) {
            orderQuantities.set(product.id, quantity);
          } else {
            orderQuantities.delete(product.id);
          }
          renderOrderSummary();
        });
        // Al salir del campo se muestra la cantidad realmente pedida (p. ej. 99 pasa a 20).
        input.addEventListener("change", () => {
          input.value = String(orderQuantities.get(product.id) ?? 0);
        });
        row.append(label, input);
        group.append(row);
      });
      return group;
    });
  orderMenu.replaceChildren(...groups);
}

const dailyMenuUnavailable = new Set();

function dailyCourseOptions(day, course) {
  return [1, 2, 3].map((n) => day?.[`${course}${n}`]).filter((dish) => dish && !dailyMenuUnavailable.has(dish));
}

function selectedDailyDay() {
  const date = document.querySelector("#order-daily-date")?.value;
  return (dailyMenuDays ?? []).find((day) => day.date === date) ?? null;
}

function buildDailyMenus() {
  const box = document.querySelector("#order-daily-menus");
  const countInput = document.querySelector("#order-daily-count");
  if (!box || !countInput) {
    return;
  }
  const day = selectedDailyDay();
  const count = Math.max(1, Math.min(20, Math.floor(Number(countInput.value) || 1)));
  // Si el campo esta en edicion se respeta lo que se teclea; al salir se corrige (ver "change").
  if (document.activeElement !== countInput) {
    countInput.value = String(count);
  }
  const previous = dailyMenuChoices;
  dailyMenuChoices = Array.from({ length: count }, (_, i) => ({ ...(previous[i] ?? {}) }));
  const courses = [["first", "order.menuFirst"], ["second", "order.menuSecond"], ["dessert", "order.menuDessert"]];
  const cards = dailyMenuChoices.map((choice, index) => {
    const card = document.createElement("div");
    card.className = "order-daily-menu";
    const title = document.createElement("strong");
    title.textContent = translate("order.menuNumber", { n: index + 1 });
    card.append(title);
    for (const [course, labelKey] of courses) {
      const options = dailyCourseOptions(day, course);
      if (!options.length) {
        // Ese dia no ofrece este plato: se descarta la eleccion de otro dia, o se enviaria.
        delete choice[course];
        continue;
      }
      const field = document.createElement("div");
      field.className = "form-field";
      const label = document.createElement("label");
      label.htmlFor = `order-daily-${index}-${course}`;
      label.textContent = translate(labelKey);
      const select = document.createElement("select");
      select.id = `order-daily-${index}-${course}`;
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = "—";
      select.append(blank, ...options.map((dish) => {
        const option = document.createElement("option");
        option.value = dish;
        option.textContent = dish;
        return option;
      }));
      if (choice[course] && options.includes(choice[course])) {
        select.value = choice[course];
      } else {
        delete choice[course];
      }
      select.addEventListener("change", () => {
        if (select.value) {
          choice[course] = select.value;
        } else {
          delete choice[course];
        }
      });
      field.append(label, select);
      card.append(field);
    }
    return card;
  });
  box.replaceChildren(...cards);
}

function formatMenuDay(date) {
  const parsed = new Date(`${date}T12:00:00`);
  const text = parsed.toLocaleDateString(currentLanguage, { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Muestra la carta o el menu del dia segun lo elegido, y deja el boton de menu inhabilitado
// si no hay ningun dia publicado.
function applyOrderKind() {
  const menu = orderKind() === "menu";
  const daily = document.querySelector("#order-daily");
  if (daily) {
    daily.hidden = !menu;
  }
  if (orderMenu) {
    orderMenu.hidden = menu;
  }
  const kindMenu = document.querySelector("#order-kind-menu");
  if (kindMenu) {
    kindMenu.disabled = Array.isArray(dailyMenuDays) && dailyMenuDays.length === 0;
  }
  const note = document.querySelector("#order-daily-note");
  if (note) {
    note.textContent = Array.isArray(dailyMenuDays) && dailyMenuDays.length === 0
      ? translate("order.menuNone")
      : translate("order.menuNote", { price: formatPrice(DAILY_MENU_PRICE) });
  }
  const dateSelect = document.querySelector("#order-daily-date");
  if (dateSelect) {
    const previous = dateSelect.value;
    dateSelect.replaceChildren(...(dailyMenuDays ?? []).map((day) => {
      const option = document.createElement("option");
      option.value = day.date;
      option.textContent = formatMenuDay(day.date);
      return option;
    }));
    if (previous && [...dateSelect.options].some((option) => option.value === previous)) {
      dateSelect.value = previous;
    }
  }
  if (menu) {
    buildDailyMenus();
  }
}

// Dias con menu publicado de hoy en adelante (el servidor vuelve a comprobarlo al pedir).
async function loadDailyMenuDays() {
  const client = getSupabaseClient();
  if (!client) {
    return;
  }
  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const limit = new Date(today);
  limit.setDate(limit.getDate() + 14);
  try {
    const [days, unavailable] = await Promise.all([
      client.from("encanto_weekly_menu_days")
        .select("week_start, service_date, first1, first2, first3, second1, second2, second3, dessert1, dessert2, dessert3")
        .gte("service_date", iso(today))
        .lte("service_date", iso(limit))
        .order("service_date")
        .order("week_start", { ascending: false }),
      client.from("encanto_unavailable_menu_items").select("name"),
    ]);
    if (days.error || unavailable.error) {
      throw days.error || unavailable.error;
    }
    dailyMenuUnavailable.clear();
    unavailable.data.forEach((item) => dailyMenuUnavailable.add(item.name));
    const seen = new Set();
    dailyMenuDays = days.data
      .filter((row) => (seen.has(row.service_date) ? false : seen.add(row.service_date)))
      .map((row) => ({ ...row, date: row.service_date }))
      .filter((day) => ["first", "second", "dessert"].some((course) => dailyCourseOptions(day, course).length));
  } catch (error) {
    console.warn("No se pudo cargar el menú del día:", error);
    dailyMenuDays = [];
  }
  if (orderDialog?.open) {
    applyOrderKind();
    renderOrderSummary();
  }
}

function buildPickupTimes() {
  if (!orderTime) {
    return;
  }
  const previous = orderTime.value;
  const options = [];
  // Cada 15 minutos entre las 12:00 y las 23:45; hoy solo desde 30 minutos después de ahora.
  const now = new Date();
  const earliest = now.getHours() * 60 + now.getMinutes() + 30;
  for (let minutes = 12 * 60; minutes < 24 * 60; minutes += 15) {
    if (minutes < earliest) {
      continue;
    }
    const label = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    const option = document.createElement("option");
    option.value = label;
    option.textContent = label;
    options.push(option);
  }
  if (!options.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = translate("order.noSlots");
    options.push(option);
  }
  orderTime.replaceChildren(...options);
  if (previous && [...orderTime.options].some((option) => option.value === previous)) {
    orderTime.value = previous;
  }
}

function openOrderDialog() {
  if (!orderDialog || typeof orderDialog.showModal !== "function") {
    return;
  }
  if (!loadedMenuCategories) {
    orderErrorKey = "order.menuNotReady";
  } else {
    orderErrorKey = "";
  }
  orderSession += 1;
  orderQuantities.clear();
  dailyMenuChoices = [];
  orderForm.reset();
  lastPrefillKey = "";
  prefillRequest += 1;
  orderPrefill.textContent = "";
  applyOrderMode();
  buildOrderMenu();
  applyOrderKind();
  loadDailyMenuDays();
  buildPickupTimes();
  renderOrderSummary();
  renderOrderError();
  orderDialog.showModal();
}

function closeOrderDialog() {
  if (orderDialog?.open) {
    orderDialog.close();
  }
}

// ---- Autorrelleno desde la ficha ---------------------------------------------------------
// Al salir del campo de teléfono o de correo, si pertenece a una ficha se cargan en el
// formulario sus datos, incluida la dirección. Solo se rellenan los campos vacíos: nunca se
// pisa lo que la persona ya ha escrito. Si la consulta falla, el formulario sigue igual.
const orderPrefill = document.querySelector("#order-prefill");
let prefillRequest = 0;
let lastPrefillKey = "";

function orderMode() {
  return orderForm?.elements.namedItem("mode").value === "delivery" ? "delivery" : "pickup";
}

function applyOrderMode() {
  const delivery = orderMode() === "delivery";
  const address = document.querySelector("#order-address");
  if (address) {
    address.hidden = !delivery;
  }
  for (const name of ["street", "postal", "city"]) {
    const input = orderForm.elements.namedItem(name);
    input.required = delivery;
  }
  const label = document.querySelector("#order-time-label");
  if (label) {
    label.textContent = translate(delivery ? "order.timeDelivery" : "order.timePickup");
  }
}

function fillIfEmpty(name, value) {
  const input = orderForm.elements.namedItem(name);
  if (input && value && !input.value.trim()) {
    input.value = value;
    return true;
  }
  return false;
}

async function prefillOrderFromClient() {
  const phone = normalizePhone(orderForm.elements.namedItem("phone").value);
  const email = orderForm.elements.namedItem("email").value.trim();
  const usablePhone = phone.length >= 9 ? phone : "";
  const usableEmail = email.includes("@") ? email : "";
  if (!usablePhone && !usableEmail) {
    return;
  }
  const key = `${usablePhone}|${usableEmail.toUpperCase()}`;
  if (key === lastPrefillKey) {
    return;
  }
  lastPrefillKey = key;
  const client = getSupabaseClient();
  if (!client) {
    return;
  }
  const request = ++prefillRequest;
  try {
    const { data, error } = await client.rpc("encanto_public_client_profile", {
      p_phone: usablePhone,
      p_email: usableEmail,
    });
    if (error) {
      throw error;
    }
    const profile = Array.isArray(data) ? data[0] : data;
    // Si mientras tanto se abrió otra consulta o se cerró el diálogo, se descarta esta.
    if (!profile || request !== prefillRequest || !orderDialog.open) {
      return;
    }
    let filled = false;
    filled = fillIfEmpty("name", profile.full_name) || filled;
    filled = fillIfEmpty("phone", profile.phone) || filled;
    filled = fillIfEmpty("email", profile.email) || filled;
    const hasAddress = Boolean(profile.street && profile.postal_code && profile.city);
    if (hasAddress) {
      const wasHidden = orderForm.elements.namedItem("street").value.trim() === "";
      filled = fillIfEmpty("street", profile.street) || filled;
      filled = fillIfEmpty("extra", profile.extra) || filled;
      filled = fillIfEmpty("postal", profile.postal_code) || filled;
      filled = fillIfEmpty("city", profile.city) || filled;
      orderPrefill.textContent = translate(wasHidden ? "order.prefillAddress" : "order.prefilled");
    } else {
      orderPrefill.textContent = filled ? translate("order.prefilled") : "";
    }
    renderOrderSummary();
  } catch (error) {
    console.warn("No se pudo cargar la ficha del cliente:", error);
  }
}

async function submitOrder(event) {
  event.preventDefault();
  if (orderSubmitting) {
    return;
  }
  orderErrorKey = "";
  if (!orderForm.reportValidity()) {
    return;
  }
  const field = (name) => orderForm.elements.namedItem(name).value.trim();
  const name = field("name");
  const phone = normalizePhone(field("phone"));
  const email = field("email");
  const time = field("time");
  const delivery = orderMode() === "delivery";
  const street = field("street");
  const extra = field("extra");
  const postal = field("postal");
  const city = field("city");
  if (delivery && (!street || !city || !/^[0-9]{5}$/.test(postal))) {
    orderErrorKey = "order.errorAddress";
  } else if (phone.length < 9) {
    orderErrorKey = "order.errorPhone";
  } else if (!time) {
    orderErrorKey = "order.noSlots";
  } else if (orderKind() === "menu") {
    const day = selectedDailyDay();
    const needed = ["first", "second", "dessert"].filter((course) => dailyCourseOptions(day, course).length);
    if (!day || !dailyMenuChoices.length) {
      orderErrorKey = "order.errorMenu";
    } else if (dailyMenuChoices.some((choice) => needed.some((course) => !choice[course]))) {
      orderErrorKey = "order.errorMenuChoice";
    }
  } else if (!orderTotals().lines) {
    orderErrorKey = "order.errorEmpty";
  }
  if (orderErrorKey) {
    renderOrderError();
    return;
  }

  const client = getSupabaseClient();
  if (!client) {
    orderErrorKey = "order.errorConfig";
    renderOrderError();
    return;
  }

  orderSubmitting = true;
  const sessionAtSend = orderSession;
  renderOrderError();
  try {
    const isMenu = orderKind() === "menu";
    const items = isMenu ? [] : [...orderQuantities].map(([product_id, quantity]) => ({ product_id, quantity }));
    const { data, error } = await client.rpc("encanto_public_place_order", {
      p_name: name,
      p_phone: phone,
      p_email: email,
      p_pickup_time: time,
      p_items: items,
      p_delivery: delivery,
      p_street: delivery ? street : "",
      p_extra: delivery ? extra : "",
      p_postal_code: delivery ? postal : "",
      p_city: delivery ? city : "",
      p_menu_date: isMenu ? selectedDailyDay().date : null,
      p_menus: isMenu
        ? dailyMenuChoices.map((c) => ({ first: c.first ?? "", second: c.second ?? "", dessert: c.dessert ?? "" }))
        : [],
    });
    if (error) {
      throw error;
    }
    const result = Array.isArray(data) ? data[0] : data;
    // Si la persona cerro el pedido mientras esperaba y abrio otro, no se le borra lo que
    // lleva elegido en el nuevo: solo se limpia si es el mismo dialogo abierto al enviar.
    if (orderDialog.open && orderSession === sessionAtSend) {
      closeOrderDialog();
      orderQuantities.clear();
    }
    presentOrderResult({
      orderId: result?.order_id ?? "",
      total: Number(result?.total ?? 0),
      unpriced: Boolean(result?.has_unpriced),
      known: Boolean(result?.known),
      firstName: result?.first_name || "",
      time,
      delivery,
      context: { kind: "order", fullName: name, phone, email, orderId: result?.order_id ?? null },
    });
  } catch (error) {
    console.error("No se pudo enviar el pedido:", error);
    orderErrorKey = /Men[úu] no disponible|Fecha de men[úu]/i.test(String(error?.message))
      ? "order.errorMenu"
      : /Plato no disponible/i.test(String(error?.message))
      ? "order.errorUnavailable"
      : /Demasiados pedidos/i.test(String(error?.message))
        ? "order.errorTooMany"
        : "order.errorSave";
  } finally {
    orderSubmitting = false;
    renderOrderError();
  }
}

if (orderDialog && orderOpen && orderForm) {
  orderOpen.addEventListener("click", openOrderDialog);
  document.querySelector("#order-cancel")?.addEventListener("click", closeOrderDialog);
  document.querySelector("#order-cancel-2")?.addEventListener("click", closeOrderDialog);
  orderForm.addEventListener("submit", submitOrder);
  orderForm.addEventListener("change", (event) => {
    if (event.target.name === "mode") {
      applyOrderMode();
    } else if (event.target.name === "kind") {
      applyOrderKind();
      renderOrderSummary();
    } else if (event.target.name === "menuDate" || event.target.name === "menuCount") {
      // "change" se dispara al salir del campo: ahi ya no se esta editando y se corrige el valor.
      event.target.blur?.();
      buildDailyMenus();
      renderOrderSummary();
    } else if (event.target.name === "phone" || event.target.name === "email") {
      prefillOrderFromClient();
    }
  });
  document.querySelector("#order-daily-count")?.addEventListener("input", () => {
    buildDailyMenus();
    renderOrderSummary();
  });
  orderDialog.addEventListener("close", () => orderOpen.focus());
}


// Resultado del pedido: usa el mismo diálogo que el saludo. Con ficha, saluda; sin ficha,
// ofrece registrarse. En los dos casos dice que el pedido está recibido, no confirmado.
function presentOrderResult(result) {
  if (!greetingDialog || typeof greetingDialog.showModal !== "function") {
    return;
  }
  if (result.known) {
    greeting = { mode: "welcome", kind: "order", name: result.firstName, order: result };
  } else {
    greeting = {
      mode: "register",
      kind: "order",
      name: firstNameOf(result.context.fullName),
      knownName: "",
      context: result.context,
      order: result,
    };
    greetingForm.reset();
    greetingBirth.max = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  renderGreeting();
  greetingDialog.showModal();
}

const contactForm = document.querySelector("#contact-form");
const contactStatus = document.querySelector("#contact-status");
const contactSubmitButton = contactForm?.querySelector('button[type="submit"]');

// Un teléfono se valida y se guarda sin ningún espacio en blanco, para no crear duplicados
// ("600 000 101" y "600000101" son el mismo). El correo se compara en mayúsculas en Supabase.
function normalizePhone(value) {
  return String(value ?? "").replace(/[\s ]/g, "");
}

function getSupabaseClient() {
  const config = window.ENCANTO_SUPABASE_CONFIG;
  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
    return null;
  }
  return window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: false },
  });
}

// Busca un cliente por teléfono o correo. La función de Supabase solo responde si la
// coincidencia es única y devuelve el nombre de pila, nunca una lista. Si falla, la
// reserva o el mensaje se guardan igualmente, sin saludo personalizado.
async function findKnownClient(client, { phone = "", email = "" }) {
  try {
    const { data, error } = await client.rpc("encanto_public_find_client", {
      p_phone: phone,
      p_email: email,
    });
    if (error) {
      throw error;
    }
    const match = Array.isArray(data) ? data[0] : data;
    // client_id llega vacío cuando se reconoce por una reserva o mensaje anterior.
    return match?.first_name ? { id: match.client_id ?? null, firstName: match.first_name } : null;
  } catch (error) {
    console.warn("No se pudo comprobar si el contacto ya existe:", error);
    return null;
  }
}

function updateContactStatus() {
  if (contactStatus) {
    contactStatus.textContent = translate(contactStatusKey);
  }
  if (contactSubmitButton) {
    contactSubmitButton.disabled = contactSubmitting;
  }
}

async function submitContact(event) {
  event.preventDefault();
  if (contactSubmitting || !contactForm.reportValidity()) {
    return;
  }
  const field = (name) => contactForm.elements.namedItem(name).value.trim();
  const message = {
    name: field("name"),
    phone: normalizePhone(field("phone")),
    email: field("email"),
    message: field("message"),
    language: currentLanguage,
  };
  // Como en reservas y pedido: el telefono necesita al menos 9 cifras (minlength cuenta
  // espacios, y normalizePhone los quita).
  if (message.phone.length < 9) {
    const phoneInput = contactForm.elements.namedItem("phone");
    phoneInput.setCustomValidity(translate("order.errorPhone"));
    phoneInput.reportValidity();
    phoneInput.setCustomValidity("");
    return;
  }

  const client = getSupabaseClient();
  if (!client) {
    contactStatusKey = "form.configError";
    updateContactStatus();
    return;
  }

  contactSubmitting = true;
  contactStatusKey = "form.submitting";
  updateContactStatus();
  try {
    const known = await findKnownClient(client, { phone: message.phone, email: message.email });
    const { error } = await client
      .from("encanto_contact_messages")
      .insert({ ...message, client_id: known?.id ?? null });
    if (error) {
      throw error;
    }
    contactForm.reset();
    const added = known?.id
      ? await completeKnownClient(client, { kind: "contact", phone: message.phone, email: message.email })
      : null;
    const shown = presentGreeting(
      { kind: "contact", fullName: message.name, phone: message.phone, email: message.email },
      known,
      added,
    );
    contactStatusKey = shown ? "" : "form.success";
  } catch (error) {
    console.error("No se pudo guardar el mensaje de contacto:", error);
    contactStatusKey = "form.saveError";
  } finally {
    contactSubmitting = false;
    updateContactStatus();
  }
}

if (contactForm && contactStatus) {
  contactForm.addEventListener("submit", submitContact);
}

const bookingForm = document.querySelector("#booking-form");
const bookingStatus = document.querySelector("#booking-status");
const bookingSubmitButton = bookingForm?.querySelector('button[type="submit"]');
const bookingDateInput = document.querySelector("#booking-date");

function updateBookingStatus() {
  if (bookingStatus) {
    bookingStatus.textContent = bookingStatusKey ? translate(bookingStatusKey) : "";
  }
  if (bookingSubmitButton) {
    bookingSubmitButton.disabled = bookingSubmitting;
    bookingSubmitButton.textContent = translate(
      bookingSubmitting ? "booking.submitting" : "booking.submit",
    );
  }
}

function setBookingDateMinimum() {
  if (!bookingDateInput) {
    return;
  }
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  bookingDateInput.min = now.toISOString().slice(0, 10);
}

async function submitBooking(event) {
  event.preventDefault();
  setBookingDateMinimum();
  if (!bookingForm.reportValidity()) {
    return;
  }

  const nameInput = bookingForm.elements.namedItem("name");
  const phoneInput = bookingForm.elements.namedItem("phone");
  const emailInput = bookingForm.elements.namedItem("email");
  const name = nameInput.value.trim();
  const phone = normalizePhone(phoneInput.value);
  const email = emailInput.value.trim();
  if (!name || phone.length < 9) {
    const invalidInput = name ? phoneInput : nameInput;
    invalidInput.setCustomValidity(translate("booking.requiredError"));
    invalidInput.reportValidity();
    invalidInput.setCustomValidity("");
    return;
  }

  const client = getSupabaseClient();
  if (!client) {
    bookingStatusKey = "booking.configError";
    updateBookingStatus();
    return;
  }

  bookingSubmitting = true;
  bookingStatusKey = "";
  updateBookingStatus();
  try {
    const known = await findKnownClient(client, { phone, email });
    const { data: lastReservation, error: positionError } = await client
      .from("encanto_reservations")
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (positionError) {
      throw positionError;
    }

    const reservation = {
      id: `RSV-WEB-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      position: Number(lastReservation?.position ?? 0) + 1,
      client_id: known?.id ?? null,
      name,
      phone,
      email,
      contact: email ? `${phone} · ${email}` : phone,
      reservation_date: bookingForm.elements.namedItem("date").value,
      reservation_time: bookingForm.elements.namedItem("time").value,
      people: Number(bookingForm.elements.namedItem("people").value),
      status: "Pendiente",
      notes: bookingForm.elements.namedItem("notes").value.trim(),
    };
    const { error: insertError } = await client
      .from("encanto_reservations")
      .insert(reservation);
    if (insertError) {
      throw insertError;
    }

    bookingForm.reset();
    setBookingDateMinimum();
    const added = known?.id
      ? await completeKnownClient(client, { kind: "booking", reservationId: reservation.id, phone, email })
      : null;
    const shown = presentGreeting(
      { kind: "booking", fullName: name, phone, email, reservationId: reservation.id },
      known,
      added,
    );
    bookingStatusKey = shown ? "" : "booking.success";
  } catch (error) {
    console.error("No se pudo guardar la solicitud de reserva:", error);
    bookingStatusKey = "booking.saveError";
  } finally {
    bookingSubmitting = false;
    updateBookingStatus();
  }
}

if (bookingForm && bookingStatus && bookingSubmitButton) {
  setBookingDateMinimum();
  bookingForm.addEventListener("submit", submitBooking);
}

const menuGrid = document.querySelector("#menu-card-grid");
const menuStatus = document.querySelector("#menu-status");
const categoryImages = {
  Entrantes: {
    src: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Patatas servidas para compartir",
      en: "Potatoes served to share",
      fr: "Pommes de terre à partager",
    },
  },
  Ensaladas: {
    src: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Ensalada fresca con verduras",
      en: "Fresh salad with vegetables",
      fr: "Salade fraîche aux légumes",
    },
  },
  "Del mar": {
    src: "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Plato de pescado preparado para servir",
      en: "Fish dish ready to serve",
      fr: "Plat de poisson prêt à servir",
    },
  },
  Carnes: {
    src: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Carne a la parrilla con guarnición",
      en: "Grilled meat with a side",
      fr: "Viande grillée avec son accompagnement",
    },
  },
  Hamburguesas: {
    src: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Hamburguesa con ingredientes frescos",
      en: "Burger made with fresh ingredients",
      fr: "Burger aux ingrédients frais",
    },
  },
  "Para los pequeños": {
    src: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Tiras de pollo empanadas",
      en: "Breaded chicken strips",
      fr: "Bâtonnets de poulet panés",
    },
  },
  Postres: {
    src: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80",
    alt: {
      es: "Postre presentado en un plato",
      en: "Dessert served on a plate",
      fr: "Dessert présenté dans une assiette",
    },
  },
};
const currencyFormatters = {
  es: new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }),
  en: new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }),
  fr: new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }),
};

function localizeMenuProduct(product) {
  return locales?.[currentLanguage]?.dishes?.[product.name] ?? product;
}

function updateMenuStatus() {
  if (!menuStatus) {
    return;
  }

  if (menuLoadState === "loaded") {
    menuStatus.textContent = translate("menu.loaded", { count: menuAvailableCount });
  } else {
    menuStatus.textContent = translate(
      menuLoadState === "error" ? "menu.error" : "menu.loading",
    );
  }
}

function createMenuCategory(category, products) {
  const card = document.createElement("article");
  card.className = "menu-card";

  const image = categoryImages[category.name];
  if (image) {
    const img = document.createElement("img");
    img.className = "menu-card-image";
    img.src = image.src;
    img.alt = image.alt[currentLanguage] ?? image.alt.es;
    img.loading = "lazy";
    card.append(img);
  }

  const content = document.createElement("div");
  content.className = "menu-card-content";
  const title = document.createElement("h3");
  title.textContent = locales?.[currentLanguage]?.categories?.[category.name] ?? category.name;
  content.append(title);

  if (products.length) {
    const list = document.createElement("ul");
    list.className = "menu-highlights";

    products.forEach((product) => {
      const localizedProduct = localizeMenuProduct(product);
      const item = document.createElement("li");
      const detail = document.createElement("span");
      detail.className = "menu-highlight-detail";
      const name = document.createElement("strong");
      name.textContent = localizedProduct.name;
      detail.append(name);

      if (localizedProduct.description) {
        const description = document.createElement("small");
        description.textContent = localizedProduct.description;
        detail.append(description);
      }

      const price = document.createElement("span");
      const numericPrice = product.price === null || product.price === ""
        ? null
        : Number(product.price);
      price.textContent = Number.isFinite(numericPrice)
        ? currencyFormatters[currentLanguage].format(numericPrice)
        : translate("menu.priceToConsult");
      item.append(detail, price);
      list.append(item);
    });

    content.append(list);
  }

  if (category.notice) {
    const notice = document.createElement("p");
    notice.className = "menu-card-note";
    notice.textContent = locales?.[currentLanguage]?.notices?.[category.notice]
      ?? category.notice;
    content.append(notice);
  }

  card.append(content);
  return card;
}

function renderDatabaseMenu() {
  if (!menuGrid || !loadedMenuCategories) {
    return;
  }

  const takeawayCard = menuGrid.querySelector(".menu-card--takeaway");
  const categoryCards = loadedMenuCategories.map((category) =>
    createMenuCategory(category, category.products));
  if (categoryCards.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "menu-empty";
    emptyMessage.textContent = translate("menu.empty");
    categoryCards.push(emptyMessage);
  }

  menuGrid.replaceChildren(
    ...categoryCards,
    ...(takeawayCard ? [takeawayCard] : []),
  );
}

async function loadDatabaseMenu() {
  if (!menuGrid || !menuStatus) {
    return;
  }

  const config = window.ENCANTO_SUPABASE_CONFIG;
  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
    throw new Error("Falta configurar la conexión de Supabase para mostrar la carta.");
  }

  const client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: false },
  });
  const [categoriesResult, productsResult, unavailableResult] = await Promise.all([
    client.from("encanto_menu_categories")
      .select("name, position, notice")
      .order("position"),
    client.from("encanto_products")
      .select("id, name, description, price, category, position, active")
      .eq("active", true)
      .order("position"),
    client.from("encanto_unavailable_menu_items").select("name"),
  ]);
  const queryError = categoriesResult.error || productsResult.error || unavailableResult.error;
  if (queryError) {
    throw queryError;
  }
  if (
    !Array.isArray(categoriesResult.data)
    || !Array.isArray(productsResult.data)
    || !Array.isArray(unavailableResult.data)
  ) {
    throw new Error("La base de datos devolvió un catálogo con un formato no válido.");
  }

  const unavailableNames = new Set(unavailableResult.data.map((item) => item.name));
  const categories = categoriesResult.data
    .map((category) => ({
      ...category,
      products: productsResult.data.filter(
        (product) => product.category === category.name && !unavailableNames.has(product.name),
      ),
    }))
    .filter((category) => category.products.length || category.notice);
  loadedMenuCategories = categories;
  menuLoadState = "loaded";
  menuAvailableCount = categories.reduce(
    (total, category) => total + category.products.length,
    0,
  );
  renderDatabaseMenu();
  updateMenuStatus();
  // Si el pedido se abrio mientras la carta aun cargaba, estaba vacio y con el aviso puesto.
  if (orderDialog?.open) {
    orderErrorKey = "";
    buildOrderMenu();
    renderOrderSummary();
    renderOrderError();
  }
}

if (languageSelect) {
  languageSelect.addEventListener("change", () => applyLanguage(languageSelect.value));
}

applyLanguage(currentLanguage, false);

if (menuGrid && menuStatus) {
  loadDatabaseMenu().catch((error) => {
    console.error("No se pudo cargar la carta desde Supabase:", error);
    menuLoadState = "error";
    updateMenuStatus();
  });
}
