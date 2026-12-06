// dist/src/creative-scene-client.js
var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
var precisionPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
function setupScene(scene) {
  const roles = [...scene.querySelectorAll("[data-role], [data-role-key]")];
  const subject = "[data-role], [data-role-key], [data-scene-star]";
  const name = scene.querySelector(".scene-role-readout strong");
  const caption = scene.querySelector(".scene-role-readout small");
  const wizard = document.querySelector("#start-flow");
  const header = document.querySelector(".site-header");
  const navigation = [...document.querySelectorAll("[data-home-nav]")].flatMap((link) => {
    const section = document.getElementById(link.dataset.homeNav || "");
    return section ? [{ section, link }] : [];
  });
  const strength = Number(scene.dataset.strength) * Number(scene.dataset.parallax);
  const magnet = Number(scene.dataset.magnet);
  const motion = () => scene.dataset.motion === "true" && !reducedMotion.matches;
  let rect = scene.getBoundingClientRect();
  let detailRole = "";
  let pointerTarget = null;
  let keyboardTarget = null;
  let pointerInside = false;
  let visible = true;
  let previousRole = "";
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let frame = 0;
  const roleOf = (element) => element?.dataset.role || element?.dataset.roleKey || "";
  const within = (target) => target instanceof Element && scene.contains(target) ? target.closest(subject) : null;
  function display() {
    const control = pointerTarget || keyboardTarget;
    const whole = wizard?.open || control?.hasAttribute("data-scene-star") && scene.dataset.starActivation !== "false";
    const role = whole ? "" : detailRole || roleOf(control);
    const mode = whole ? "start-active" : role ? "character-active" : "idle";
    if (scene.dataset.sceneState !== mode)
      scene.dataset.sceneState = mode;
    scene.toggleAttribute("data-scene-pointer", pointerInside);
    if (role === previousRole)
      return;
    previousRole = role;
    scene.toggleAttribute("data-role-focus", Boolean(role));
    for (const control2 of roles)
      control2.classList.toggle("is-focused", roleOf(control2) === role);
    const portrait = roles.find((element) => element.dataset.role === role);
    if (name)
      name.textContent = portrait?.dataset.roleName || "";
    if (caption)
      caption.textContent = portrait?.dataset.roleCaption || "";
  }
  function draw() {
    frame = 0;
    if (!visible)
      return;
    x += (targetX - x) * 0.19;
    y += (targetY - y) * 0.19;
    scene.style.setProperty("--mx", (x * 18 * strength).toFixed(2) + "px");
    scene.style.setProperty("--my", (y * 15 * strength).toFixed(2) + "px");
    scene.style.setProperty("--cursor-x", 50 + x * 50 + "%");
    scene.style.setProperty("--cursor-y", 50 + y * 50 + "%");
    scene.style.setProperty("--scroll-shift", (motion() ? Math.min(scrollY, rect.height) * 0.06 * strength : 0) + "px");
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > 4e-3)
      requestDraw();
  }
  function requestDraw() {
    if (!frame && visible)
      frame = requestAnimationFrame(draw);
  }
  function clearMagnet() {
    pointerTarget?.style.removeProperty("--magnet-x");
    pointerTarget?.style.removeProperty("--magnet-y");
  }
  function resetPointer() {
    clearMagnet();
    pointerInside = false;
    pointerTarget = null;
    targetX = targetY = 0;
    display();
    requestDraw();
  }
  scene.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !precisionPointer.matches)
      return;
    const control = within(event.target);
    if (pointerTarget !== control)
      clearMagnet();
    keyboardTarget = null;
    pointerTarget = control;
    pointerInside = true;
    if (motion()) {
      targetX = Math.min(1, Math.max(-1, (event.clientX - rect.left) / rect.width * 2 - 1));
      targetY = Math.min(1, Math.max(-1, (event.clientY - rect.top) / rect.height * 2 - 1));
      if (control?.hasAttribute("data-scene-star") && magnet) {
        const box = control.getBoundingClientRect();
        control.style.setProperty("--magnet-x", ((event.clientX - box.left) / box.width - 0.5) * 10 * magnet + "px");
        control.style.setProperty("--magnet-y", ((event.clientY - box.top) / box.height - 0.5) * 8 * magnet + "px");
      }
      requestDraw();
    }
    display();
  }, { passive: true });
  scene.addEventListener("pointerleave", resetPointer);
  scene.addEventListener("focusin", (event) => {
    const control = within(event.target);
    if (!control?.matches(":focus-visible"))
      return;
    clearMagnet();
    pointerTarget = null;
    keyboardTarget = control;
    display();
  });
  scene.addEventListener("focusout", (event) => {
    if (within(event.relatedTarget))
      return;
    keyboardTarget = null;
    display();
  });
  for (const portrait of roles.filter((item) => item.hasAttribute("data-role"))) {
    const role = roleOf(portrait);
    const dialog = document.getElementById("scene-role-" + role);
    if (!(dialog instanceof HTMLDialogElement))
      continue;
    let trigger = null;
    for (const control of roles.filter((item) => roleOf(item) === role)) {
      control.addEventListener("click", () => {
        detailRole = role;
        trigger = control;
        display();
        dialog.showModal();
      });
    }
    dialog.addEventListener("close", () => {
      detailRole = "";
      trigger?.focus({ preventScroll: true });
      trigger = null;
      display();
    });
  }
  if (wizard)
    new MutationObserver(display).observe(wizard, { attributes: true, attributeFilter: ["open"] });
  function updateScroll() {
    rect = scene.getBoundingClientRect();
    header?.classList.toggle("is-solid", scrollY > 30);
    const current = navigation.find(({ section }) => {
      const { top, bottom } = section.getBoundingClientRect();
      return top < innerHeight * 0.42 && bottom > innerHeight * 0.42;
    });
    for (const entry of navigation) {
      if (entry === current)
        entry.link.setAttribute("aria-current", "location");
      else
        entry.link.removeAttribute("aria-current");
    }
    requestDraw();
  }
  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });
  reducedMotion.addEventListener("change", resetPointer);
  window.addEventListener("blur", resetPointer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible)
      updateScroll();
    else
      resetPointer();
  }).observe(scene);
  updateScroll();
}
function setupCreativeScene() {
  const scene = document.querySelector("[data-scene]");
  if (scene)
    setupScene(scene);
  const gallery = document.querySelector("[data-art-gallery]");
  if (gallery)
    setupGallery(gallery);
  setupOnlineIndicator();
}
function setupGallery(section) {
  const track = section.querySelector("[data-art-track]");
  const frames = Array.from(section.querySelectorAll("[data-art-frame]"));
  const filters = Array.from(section.querySelectorAll("[data-gallery-filter]"));
  const dialog = section.querySelector("#creative-gallery");
  const image = dialog?.querySelector("[data-lightbox-image]");
  const zoom = dialog?.querySelector("[data-art-zoom]");
  const title = dialog?.querySelector("#creative-art-title");
  const credit = dialog?.querySelector("[data-art-credit]");
  const counter = section.querySelector("[data-art-index]");
  const modalCounter = dialog?.querySelector("[data-art-modal-index]");
  if (!track || !dialog || !image || !title || !credit || !zoom || !counter || !modalCounter || !frames.length)
    return;
  let visible = frames;
  let current = 0;
  let modalCurrent = 0;
  let touchStart = 0;
  let scrollFrame = 0;
  let opener;
  const wrap = (position) => (position + visible.length) % visible.length;
  const mount = (position) => {
    modalCurrent = wrap(position);
    const item = visible[modalCurrent];
    const source = item.querySelector("a")?.href;
    if (!source)
      return;
    const name = item.querySelector("strong")?.textContent ?? "";
    image.src = source;
    image.alt = name;
    title.textContent = name;
    credit.textContent = item.querySelector("small")?.textContent ?? "";
    modalCounter.value = `${modalCurrent + 1} / ${visible.length}`;
    zoom.setAttribute("aria-pressed", "false");
    dialog.removeAttribute("data-zoomed");
    for (const adjacent of [-1, 1]) {
      const path = visible[wrap(modalCurrent + adjacent)]?.querySelector("a")?.href;
      if (path)
        new Image().src = path;
    }
  };
  const go = (position) => {
    current = wrap(position);
    const slide = visible[current];
    const left = track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollTo({ left, behavior: reducedMotion.matches ? "instant" : "smooth" });
    counter.value = `${current + 1} / ${visible.length}`;
  };
  for (const filter of filters)
    filter.addEventListener("click", () => {
      for (const item of filters)
        item.setAttribute("aria-pressed", String(filter === item));
      visible = frames.filter((item) => filter.dataset.galleryFilter === "all" || item.dataset.category === filter.dataset.galleryFilter);
      for (const item of frames)
        item.hidden = !visible.includes(item);
      current = 0;
      track.scrollTo({ left: 0, behavior: "instant" });
      counter.value = `1 / ${visible.length}`;
      for (const button of section.querySelectorAll("[data-art-step],[data-art-modal-step]"))
        button.disabled = visible.length < 2;
    });
  for (const item of frames) {
    const anchor = item.querySelector("a");
    anchor?.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      opener = anchor;
      mount(visible.indexOf(item));
      dialog.showModal();
    });
    item.addEventListener("pointermove", (event) => {
      if (reducedMotion.matches || !precisionPointer.matches)
        return;
      const bounds = item.getBoundingClientRect();
      item.style.setProperty("--art-x", `${(event.clientX - bounds.left) * 100 / bounds.width}%`);
      item.style.setProperty("--art-y", `${(event.clientY - bounds.top) * 100 / bounds.height}%`);
    }, { passive: true });
  }
  for (const control of section.querySelectorAll("[data-art-step],[data-art-modal-step]")) {
    control.disabled = visible.length < 2;
    control.addEventListener("click", () => {
      if (control.dataset.artStep)
        go(current + Number(control.dataset.artStep));
      else
        mount(modalCurrent + Number(control.dataset.artModalStep));
    });
  }
  track.addEventListener("scroll", () => {
    if (scrollFrame)
      return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const edge = track.getBoundingClientRect().left;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 3)
        current = visible.length - 1;
      else
        current = visible.findIndex((item) => item.getBoundingClientRect().left > edge - Math.min(150, item.clientWidth / 2));
      counter.value = `${Math.max(0, current) + 1} / ${visible.length}`;
    });
  }, { passive: true });
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" || visible.length < 2)
      return;
    event.preventDefault();
    mount(modalCurrent + (event.key === "ArrowRight" ? 1 : -1));
  });
  image.addEventListener("touchstart", (event) => {
    touchStart = event.touches[0].clientX;
  }, { passive: true });
  image.addEventListener("touchend", (event) => {
    const movement = event.changedTouches[0].clientX - touchStart;
    if (!dialog.hasAttribute("data-zoomed") && Math.abs(movement) > 55 && visible.length > 1)
      mount(modalCurrent + (movement < 0 ? 1 : -1));
  }, { passive: true });
  zoom.addEventListener("click", () => zoom.setAttribute("aria-pressed", String(dialog.toggleAttribute("data-zoomed"))));
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
}
function setupOnlineIndicator() {
  const panel = document.querySelector(".nav-online");
  const value = panel?.querySelector("span");
  const online = document.querySelector("[data-online-section]");
  const title = online?.querySelector("[data-online-title]");
  const label = online?.querySelector(".online-label");
  const state = online?.querySelector("[data-online-state]");
  const footerState = document.querySelector("[data-footer-game-state]");
  if (!panel && !online)
    return;
  const language = document.documentElement.lang;
  const update = (game) => {
    const available = game.status === "online" && game.online !== null;
    const formatted = available ? new Intl.NumberFormat(language).format(game.online ?? 0) : "";
    panel?.toggleAttribute("data-online", available);
    online?.toggleAttribute("data-online", available);
    if (value)
      value.textContent = available ? formatted : (game.status === "error" ? panel?.dataset.unavailable : panel?.dataset.pending) ?? "";
    if (title)
      title.textContent = available ? formatted : (game.status === "unconfigured" ? title.dataset.soon : title.dataset.unavailable) ?? "";
    if (label)
      label.hidden = !available;
    const serverState = game.status === "online" ? online?.dataset.live : game.status === "offline" ? online?.dataset.offline : "";
    if (state)
      state.textContent = (serverState || (game.status === "unconfigured" ? online?.dataset.pending : online?.dataset.error)) ?? "";
    if (footerState) {
      footerState.hidden = !serverState;
      footerState.textContent = serverState ?? "";
    }
  };
  const refresh = async () => {
    try {
      const response = await fetch("/api/portal/status");
      if (!response.ok)
        throw new Error("status");
      const { game } = await response.json();
      update(game);
    } catch {
      update({ status: "error", online: null });
    }
  };
  void refresh();
  window.setInterval(() => {
    if (!document.hidden)
      void refresh();
  }, 3e4);
}

