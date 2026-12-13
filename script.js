// FERROVEX landing: ES / EN texts, hero grid with role filter, game-mode tabs.

const HEROES = [
  { id: "eyesteel",    name: "Eyesteel",     role: "hunter",   es: "Ojo mecánico sobre cuatro patas-cuchilla. Apuñala de cerca y dispara un rayo ocular a distancia.", en: "Mechanical eye on four blade legs. Stabs up close, fires an eye beam at range." },
  { id: "octoslash",   name: "Octoslash",    role: "assassin", es: "Criatura de tentáculos con bozal. Cuchilla de cerca y un tentáculo que se estira hacia donde apunta.", en: "Muzzled tentacle creature. Blade up close, a tentacle that stretches toward where it aims." },
  { id: "tankor",      name: "Tankor-RT20",  role: "tank",     es: "Robot pesado. Cada tercer disparo pega más fuerte y puede aturdir.", en: "Heavy robot. Every 3rd shot hits harder and may stun." },
  { id: "magnimus",    name: "Magnimus",     role: "mage",     es: "Gólem de lava. Sin armas: avanza arrastrándose y aplasta con puños ardientes.", en: "Lava golem. No guns: drags himself forward and smashes with burning fists." },
  { id: "ryzer",       name: "Ryzer",        role: "marksman", es: "Armadura blanca y dorada, la última esperanza de la humanidad. Su mano es un cañón de plasma.", en: "White and gold armor, the last hope of humanity. Its hand is a plasma cannon." },
  { id: "trasher",     name: "Trasher",      role: "control",  es: "Bolsa de basura llena de moscas. Deja charcos, vomita y ciega.", en: "Trash bag full of flies. Leaves puddles, vomits and blinds." },
  { id: "eccho",       name: "Eccho",        role: "scout",    es: "Mech blanco con energía verde. Súper oído, dron espía, rayo paralizante y vuelo.", en: "White mech with green energy. Super hearing, spy drone, paralyzing ray and flight." },
  { id: "firenight",   name: "Firenight",    role: "marksman", es: "Pistolero rojo. Disparos venenosos, cambia de arma, vuela 10 s y tiene visión nocturna.", en: "Red gunslinger. Poison shots, swaps guns, flies for 10 s and has night vision." },
  { id: "dolliewoo",   name: "Dolliewoo",    role: "support",  es: "Demonio de carne. Puñetazos que queman y curan; traga enemigos y sobrevive a su primera muerte.", en: "Flesh demon. Burning, healing punches; swallows enemies and survives its first death." },
  { id: "obstricrops", name: "Obstricrops",  role: "bruiser",  es: "Dos criaturas fusionadas. Brazos venenosos; al morir se divide en una de sus mitades.", en: "Two fused creatures. Poisonous arms; on death it splits into one of its halves." },
  { id: "ronan",       name: "Ronan",        role: "assassin", es: "Esqueleto con cañones gemelos y una daga de energía. Vuela, embiste y entra en furia.", en: "Skeleton with twin cannons and an energy dagger. Flies, dashes and goes berserk." },
  { id: "madamfreak",  name: "MadamFreak",   role: "mage",     es: "Muñeca en silla de ruedas. Disparos mágicos que suben el DPS, portales y ejecuciones.", en: "Doll in a wheelchair. Magic shots that ramp up DPS, portals and executions." },
];

const ROLES = {
  all:      { es: "Todos",      en: "All" },
  tank:     { es: "Tanque",     en: "Tank" },
  assassin: { es: "Asesino",    en: "Assassin" },
  marksman: { es: "Tirador",    en: "Marksman" },
  mage:     { es: "Mago",       en: "Mage" },
  support:  { es: "Soporte",    en: "Support" },
  bruiser:  { es: "Luchador",   en: "Bruiser" },
  control:  { es: "Control",    en: "Controller" },
  scout:    { es: "Explorador", en: "Scout" },
  hunter:   { es: "Cazador",    en: "Hunter" },
};

