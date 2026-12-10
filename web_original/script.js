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
    text = translate(kind === "booking" ? "greeting.booking" : "greeting.contact");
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
    text = translate(kind === "booking" ? "greeting.bookingNew" : "greeting.contactNew");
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
    const trigger = greeting?.kind === "booking" ? bookingSubmitButton : contactSubmitButton;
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
      .select("name, description, price, category, position, active")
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
