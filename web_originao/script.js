const locales = window.ENCANTO_TRANSLATIONS;
const languageSelect = document.querySelector("#language-select");
const languageStorageKey = "encanto-language";
const languageCodes = ["es", "en", "fr"];
let currentLanguage = getSavedLanguage();
let loadedMenuCategories = null;
let menuLoadState = "loading";
let menuAvailableCount = 0;
let contactFormSubmitted = false;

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
    contactStatus.textContent = translate(
      contactFormSubmitted ? "form.submitted" : "form.demo",
    );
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

const contactForm = document.querySelector("#contact-form");
const contactStatus = document.querySelector("#contact-status");

if (contactForm && contactStatus) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    contactFormSubmitted = true;
    contactStatus.textContent = translate("form.submitted");
  });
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