const MODES = {
  tdm: {
    es: { t: "Team Deathmatch", d: "Dos equipos de cinco. El primero en llegar al límite de bajas gana.", l: ["Reaparición por oleadas", "Paredes destructibles", "Tabla de estadísticas con Tab"] },
    en: { t: "Team Deathmatch", d: "Two teams of five. First to the kill target wins.", l: ["Wave respawns", "Destructible walls", "Stats board on Tab"] },
  },
  rescue: {
    es: { t: "Rescate", d: "En la BASE MILITAR, los atacantes entran a rescatar a los supervivientes y llevarlos al helipuerto; los defensores los retienen bajo tierra.", l: ["Rondas 5v5", "Puertas con botón y ductos de ventilación", "No dispares a los supervivientes"] },
    en: { t: "Rescue", d: "On the MILITARY BASE, the attackers break in to lead the survivors out to the helipad; the defenders hold them underground.", l: ["5v5 rounds", "Button doors and crawl ducts", "Don't shoot the survivors"] },
  },
  online: {
    es: { t: "Online", d: "Crea tu propio servidor local en el puerto UDP 7777: tus amigos entran con tu IP (misma red, VPN o con el puerto abierto en tu router).", l: ["Sala con equipos, campeones y skins", "Partidas ranked por rangos", "Chat de texto y de voz (V)"] },
    en: { t: "Online", d: "Host your own local server on UDP port 7777: friends join with your IP (same network, a VPN, or with the port open on your router).", l: ["Lobby with teams, champions and skins", "Ranked matches with tiers", "Text and voice chat (V)"] },
  },
  bots: {
    es: { t: "Contra bots", d: "Practica sin conexión contra nueve bots y aprende cada héroe.", l: ["Sin internet", "Todos los héroes disponibles", "Ideal para probar habilidades"] },
    en: { t: "Versus bots", d: "Practice offline against nine bots and learn every hero.", l: ["No internet needed", "Every hero available", "Great for trying abilities"] },
  },
};

const TEXT = {
  es: {
    "nav.game": "El juego", "nav.heroes": "Héroes", "nav.modes": "Modos", "nav.studio": "Estudio",
    "hero.kicker": "Hero shooter 5v5 · Windows",
    "hero.lead": "Doce monstruos, máquinas y mutantes bajo un cielo radiactivo. Elige tu héroe, rompe las paredes y gana el reactor.",
    "hero.download": "DESCARGAR GRATIS",
    "hero.meta": "Versión 0.1.9 · Windows 10/11 · 64-bit · ~1 GB · se actualiza solo",
    "game.title": "El juego",
    "game.c1t": "Partidas 5v5", "game.c1": "Dos equipos de cinco. Juega con amigos en tu propio servidor o practica contra bots.",
    "game.c2t": "Mapa destructible", "game.c2": "Las paredes y objetos se rompen: abre tu propio camino o deja al enemigo sin cobertura.",
    "game.c3t": "Draft y chat de voz", "game.c3": "Elige héroe por turnos antes de la partida y habla con tu equipo pulsando V.",
    "game.c4t": "Launcher con actualizaciones", "game.c4": "Instálalo una vez; el launcher descarga cada parche nuevo automáticamente.",
    "heroes.title": "Héroes", "heroes.sub": "Doce personajes con habilidades y pasivas únicas.",
    "modes.title": "Modalidades", "modes.tdm": "Team Deathmatch", "modes.rescue": "Rescate", "modes.online": "Online", "modes.bots": "Contra bots",
    "studio.title": "MondMachine",
    "studio.p1": "MondMachine es un estudio independiente de videojuegos. Hacemos juegos de acción multijugador con personajes raros, mundos oscuros y mucha destrucción.",
    "studio.p2": "FERROVEX es nuestro primer juego. Está en desarrollo activo: cada versión nueva llega a tu PC a través del launcher.",
    "studio.f1": "Fundado", "studio.f2": "Motor", "studio.f3": "Héroes",
    "foot.github": "GitHub",
  },
  en: {
    "nav.game": "The game", "nav.heroes": "Heroes", "nav.modes": "Modes", "nav.studio": "Studio",
    "hero.kicker": "5v5 hero shooter · Windows",
    "hero.lead": "Twelve monsters, machines and mutants under a radioactive sky. Pick your hero, break the walls and win the reactor.",
    "hero.download": "DOWNLOAD FREE",
    "hero.meta": "Version 0.1.9 · Windows 10/11 · 64-bit · ~1 GB · updates itself",
    "game.title": "The game",
    "game.c1t": "5v5 matches", "game.c1": "Two teams of five. Play with friends on your own server or practice against bots.",
    "game.c2t": "Destructible map", "game.c2": "Walls and props break: carve your own path or strip the enemy of cover.",
    "game.c3t": "Draft and voice chat", "game.c3": "Pick heroes in turns before the match and talk to your team by holding V.",
    "game.c4t": "Self-updating launcher", "game.c4": "Install once; the launcher downloads every new patch automatically.",
    "heroes.title": "Heroes", "heroes.sub": "Twelve characters with unique abilities and passives.",
    "modes.title": "Game modes", "modes.tdm": "Team Deathmatch", "modes.rescue": "Rescue", "modes.online": "Online", "modes.bots": "Versus bots",
    "studio.title": "MondMachine",
    "studio.p1": "MondMachine is an independent game studio. We make multiplayer action games with strange characters, dark worlds and lots of destruction.",
    "studio.p2": "FERROVEX is our first game. It is in active development: every new version reaches your PC through the launcher.",
    "studio.f1": "Founded", "studio.f2": "Engine", "studio.f3": "Heroes",
    "foot.github": "GitHub",
  },
};

