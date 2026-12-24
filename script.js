const load = (path) => fetch(path, { cache: "no-cache" }).then((response) => {
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
});

const pick = (data, path) => path.split(".").reduce((value, key) => value?.[key], data);

const format = (text, values) => String(text ?? "").replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};

const link = (href, text) => {
  const anchor = element("a", text);
  anchor.href = href;
  return anchor;
};

const listItems = (list, values) => list.replaceChildren(...values.map((value) => element("li", value)));

const fill = (templateId, target, items, render) => {
  const template = document.getElementById(templateId);
  target.replaceChildren(...items.map((item, index) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.style.setProperty("--index", index);
    render(node, item, index);
    return node;
  }));
};

const countUp = (node) => {
  const target = Number(node.dataset.count);
  if (reducedMotion.matches) {
    node.textContent = target;
    return;
  }
  const duration = 1200;
  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    node.textContent = Math.round(target * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries, observer) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      entry.target.classList.add("is-visible");
      entry.target.querySelectorAll("[data-count]").forEach(countUp);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" })
  : null;

const observeReveals = () => document.querySelectorAll(".reveal:not(.is-visible), .wipe:not(.is-visible)").forEach((node) => {
  if (revealObserver) revealObserver.observe(node);
  else node.classList.add("is-visible");
});

const videoObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && !reducedMotion.matches) target.play().catch(() => {});
    else target.pause();
  }), { threshold: 0.25 })
  : null;

const attachVideo = (video, source, poster) => {
  if (!source) {
    video.remove();
    return;
  }
  video.poster = poster ?? "";
  video.src = source;
  videoObserver?.observe(video);
};

const trackProgress = () => {
  const bar = document.getElementById("progress");
  let queued = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty("--progress", max > 0 ? window.scrollY / max : 0);
    queued = false;
  };
  window.addEventListener("scroll", () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }, { passive: true });
  update();
};

const pickLanguage = (site) => {
  const codes = site.languages.map((language) => language.code);
  const stored = localStorage.getItem(site.storage_key);
  const browser = navigator.languages.map((code) => code.slice(0, 2)).find((code) => codes.includes(code));
  return [stored, browser].find((code) => codes.includes(code)) ?? site.default_language;
};