// dist/src/start-flow-client.js
var SAVE_KEY = "starcon-start-selection";
async function get(path, signal) {
  const response = await fetch(path, { credentials: "same-origin", signal });
  if (!response.ok)
    throw new Error(String(response.status));
  const data = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new Error("Unexpected response");
  return data;
}
function external(value) {
  try {
    const url = new URL(value ?? "");
    if (url.protocol === "https:" && !url.username && !url.password && !url.hostname.endsWith(".example"))
      return url.href;
  } catch {
  }
  return "";
}
function readSelection() {
  try {
    const input = JSON.parse(sessionStorage.getItem(SAVE_KEY) ?? "{}");
    return {
      role: typeof input.role === "string" ? input.role : "",
      server: typeof input.server === "string" ? input.server : "",
      step: typeof input.step === "number" && Number.isSafeInteger(input.step) ? input.step : 0
    };
  } catch {
    return { role: "", server: "", step: 0 };
  }
}
function writeSelection(selection) {
  try {
    sessionStorage.setItem(SAVE_KEY, JSON.stringify(selection));
  } catch {
  }
}
function setupStoreMotion() {
  if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches)
    return;
  for (const stage of document.querySelectorAll("[data-store-motion]")) {
    const intensity = stage.dataset.storeMotion ?? "";
    if (["off", "none", "0"].includes(intensity))
      continue;
    const travel = Number.isFinite(Number(intensity)) ? 15 * Math.max(0, Math.min(100, Number(intensity))) / 100 : 8;
    stage.addEventListener("pointermove", (event) => {
      const rectangle = stage.getBoundingClientRect();
      if (!rectangle.width || !rectangle.height)
        return;
      const x = (event.clientX - rectangle.left) / rectangle.width;
      const y = (event.clientY - rectangle.top) / rectangle.height;
      stage.style.setProperty("--store-pan-x", `${((x - 0.5) * travel).toFixed(2)}px`);
      stage.style.setProperty("--store-pan-y", `${((y - 0.5) * travel).toFixed(2)}px`);
      stage.style.setProperty("--store-light-x", `${(x * 100).toFixed(1)}%`);
      stage.style.setProperty("--store-light-y", `${(y * 100).toFixed(1)}%`);
    });
    stage.addEventListener("pointerleave", () => {
      stage.style.removeProperty("--store-pan-x");
      stage.style.removeProperty("--store-pan-y");
      stage.style.removeProperty("--store-light-x");
      stage.style.removeProperty("--store-light-y");
    });
  }
}
function setupStartFlow() {
  setupStoreMotion();
  const dialog = document.querySelector("#start-flow");
  if (!dialog || typeof dialog.showModal !== "function")
    return;
  const locale = dialog.dataset.locale;
  const t = (ru, en, az) => locale === "en" ? en : locale === "az" ? az : ru;
  const label = (record) => record.titles[locale] || record.titles.ru || record.titles.en || record.titles.az;
  const query = (name) => dialog.querySelector(`[data-start-${name}]`);
  const steps = [...dialog.querySelectorAll("[data-start-step]")];
  const progress = [...dialog.querySelectorAll(".start-flow-progress li")];
  const next = query("next");
  const back = query("back");
  const role = query("role");
  const server = query("server");
  const requirements = query("requirements");
  const instructions = query("instructions");
  const download = query("download");
  const authOptions = query("auth-options");
  const address = query("address");
  const connectionHelp = query("connection-help");
  if (!steps.length || !next || !back || !role || !server)
    return;
  const pending = t("\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u0434\u0430\u043D\u043D\u044B\u0435\u2026", "Checking information\u2026", "M\u0259lumatlar yoxlan\u0131l\u0131r\u2026");
  const selectOption = t("\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043F\u043E\u0437\u0436\u0435", "Choose later", "Sonra se\xE7");
  const defaultRequirements = requirements?.textContent ?? "";
  const selection = readSelection();
  const authoredRoles = new Map([...role.options].filter((option) => option.value).map((option) => [option.value, option.text]));
  let trigger = null;
  let controller;
  let catalog;
  let status;
  let profile;
  let gameLoaded = false;
  let catalogLoaded = false;
  let profileLoaded = false;
  const message = (name, value) => {
    const element = query(`${name}-message`);
    if (element)
      element.textContent = value;
  };
  const show = (name, visible) => {
    const element = query(name);
    if (element)
      element.hidden = !visible;
  };
  function setOptions(field, choices, selected) {
    field.replaceChildren(new Option(selectOption, ""), ...choices.map((item) => new Option(item.title, item.id)));
    field.value = choices.some((item) => item.id === selected) ? selected : "";
  }
  function setting(name) {
    const settings = catalog?.settings;
    return settings?.[`${name}_${locale}`] || settings?.[`${name}_ru`] || "";
  }
  function launcherUrl() {
    return status?.launcher?.configured === true ? external(catalog?.settings.launcher_url || catalog?.settings.launcherUrl) : "";
  }
  function liveChoices() {
    const available = status?.game?.status === "online" && Array.isArray(status.game.servers) ? status.game.servers : [];
    return available.filter((item) => item && item.status === "online" && typeof item.id === "string").map((item) => {
      const entry = catalog?.entries.find((record) => record.kind === "server" && (record.id === item.id || record.slug === item.id));
      return { id: item.id, title: entry ? label(entry) : item.id, entry };
    });
  }
  function renderConnection() {
    const selected = liveChoices().find((choice) => choice.id === selection.server);
    const ready = Boolean(selected && launcherUrl() && profile?.user);
    const target = ready ? selected?.entry?.details.address?.trim().slice(0, 160) ?? "" : "";
    const manual = ready ? external(selected?.entry?.link) : "";
    if (address) {
      address.textContent = target;
      address.hidden = !target;
    }
    if (connectionHelp) {
      connectionHelp.hidden = !manual;
      if (manual)
        connectionHelp.href = manual;
    }
    if (!gameLoaded || !catalogLoaded || !profileLoaded) {
      message("connection", pending);
      return;
    }
    if (!selected || !launcherUrl()) {
      message("connection", t("\u0418\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u0431\u0443\u0434\u0435\u0442 \u0432\u044B\u0431\u0440\u0430\u043D \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0439 \u0441\u0435\u0440\u0432\u0435\u0440 \u0438 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u0430 \u0441\u0431\u043E\u0440\u043A\u0430 \u043B\u0430\u0443\u043D\u0447\u0435\u0440\u0430.", "Choose an available server and check for a launcher release to see the connection instructions.", "Qo\u015Fulma t\u0259limat\u0131 \u0259l\xE7atan server se\xE7ildikd\u0259n v\u0259 laun\xE7er yay\u0131mland\u0131qdan sonra g\xF6r\xFCn\u0259c\u0259k."));
    } else if (!profile?.user) {
      message("connection", t("\u0412\u043E\u0439\u0434\u0438 \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u043D\u0430 \u043F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0435\u043C \u044D\u0442\u0430\u043F\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0439\u0442\u0438 \u043A \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044E.", "Sign in at the account step to continue to connection.", "Qo\u015Fulma\u011Fa davam etm\u0259k \xFC\xE7\xFCn hesab m\u0259rh\u0259l\u0259sind\u0259 daxil ol."));
    } else if (manual || target) {
      message("connection", t(`\u0421\u0435\u0440\u0432\u0435\u0440 \xAB${selected.title}\xBB \u0432 \u0441\u0435\u0442\u0438. \u041E\u0442\u043A\u0440\u043E\u0439 \u0441\u043E\u0432\u043C\u0435\u0441\u0442\u0438\u043C\u044B\u0439 \u043A\u043B\u0438\u0435\u043D\u0442 \u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F.`, `The ${selected.title} server is online. Open a compatible client and use the published connection details.`, `${selected.title} serveri onlaynd\u0131r. Uy\u011Fun m\xFC\u015Ft\u0259rini a\xE7 v\u0259 yay\u0131mlanan qo\u015Fulma m\u0259lumatlar\u0131ndan istifad\u0259 et.`));
    } else {
      message("connection", t("\u0421\u0435\u0440\u0432\u0435\u0440 \u0432 \u0441\u0435\u0442\u0438. \u0414\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u0435\u0449\u0451 \u043D\u0435 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u044B.", "The server is online. Connection details have yet to be published.", "Server onlaynd\u0131r. Qo\u015Fulma m\u0259lumatlar\u0131 h\u0259l\u0259 yay\u0131mlanmay\u0131b."));
    }
  }
  function renderData() {
    const roles = new Map(authoredRoles);
    for (const item of catalog?.entries ?? []) {
      if (item.kind === "role" && !roles.has(item.id))
        roles.set(item.id, label(item));
    }
    const choices = liveChoices();
    setOptions(role, [...roles].map(([id, title]) => ({ id, title })), selection.role);
    setOptions(server, choices, selection.server);
    show("role-field", roles.size > 0);
    show("server-field", choices.length > 0);
    message("role", roles.size ? "" : !catalogLoaded ? pending : catalog ? t("\u041D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u043F\u043E \u043C\u0435\u0440\u0435 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438.", "Roleplay paths will appear here when published.", "Rol istiqam\u0259tl\u0259ri yay\u0131mland\u0131qda burada g\xF6r\xFCn\u0259c\u0259k.") : t("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F. \u042D\u0442\u043E\u0442 \u044D\u0442\u0430\u043F \u043C\u043E\u0436\u043D\u043E \u043F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C.", "Roleplay paths could not be loaded. You can skip this step.", "Rol istiqam\u0259tl\u0259ri y\xFCkl\u0259nm\u0259di. Bu m\u0259rh\u0259l\u0259ni ke\xE7\u0259 bil\u0259rs\u0259n."));
    const game = status?.game?.status;
    const serverMessage = !gameLoaded ? pending : game === "unconfigured" ? t("\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0441\u0442\u0430\u0442\u0443\u0441\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432 \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D.", "The server status feed is not connected yet.", "Server status m\u0259nb\u0259yi h\u0259l\u0259 qo\u015Fulmay\u0131b.") : !status || game === "error" ? t("\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0435\u0440\u0432\u0435\u0440\u044B.", "Server availability could not be checked.", "Serverl\u0259rin v\u0259ziyy\u0259ti yoxlan\u0131lmad\u0131.") : choices.length ? t("\u0412\u044B\u0431\u0435\u0440\u0438 \u0441\u0435\u0440\u0432\u0435\u0440, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0441\u0435\u0439\u0447\u0430\u0441 \u0432 \u0441\u0435\u0442\u0438.", "Choose a server that is online.", "Haz\u0131rda onlayn olan serveri se\xE7.") : t("\u0421\u0435\u0439\u0447\u0430\u0441 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0445 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432 \u043D\u0435\u0442.", "No servers are available right now.", "Haz\u0131rda \u0259l\xE7atan server yoxdur.");
    message("server", serverMessage);
    const user = profile?.user;
    if (authOptions)
      authOptions.hidden = Boolean(user);
    message("account", !profileLoaded ? pending : user ? t("\u0422\u044B \u0432\u043E\u0448\u0451\u043B \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 STARCON RP.", "You\u2019re signed in to STARCON RP.", "STARCON RP hesab\u0131na daxil olmusan.") : profile ? t("\u0412\u043E\u0439\u0434\u0438 \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0438\u043B\u0438 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0443\u0439\u0441\u044F. \u041F\u043E\u0441\u043B\u0435 \u0432\u0445\u043E\u0434\u0430 \u043E\u0442\u043A\u0440\u043E\u0435\u0442\u0441\u044F \u044D\u0442\u043E\u0442 \u044D\u0442\u0430\u043F.", "Sign in or create an account. You\u2019ll return to this step afterwards.", "Daxil ol v\u0259 ya hesab yarat. Sonra bu m\u0259rh\u0259l\u0259y\u0259 qay\u0131dacaqsan.") : t("\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0432\u0445\u043E\u0434.", "Sign-in status could not be checked.", "Giri\u015F v\u0259ziyy\u0259ti yoxlan\u0131lmad\u0131."));
    if (requirements)
      requirements.textContent = setting("requirements") || defaultRequirements;
    const install = setting("install");
    const url = launcherUrl();
    if (download) {
      download.hidden = !url;
      if (url)
        download.href = url;
    }
    if (instructions) {
      instructions.textContent = install;
      instructions.hidden = !install || !url;
    }
    message("launcher", !catalogLoaded || !gameLoaded ? pending : url ? t("\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0441\u0431\u043E\u0440\u043A\u0443 \u043B\u0430\u0443\u043D\u0447\u0435\u0440\u0430.", "A launcher download link has been published.", "Laun\xE7erin y\xFCkl\u0259m\u0259 ke\xE7idi yay\u0131mlan\u0131b.") : catalog && status ? t("\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0441\u043A\u0430\u0447\u0438\u0432\u0430\u043D\u0438\u0435 \u043B\u0430\u0443\u043D\u0447\u0435\u0440\u0430 \u0435\u0449\u0451 \u043D\u0435 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u0430.", "The launcher download link has yet to be published.", "Laun\xE7erin y\xFCkl\u0259m\u0259 ke\xE7idi h\u0259l\u0259 yay\u0131mlanmay\u0131b.") : t("\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441 \u043B\u0430\u0443\u043D\u0447\u0435\u0440\u0430.", "Launcher status could not be checked.", "Laun\xE7erin v\u0259ziyy\u0259ti yoxlan\u0131lmad\u0131."));
    renderConnection();
  }
  function step(index) {
    const current = Math.max(0, Math.min(steps.length - 1, index));
    selection.step = current;
    writeSelection(selection);
    for (let i = 0; i < steps.length; i++) {
      steps[i].hidden = i !== current;
      if (i === current)
        progress[i]?.setAttribute("aria-current", "step");
      else
        progress[i]?.removeAttribute("aria-current");
    }
    if (back)
      back.hidden = current === 0;
    if (next)
      next.textContent = (current === steps.length - 1 ? next.dataset.done : next.dataset.next) ?? "";
    steps[current].querySelector("h3")?.focus();
  }
  function checkData() {
    controller?.abort();
    controller = new AbortController();
    const signal = controller.signal;
    catalog = void 0;
    status = void 0;
    profile = void 0;
    catalogLoaded = false;
    gameLoaded = false;
    profileLoaded = false;
    renderData();
    const done = (finish) => {
      if (!signal.aborted) {
        finish();
        renderData();
      }
    };
    void get("/api/portal/public", signal).then((data) => {
      if (!signal.aborted && Array.isArray(data.entries))
        catalog = data;
    }, () => void 0).then(() => done(() => {
      catalogLoaded = true;
    }));
    void get("/api/portal/status", signal).then((data) => {
      if (!signal.aborted)
        status = data;
    }, () => void 0).then(() => done(() => {
      gameLoaded = true;
    }));
    void get("/api/player/profile", signal).then((data) => {
      if (!signal.aborted)
        profile = data;
    }, () => void 0).then(() => done(() => {
      profileLoaded = true;
    }));
  }
  function open(initial, opener) {
    if (!dialog || dialog.open)
      return;
    trigger = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    dialog.showModal();
    step(initial);
    checkData();
  }
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const opener = event.target.closest("[data-start-flow-open]");
    if (!opener)
      return;
    event.preventDefault();
    const requestedRole = opener.dataset.startRoleId;
    if (requestedRole)
      selection.role = requestedRole;
    open(0, opener);
  });
  next.addEventListener("click", () => {
    if (selection.step >= steps.length - 1)
      dialog.close();
    else
      step(selection.step + 1);
  });
  back.addEventListener("click", () => step(selection.step - 1));
  role.addEventListener("change", () => {
    selection.role = role.value;
    writeSelection(selection);
  });
  server.addEventListener("change", () => {
    selection.server = server.value;
    writeSelection(selection);
    renderConnection();
  });
  dialog.addEventListener("change", (event) => {
    if (event.target instanceof HTMLInputElement && event.target.name === "start-ownership")
      show("store", event.target.value === "no");
  });
  dialog.addEventListener("close", () => {
    controller?.abort();
    trigger?.focus();
  });
  const locationUrl = new URL(location.href);
  if (locationUrl.searchParams.get("start") === "1") {
    locationUrl.searchParams.delete("start");
    history.replaceState(history.state, "", locationUrl);
    open(2);
  }
}