let lang = localStorage.getItem("ferrovex-lang") || (navigator.language.startsWith("es") ? "es" : "en");
let role = "all";
let mode = "tdm";

function renderHeroes() {
  const grid = document.getElementById("heroGrid");
  grid.innerHTML = "";
  HEROES.filter(h => role === "all" || h.role === role).forEach(h => {
    const card = document.createElement("article");
    card.className = "hero-card";
    card.innerHTML = `
      <img src="assets/heroes/${h.id}.jpg" alt="${h.name}" loading="lazy">
      <div class="info">
        <h4>${h.name}</h4>
        <span class="role">${ROLES[h.role][lang]}</span>
        <p>${h[lang]}</p>
      </div>`;
    grid.appendChild(card);
  });
}

function renderFilters() {
  const box = document.getElementById("roleFilters");
  box.innerHTML = "";
  const used = ["all", ...new Set(HEROES.map(h => h.role))];
  used.forEach(r => {
    const b = document.createElement("button");
    b.textContent = ROLES[r][lang];
    b.className = r === role ? "active" : "";
    b.onclick = () => { role = r; renderFilters(); renderHeroes(); };
    box.appendChild(b);
  });
}

function renderMode() {
  const m = MODES[mode][lang];
  document.getElementById("modePanel").innerHTML =
    `<h3>${m.t}</h3><p>${m.d}</p><ul>${m.l.map(x => `<li>${x}</li>`).join("")}</ul>`;
  document.querySelectorAll("#modeTabs button").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
}

function setLang(l) {
  lang = l;
  localStorage.setItem("ferrovex-lang", l);
  document.documentElement.lang = l;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const t = TEXT[l][el.dataset.i18n];
    if (t) el.textContent = t;
  });
  document.querySelectorAll(".lang button").forEach(b => b.classList.toggle("active", b.dataset.lang === l));
  renderFilters();
  renderHeroes();
  renderMode();
}

document.querySelectorAll(".lang button").forEach(b => b.onclick = () => setLang(b.dataset.lang));
document.querySelectorAll("#modeTabs button").forEach(b => b.onclick = () => { mode = b.dataset.mode; renderMode(); });
document.getElementById("year").textContent = new Date().getFullYear();
setLang(lang);