const renderTitle = (site) => {
  const title = document.getElementById("hero-title");
  const glyphs = [...site.motion.scramble_glyphs];
  const letters = [...site.game];
  title.setAttribute("aria-label", site.game);
  const spans = letters.map((letter, index) => {
    const span = element("span", letter, letter.trim() ? "letter" : "space");
    span.setAttribute("aria-hidden", "true");
    span.style.setProperty("--index", index);
    return span;
  });
  title.replaceChildren(...spans);
  if (reducedMotion.matches) return;
  const startTime = performance.now();
  const settleAt = (index) => site.motion.scramble_ms * (0.35 + (0.65 * index) / letters.length);
  const step = (now) => {
    const elapsed = now - startTime;
    let pending = false;
    spans.forEach((span, index) => {
      if (!letters[index].trim()) return;
      const settled = elapsed >= settleAt(index);
      span.textContent = settled ? letters[index] : glyphs[Math.floor(Math.random() * glyphs.length)];
      span.classList.toggle("is-scrambling", !settled);
      pending ||= !settled;
    });
    if (pending) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const startLockLoop = (site, game, label) => {
  const tiles = [...document.querySelectorAll("#hero-mosaic li")];
  const hero = document.getElementById("top");
  let visible = true;
  let previous = -1;
  const badge = element("span", undefined, "lock-badge");
  const tick = () => {
    if (!visible || document.hidden) return;
    const open = tiles.map((tile, index) => index).filter((index) => index !== previous && tiles[index].getBoundingClientRect().left >= window.innerWidth / 2);
    const pool = open.length ? open : tiles.map((tile, index) => index).filter((index) => index !== previous);
    const next = pool[Math.floor(Math.random() * pool.length)];
    tiles[previous]?.classList.remove("is-locked");
    previous = next;
    badge.replaceChildren(element("span", label()), element("strong", game.champions[next].name));
    tiles[next].append(badge);
    tiles[next].classList.add("is-locked");
  };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(hero);
  }
  if (!reducedMotion.matches) setInterval(tick, site.motion.lock_interval_ms);
  tick();
};

const renderStatic = (site, game) => {
  document.querySelectorAll("[data-site]").forEach((node) => { node.textContent = pick(site, node.dataset.site); });
  document.querySelectorAll("[data-site-href]").forEach((node) => { node.href = pick(site, node.dataset.siteHref); });
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--color-bg").trim();
  document.getElementById("brand-logo").src = site.brand.game_logo;
  document.getElementById("studio-link").href = site.brand.studio_url;
  document.getElementById("collab-link").href = site.brand.collab_url;
  attachVideo(document.getElementById("editor-loading"), game.editor.loading.video, game.editor.loading.poster);
  document.getElementById("studio-logo").src = site.brand.studio_logo;
  document.getElementById("studio-logo").alt = site.studio;
  document.getElementById("collab-logo").src = site.brand.collab_logo;
  document.getElementById("collab-logo").alt = site.brand.collab_name;
  document.getElementById("copyright").textContent = `© ${new Date().getFullYear()} ${site.studio}`;
  renderTitle(site);
  document.getElementById("hero-mosaic").replaceChildren(...game.champions.map((champion, index) => {
    const item = element("li");
    item.style.setProperty("--index", index);
    const image = element("img");
    image.src = champion.portrait;
    image.alt = "";
    item.append(image);
    return item;
  }));
  const names = game.champions.map((champion) => champion.name);
  document.getElementById("ticker").replaceChildren(...[...names, ...names].map((name) => element("li", name)));
};

const createState = (site) => ({ type: null, mode: null, statMax: site.stat_max, strings: null });

const renderBars = (list, stats, labels, max) => list.replaceChildren(...Object.entries(stats).flatMap(([key, value]) => {
  const meter = element("dd");
  meter.style.setProperty("--segments", max);
  meter.setAttribute("role", "meter");
  meter.setAttribute("aria-valuemin", "0");
  meter.setAttribute("aria-valuemax", String(max));
  meter.setAttribute("aria-valuenow", String(value));
  meter.setAttribute("aria-label", labels[key]);
  meter.append(...Array.from({ length: max }, (_, index) => {
    const segment = element("span");
    segment.style.setProperty("--segment", index);
    segment.classList.toggle("is-on", index < Math.round(value));
    return segment;
  }));
  return [element("dt", labels[key]), meter];
}));

const renderRoster = (game, strings, state) => {
  const content = strings.content;
  const shown = game.champions.filter((champion) => !state.type || champion.types.includes(state.type));
  fill("tpl-champion", document.getElementById("roster"), shown, (node, champion) => {
    const local = { ...champion, ...content.champions[champion.name] };
    const image = node.querySelector("img");
    image.src = champion.portrait;
    image.alt = format(strings.ui.portrait_alt, { name: champion.name });
    node.querySelector("h3").textContent = champion.name;
    node.querySelector(".role").textContent = local.role;
    node.querySelector(".desc").textContent = local.description;
    listItems(node.querySelector(".tags"), champion.abilities);
    renderBars(node.querySelector(".bars"), champion.stats, strings.ui.champion_stats, state.statMax);
  });
  document.querySelectorAll("#type-filters button").forEach((button) => {
    button.setAttribute("aria-pressed", String((button.dataset.type || null) === state.type));
  });
  observeReveals();
};

const renderFilters = (game, strings, state) => {
  const types = [...new Set(game.champions.flatMap((champion) => champion.types))].sort();
  const options = [{ value: "", label: strings.ui.filter_all }, ...types.map((type) => ({ value: type, label: strings.content.types[type] ?? type }))];
  document.getElementById("type-filters").replaceChildren(...options.map(({ value, label }) => {
    const button = element("button", label);
    button.type = "button";
    button.dataset.type = value;
    button.addEventListener("click", () => {
      state.type = value || null;
      renderRoster(game, strings, state);
    });
    return button;
  }));
  renderRoster(game, strings, state);
};

const renderModes = (game, strings, state) => {
  const content = strings.content;
  const tabs = document.getElementById("mode-tabs");
  const panel = document.getElementById("mode-panel");
  const localName = (name) => content.modes[name]?.name ?? name;
  state.mode ??= game.modes[0].name;

  const select = (name, focus) => {
    state.mode = name;
    const mode = game.modes.find((entry) => entry.name === name);
    const local = { ...mode, ...content.modes[name] };
    tabs.querySelectorAll("[role=tab]").forEach((tab) => {
      const active = tab.dataset.mode === name;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
      if (active) panel.setAttribute("aria-labelledby", tab.id);
    });
    const maps = game.maps.filter((map) => map.modes.includes(name)).map((map) => content.maps[map.name]?.name ?? map.name);
    const body = [element("h3", local.name), element("p", mode.available ? local.description : strings.ui.soon)];
    if (mode.available && maps.length) {
      const list = element("ul", undefined, "tags tags-accent");
      listItems(list, maps);
      body.push(element("p", strings.ui.played_on, "eyebrow"), list);
    }
    panel.classList.toggle("is-soon", !mode.available);
    panel.replaceChildren(...body);
    panel.classList.remove("is-switching");
    void panel.offsetWidth;
    panel.classList.add("is-switching");
  };

  tabs.replaceChildren(...game.modes.map((mode, index) => {
    const tab = element("button", localName(mode.name));
    tab.type = "button";
    tab.id = `mode-tab-${index}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "mode-panel");
    tab.dataset.mode = mode.name;
    tab.addEventListener("click", () => select(mode.name, false));
    tab.addEventListener("keydown", (event) => {
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = game.modes[(index + offset + game.modes.length) % game.modes.length];
      select(next.name, true);
    });
    return tab;
  }));
  select(state.mode, false);
};

const renderLanguage = (site, game, strings, code, state) => {
  const values = { game: site.game, studio: site.studio, version: site.release.version };
  const text = (path) => format(pick(strings, path), values);
  const content = strings.content;

  document.documentElement.lang = code;
  document.title = text("meta.title");
  document.querySelector('meta[name="description"]').content = text("meta.description");
  document.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = text(node.dataset.i18n); });
  document.querySelectorAll("[data-i18n-label]").forEach((node) => node.setAttribute("aria-label", text(node.dataset.i18nLabel)));

  document.getElementById("nav").replaceChildren(...site.nav.map((target) => {
    const item = element("li");
    item.append(link(`#${target}`, text(`sections.${target}.nav`)));
    return item;
  }));
  document.getElementById("footer-links").replaceChildren(...site.footer_links.map(({ key, href }) => {
    const item = element("li");
    item.append(link(href, text(`ui.${key}`)));
    return item;
  }));
  listItems(document.getElementById("hero-tags"), [text("ui.tagline"), text("ui.version")]);
  listItems(document.getElementById("release-meta"), strings.ui.release_meta);

  const counts = { champions: game.champions.length, maps: game.maps.length, modes: game.modes.filter((mode) => mode.available).length };
  document.getElementById("stats").replaceChildren(...Object.entries(counts).map(([key, count], index) => {
    const group = element("div", undefined, "stat reveal");
    group.style.setProperty("--index", index);
    const value = element("dd", "0");
    value.dataset.count = count;
    group.append(element("dt", strings.ui.stats[key]), value);
    return group;
  }));

  document.querySelectorAll("#lang button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === code));
  });

  fill("tpl-feature", document.getElementById("features"), strings.features, (node, feature, index) => {
    node.querySelector(".cell-index").textContent = String(index + 1).padStart(2, "0");
    node.querySelector("h3").textContent = feature.title;
    node.querySelector("p").textContent = feature.text;
  });

  renderFilters(game, strings, state);

  fill("tpl-map", document.getElementById("map-list"), game.maps, (node, map) => {
    const local = { ...map, ...content.maps[map.name] };
    const image = node.querySelector("img");
    image.src = map.image;
    image.alt = format(strings.ui.map_alt, { name: local.name });
    node.querySelector("h3").textContent = local.name;
    listItems(node.querySelector(".tags"), map.modes.map((name) => content.modes[name]?.name ?? name));
    node.querySelector("figcaption p").textContent = local.description;
    attachVideo(node.querySelector("video"), map.video, map.image);
  });

  listItems(document.getElementById("community-points"), strings.ui.community_points);
  fill("tpl-shot", document.getElementById("editor-shots"), game.editor.screenshots, (node, shot, index) => {
    const image = node.querySelector("img");
    image.src = shot;
    image.alt = format(strings.ui.editor_shot_alt, { name: index + 1 });
  });

  renderModes(game, strings, state);
  observeReveals();
};

const start = async () => {
  const [site, game] = await Promise.all([load("data/site.json"), load("data/game.json")]);
  const state = createState(site);
  const cache = new Map();
  const strings = (code) => {
    if (!cache.has(code)) cache.set(code, load(`data/i18n/${code}.json`));
    return cache.get(code);
  };
  const apply = async (code) => {
    state.strings = await strings(code);
    renderLanguage(site, game, state.strings, code, state);
    localStorage.setItem(site.storage_key, code);
  };

  renderStatic(site, game);
  trackProgress();
  document.getElementById("lang").replaceChildren(...site.languages.map((language) => {
    const button = element("button", language.label);
    button.type = "button";
    button.dataset.lang = language.code;
    button.lang = language.code;
    button.setAttribute("aria-label", language.name);
    button.addEventListener("click", () => apply(language.code));
    return button;
  }));
  await apply(pickLanguage(site));
  startLockLoop(site, game, () => state.strings.ui.locked);
  document.body.classList.add("is-ready");
};

start().catch((error) => {
  document.body.dataset.error = "true";
  console.error(error);
});