// dist/src/cookie-notice.js
function setupCookieNotice() {
  const notice = document.querySelector("[data-cookie-notice]");
  if (!notice)
    return;
  const key = "starcon-rp-cookie-choice";
  try {
    if (localStorage.getItem(key))
      return;
  } catch {
  }
  notice.hidden = false;
  notice.querySelector("[data-cookie-dismiss]")?.addEventListener("click", () => {
    try {
      localStorage.setItem(key, "essential");
    } catch {
    }
    notice.hidden = true;
  });
}
function setupLanguagePreference() {
  const key = "starcon-rp-language";
  const controls = document.querySelectorAll("a[hreflang], .language-links a[lang], .portal-language a[lang]");
  for (const link of controls)
    link.addEventListener("click", () => {
      try {
        localStorage.setItem(key, link.hreflang || link.lang);
      } catch {
      }
    });
  if (location.pathname !== "/")
    return;
  try {
    const preferred = localStorage.getItem(key);
    if (preferred === "en")
      location.replace(`/en${location.search}${location.hash}`);
  } catch {
  }
}

// dist/src/home-sections-client.js
function setupDirections(section) {
  let pinned = "";
  let pointer = "";
  let focused = "";
  const choices = [...section.querySelectorAll(".path-choice")];
  const details = [...section.querySelectorAll("[data-path-detail]")];
  const selector = "[data-path], [data-path-detail]";
  const pathOf = (target) => {
    const control = target instanceof Element && section.contains(target) ? target.closest(selector) : null;
    return control?.dataset.path || control?.dataset.pathDetail || "";
  };
  const render = () => {
    const path = pointer || focused || pinned;
    section.dataset.worldActive = path;
    for (const choice of choices)
      choice.setAttribute("aria-pressed", String(pinned === choice.dataset.path));
    for (const detail of details)
      detail.hidden = detail.dataset.pathDetail !== path;
  };
  section.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch")
      return;
    pointer = pathOf(event.target);
    render();
  });
  section.addEventListener("pointerout", (event) => {
    if (event.pointerType === "touch")
      return;
    pointer = pathOf(event.relatedTarget);
    render();
  });
  section.addEventListener("focusin", (event) => {
    focused = event.target instanceof Element && (event.target.matches(":focus-visible") || event.target.closest("[data-path-detail]")) ? pathOf(event.target) : "";
    render();
  });
  section.addEventListener("focusout", (event) => {
    focused = pathOf(event.relatedTarget);
    render();
  });
  section.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("button[data-path]") : null;
    if (!target)
      return;
    pinned = pinned === target.dataset.path ? "" : target.dataset.path || "";
    render();
  });
  section.addEventListener("keydown", (event) => {
    if (event.key !== "Escape")
      return;
    pinned = pointer = focused = "";
    render();
  });
}
function setupNewsletter(form) {
  const email = form.querySelector("input");
  const button = form.querySelector("button");
  const status = form.querySelector('[role="status"]');
  const login = form.querySelector("[data-newsletter-login]");
  let accountEmail = "";
  const message = (key) => {
    status.textContent = form.dataset[key] ?? "";
  };
  const enable = async () => {
    const response = await fetch("/api/portal/public");
    if (!response.ok || !(await response.json()).integrations?.newsletter)
      return;
    const profile = await fetch("/api/player/profile");
    if (!profile.ok)
      return;
    const { user, subscribed } = await profile.json();
    if (!user) {
      status.textContent = "";
      login.hidden = false;
      return;
    }
    accountEmail = user.email;
    email.value = accountEmail;
    if (subscribed) {
      message("subscribed");
      return;
    }
    email.disabled = button.disabled = false;
    message("ready");
  };
  void enable().catch(() => message("error"));
  email.addEventListener("invalid", () => email.setAttribute("aria-invalid", "true"));
  email.addEventListener("input", () => email.removeAttribute("aria-invalid"));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!accountEmail || button.disabled || !form.reportValidity())
      return;
    if (email.value.trim().toLowerCase() !== accountEmail.toLowerCase()) {
      email.setAttribute("aria-invalid", "true");
      message("mismatch");
      email.focus();
      return;
    }
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    try {
      const response = await fetch("/api/player/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const result = await response.json();
      if (!response.ok || !result.pending && !(result.subscribed && result.delivery))
        throw new Error("Subscription incomplete");
      message(result.pending ? "sent" : "subscribed");
      email.disabled = true;
    } catch {
      message("error");
      button.disabled = false;
    } finally {
      form.removeAttribute("aria-busy");
    }
  });
}
function setupHomeSections() {
  const world = document.querySelector("[data-world]");
  if (world)
    setupDirections(world);
  const map = document.querySelector("[data-map-tone]");
  map?.addEventListener("click", () => map.setAttribute("aria-pressed", String(map.getAttribute("aria-pressed") !== "true")));
  const newsletter = document.querySelector("[data-home-newsletter]");
  if (newsletter)
    setupNewsletter(newsletter);
}

