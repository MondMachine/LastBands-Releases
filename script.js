import { newsMedia, setupHeads } from "./play.js";
import { startHero } from "./hero.js";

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

const fill = (templateId, target, items, render) => {
  const template = document.getElementById(templateId);
  target.replaceChildren(...items.map((item, index) => {
    const node = template.content.firstElementChild.cloneNode(true);
    render(node, item, index);
    return node;
  }));
};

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

const onceVisible = (node, action) => {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    action();
  }, { threshold: 0.6 });
  observer.observe(node);
};

const setupLogo = (link, image, href) => {
  link.href = href;
  link.querySelector("img").src = image;
  link.querySelectorAll(".part").forEach((part) => { part.style.backgroundImage = `url("${image}")`; });
  let current = null;
  const run = () => {
    if (reducedMotion.matches) return Promise.resolve();
    link.classList.add("running");
    current ??= Promise.allSettled(link.getAnimations({ subtree: true }).map((animation) => animation.finished)).then(() => {
      link.classList.remove("running");
      current = null;
    });
    return current;
  };
  link.addEventListener("pointerenter", run);
  link.addEventListener("focus", run);
  onceVisible(link, run);
  link.addEventListener("click", async (event) => {
    if (reducedMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    await run();
    window.location.assign(link.href);
  });
};

const setupLanguageMenu = (site, apply) => {
  const root = document.getElementById("lang");
  const toggle = document.getElementById("lang-toggle");
  const menu = document.getElementById("lang-menu");
  const open = (value) => {
    menu.hidden = !value;
    toggle.setAttribute("aria-expanded", String(value));
  };
  menu.replaceChildren(...site.languages.map((language) => {
    const item = element("li");
    const button = element("button", language.name);
    Object.assign(button, { type: "button", lang: language.code });
    button.dataset.lang = language.code;
    button.addEventListener("click", () => {
      open(false);
      toggle.focus();
      apply(language.code);
    });
    item.append(button);
    return item;
  }));
  toggle.addEventListener("click", () => {
    open(menu.hidden);
    if (!menu.hidden) menu.querySelector("[aria-current]")?.focus();
  });
  document.addEventListener("click", (event) => { if (!root.contains(event.target)) open(false); });
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menu.hidden) return;
    open(false);
    toggle.focus();
  });
};

const markLanguage = (site, code, label) => {
  const language = site.languages.find((entry) => entry.code === code);
  document.getElementById("lang-current").textContent = language.label;
  document.getElementById("lang-toggle").setAttribute("aria-label", `${label}: ${language.name}`);
  document.querySelectorAll("#lang-menu button").forEach((button) => {
    if (button.dataset.lang === code) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
};

const pickLanguage = (site) => {
  const codes = site.languages.map((language) => language.code);
  const stored = localStorage.getItem(site.storage_key);
  const browser = navigator.languages.map((code) => code.slice(0, 2)).find((code) => codes.includes(code));
  return [stored, browser].find((code) => codes.includes(code)) ?? site.default_language;
};

const renderStatic = (site, game) => {
  document.querySelectorAll("[data-site-href]").forEach((node) => { node.href = pick(site, node.dataset.siteHref); });
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  const logo = document.getElementById("brand-logo");
  logo.src = site.brand.game_logo;
  logo.alt = site.game;
  setupLogo(document.getElementById("studio-link"), site.brand.studio_logo, site.brand.studio_url);
  setupLogo(document.getElementById("collab-link"), site.brand.collab_logo, site.brand.collab_url);
  attachVideo(document.getElementById("lineup"), site.sync.lineup.video, site.sync.lineup.poster);
  setupHeads(document.getElementById("ranks"), game.ranked.frames);
  attachVideo(document.getElementById("editor-loading"), game.editor.loading.video, game.editor.loading.poster);
  document.getElementById("copyright").textContent = `© ${new Date().getFullYear()} ${site.studio}`;
  document.getElementById("hero-image").src = game.hero.image;
  if (!reducedMotion.matches) startHero(document.getElementById("hero-art"), game.hero, site.hero).catch(console.error);
};

const createState = (site) => ({ champion: site.default_champion, ability: 0, statMax: site.stat_max });

const renderStats = (list, stats, labels, max) => list.replaceChildren(...Object.entries(stats).flatMap(([key, value]) => {
  const meter = element("dd");
  Object.entries({ role: "meter", "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": value, "aria-label": labels[key] })
    .forEach(([name, content]) => meter.setAttribute(name, content));
  const level = element("span");
  level.style.setProperty("--level", `${(100 * value) / max}%`);
  meter.append(level);
  return [element("dt", labels[key]), meter];
}));

const fillTabs = (list, panel, items, onSelect) => {
  const select = (index, focus) => {
    [...list.children].forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
      if (active) panel.setAttribute("aria-labelledby", tab.id);
    });
    onSelect(items[index], focus !== undefined);
  };
  list.replaceChildren(...items.map(({ name, image }, index) => {
    const tab = element("button");
    Object.assign(tab, { type: "button", id: `${list.id}-${index}`, title: name });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    const picture = element("img");
    Object.assign(picture, { src: image, alt: name });
    tab.append(picture);
    tab.addEventListener("click", () => select(index, false));
    tab.addEventListener("keydown", (event) => {
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      select((index + offset + items.length) % items.length, true);
    });
    return tab;
  }));
  return select;
};

const playClip = (clip, { video, poster }, byUser) => {
  if (clip.getAttribute("src") === video) return;
  clip.poster = poster;
  clip.autoplay = byUser && !reducedMotion.matches;
  clip.src = video;
};

const renderChampions = (game, strings, state) => {
  const clip = document.getElementById("champion-clip");
  const write = (id, text) => { document.getElementById(id).textContent = text; };

  const showChampion = (champion, byUser) => {
    const local = { ...champion, ...strings.content.champions[champion.name] };
    if (state.champion !== champion.name) Object.assign(state, { champion: champion.name, ability: 0 });
    write("champion-name", champion.name);
    write("champion-role", local.role);
    write("champion-description", local.description);
    renderStats(document.getElementById("champion-stats"), champion.stats, strings.ui.champion_stats, state.statMax);

    const items = champion.abilities.map((ability) => ({ ...ability, image: ability.icon }));
    const selectAbility = fillTabs(document.getElementById("abilities"), document.getElementById("ability"), items, (ability, chosen) => {
      state.ability = items.indexOf(ability);
      write("ability-name", ability.name);
      write("ability-text", local.abilities[ability.kind]);
      clip.setAttribute("aria-label", `${champion.name}: ${ability.name}`);
      playClip(clip, ability, chosen || byUser);
    });
    selectAbility(state.ability);
  };

  const items = game.champions.map((champion) => ({ ...champion, image: champion.portrait }));
  const selectChampion = fillTabs(document.getElementById("picker"), document.getElementById("champion"), items, showChampion);
  selectChampion(items.findIndex((champion) => champion.name === state.champion));
  videoObserver?.observe(clip);
};

const EDGE = 0.07;

const followFilm = (video, { cues }, node, mode) => {
  let chosen = 0;
  const lines = mode.steps.map(({ text }) => element("p", format(text, mode.values)));
  const buttons = mode.steps.map(({ title }, index) => {
    const button = element("button", format(title, mode.values));
    button.type = "button";
    button.addEventListener("click", () => select(index));
    return button;
  });
  const select = (index) => {
    chosen = index;
    video.currentTime = cues[index];
    if (!reducedMotion.matches) video.play().catch(() => {});
    show();
  };
  const show = () => {
    buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === chosen)));
    lines.forEach((line, index) => line.classList.toggle("said", index === chosen));
  };
  const repeat = (now, { mediaTime }) => {
    const end = cues[chosen + 1] ?? video.duration;
    if (!video.seeking && (mediaTime < cues[chosen] - EDGE || mediaTime >= end - EDGE)) video.currentTime = cues[chosen];
    video.requestVideoFrameCallback(repeat);
  };
  node.querySelector(".steps").replaceChildren(...buttons.map((button) => {
    const item = element("li");
    item.append(button);
    return item;
  }));
  node.querySelector(".says").replaceChildren(...lines);
  video.requestVideoFrameCallback?.(repeat);
  show();
};

const renderNews = (site, { features }) => {
  fill("tpl-news", document.getElementById("news"), site.news, (node, item, index) => {
    const { title, text } = features[index];
    node.querySelector("h3").textContent = title;
    node.querySelector("p").textContent = text;
    node.querySelector(".media").append(newsMedia(item, title, site, attachVideo));
  });
};

const renderModes = (game, strings) => {
  const { content, ranked } = strings;
  const local = (mode) => ({ ...mode, ...content.modes[mode.name] });

  fill("tpl-mode", document.getElementById("mode-list"), game.modes, (node, source) => {
    const mode = local(source);
    const video = node.querySelector("video");
    node.querySelector("h3").textContent = mode.name;
    node.querySelector("p").textContent = [mode.description, mode.note].filter(Boolean).map((text) => format(text, mode.values)).join(" ");
    video.setAttribute("aria-label", mode.name);
    attachVideo(video, mode.film.video, mode.film.poster);
    followFilm(video, mode.film, node, mode);
  });

  document.getElementById("ranked-rules").textContent = format(ranked.rules, game.ranked.values);
  document.getElementById("ranked-note").textContent = ranked.note;
  fill("tpl-rank", document.getElementById("ranks"), game.ranked.tiers, (node, tier) => {
    const head = node.querySelector(".head");
    head.style.backgroundImage = `url("${tier.emblem}")`;
    head.style.setProperty("--frames", game.ranked.frames);
    node.querySelector("span").textContent = tier.name;
  });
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

  document.querySelectorAll("[data-i18n-alt]").forEach((node) => { node.alt = text(node.dataset.i18nAlt); });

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
  markLanguage(site, code, text("ui.language_label"));
  renderChampions(game, strings, state);

  fill("tpl-map", document.getElementById("map-list"), game.maps, (node, map) => {
    const local = { ...map, ...content.maps[map.name] };
    const image = node.querySelector("img");
    image.src = map.image;
    image.alt = format(strings.ui.map_alt, { name: local.name });
    node.querySelector("h3").textContent = local.name;
    node.querySelector(".role").textContent = map.modes.map((name) => content.modes[name]?.name ?? name).join(", ");
    node.querySelector(".map-text").textContent = local.description;
    attachVideo(node.querySelector("video"), map.video, map.image);
  });

  fill("tpl-shot", document.getElementById("editor-shots"), game.editor.screenshots, (node, shot, index) => {
    const image = node.querySelector("img");
    image.src = shot;
    image.alt = format(strings.ui.editor_shot_alt, { name: index + 1 });
  });

  renderModes(game, strings);
  renderNews(site, strings);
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
    renderLanguage(site, game, await strings(code), code, state);
    localStorage.setItem(site.storage_key, code);
  };

  renderStatic(site, game);
  setupLanguageMenu(site, apply);
  await apply(pickLanguage(site));
};

start().catch((error) => {
  document.body.dataset.error = "true";
  console.error(error);
});