// dist/src/main.js
var menu = document.querySelector(".menu-toggle");
var nav = document.querySelector("#site-nav");
var siteHeader = document.querySelector(".site-header");
var mobileViewport = window.matchMedia("(max-width: 1000px)");
if (menu && nav && siteHeader) {
  const isOpen = () => menu.getAttribute("aria-expanded") === "true";
  const setMenu = (open) => {
    menu.setAttribute("aria-expanded", String(open));
    const label = open ? menu.dataset.closeLabel : menu.dataset.openLabel;
    if (label)
      menu.setAttribute("aria-label", label);
  };
  menu.addEventListener("click", () => setMenu(!isOpen()));
  nav.addEventListener("click", (event) => {
    if (!(event.target instanceof Element))
      return;
    const link = event.target.closest("a[href]");
    if (!link || !isOpen())
      return;
    setMenu(false);
    const target = link.getAttribute("href") ?? "";
    if (target.startsWith("#"))
      document.getElementById(target.slice(1))?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !siteHeader.contains(event.target) && isOpen())
      setMenu(false);
  });
  document.addEventListener("focusin", (event) => {
    if (event.target instanceof Node && !siteHeader.contains(event.target) && isOpen())
      setMenu(false);
  });
  mobileViewport.addEventListener("change", () => {
    setMenu(false);
    if (mobileViewport.matches && nav.contains(document.activeElement))
      menu.focus();
  });
}
document.documentElement.classList.add("is-enhanced");
setupCreativeScene();
setupStartFlow();
setupCookieNotice();
setupLanguagePreference();
setupHomeSections();
var more = siteHeader?.querySelector(".nav-more");
if (more) {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !more.open)
      return;
    more.open = false;
    if (more.contains(document.activeElement))
      more.querySelector("summary")?.focus();
  });
  document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !more.contains(event.target))
      more.open = false;
  });
}
var tabs = [...document.querySelectorAll("[data-game-tab]")];
function selectTab(current) {
  for (const tab of tabs) {
    const selected = tab === current;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
    if (panel)
      panel.hidden = !selected;
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(targets, event.key))
      return;
    event.preventDefault();
    const destination = tabs[(targets[event.key] + tabs.length) % tabs.length];
    selectTab(destination);
    destination.focus();
  });
});
var reduced = matchMedia("(prefers-reduced-motion: reduce)");
var streams = document.querySelector("[data-live-streams]");
var streamList = streams?.querySelector(".game-news-list");
if (streams && streamList) {
  void fetch("/api/portal/streams").then(async (response) => {
    if (!response.ok)
      return;
    const { items } = await response.json();
    for (const stream of items.slice(0, 3)) {
      const target = new URL(stream.url);
      if (target.protocol !== "https:" || !["www.twitch.tv", "www.youtube.com"].includes(target.hostname))
        continue;
      const card = document.createElement("article");
      const heading = document.createElement("h3");
      const link = document.createElement("a");
      const caption = document.createElement("p");
      link.href = target.href;
      link.textContent = stream.title;
      caption.textContent = `${stream.provider === "twitch" ? "Twitch" : "YouTube"} \xB7 ${stream.channel}`;
      heading.append(link);
      card.append(heading, caption);
      streamList.append(card);
    }
    streams.hidden = !streamList.childElementCount;
  }).catch(() => void 0);
}
if (!reduced.matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting)
        continue;
      if (entry.target instanceof HTMLElement)
        entry.target.animate([{ opacity: 0.55, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 420, easing: "ease-out" });
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.15 });
  for (const element of document.querySelectorAll("[data-reveal]"))
    reveal.observe(element);
}
