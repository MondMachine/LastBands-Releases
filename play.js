const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const whileVisible = (node, draw) => {
  let request = 0;
  const tick = (time) => {
    draw(time / 1000);
    request = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(request);
    if (entry.isIntersecting) request = requestAnimationFrame(tick);
  }).observe(node);
};

const pointer = { x: null };
window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse") pointer.x = event.clientX;
}, { passive: true });

export const setupHeads = (list, frames) => {
  if (reducedMotion.matches) return;
  const middle = (frames - 1) / 2;
  const turned = [];
  whileVisible(list, (time) => {
    [...list.querySelectorAll(".head")].forEach((head, index) => {
      const box = head.getBoundingClientRect();
      const idle = Math.sin(time * 0.8 + index * 0.6) * 0.7;
      const aim = pointer.x === null ? idle : clamp((pointer.x - box.left - box.width / 2) / (window.innerWidth * 0.45), -1, 1);
      turned[index] = (turned[index] ?? 0) + (aim - (turned[index] ?? 0)) * 0.12;
      const frame = Math.round(middle - turned[index] * middle);
      head.style.setProperty("--frame", frame);
    });
  });
};

const wipe = ({ wipe: images, labels }, title) => {
  const root = document.createElement("div");
  const range = Object.assign(document.createElement("input"), { type: "range", min: 0, max: 100, value: 50 });
  const set = (value) => {
    root.classList.add("held");
    root.style.setProperty("--cut", `${clamp(value, 0, 100)}%`);
  };
  root.className = "wipe";
  root.append(...images.flatMap((source, index) => {
    const image = Object.assign(new Image(1280, 720), { src: source, alt: "", loading: "lazy" });
    const label = Object.assign(document.createElement("span"), { textContent: labels[index] });
    return [image, label];
  }), range);
  range.setAttribute("aria-label", `${title}: ${labels.join(" / ")}`);
  range.addEventListener("input", () => set(range.value));
  root.addEventListener("pointermove", (event) => {
    const box = root.getBoundingClientRect();
    set((event.clientX - box.left) / box.width * 100);
  });
  root.addEventListener("pointerleave", () => root.classList.remove("held"));
  return root;
};

const crosshairParts = ({ length, thickness, gap, dot, t }, open) => {
  const corner = -Math.floor(thickness / 2);
  const away = gap + open;
  const parts = dot ? [[corner, corner, thickness, thickness]] : [];
  if (length === 0) return parts;
  parts.push([corner - away - length, corner, length, thickness], [corner + thickness + away, corner, length, thickness], [corner, corner + thickness + away, thickness, length]);
  if (!t) parts.push([corner, corner - away - length, thickness, length]);
  return parts;
};

const range = ({ aim, poster }, title, { crosshairs, crosshair_shot: shot }, attachVideo) => {
  const root = Object.assign(document.createElement("button"), { type: "button", className: "range" });
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  let chosen = 0;
  let fired = -Infinity;
  let target = null;
  root.setAttribute("aria-label", title);
  root.append(video, canvas);
  attachVideo(video, aim, poster);
  root.addEventListener("pointermove", (event) => {
    const box = root.getBoundingClientRect();
    target = [event.clientX - box.left, event.clientY - box.top];
  });
  root.addEventListener("pointerleave", () => { target = null; });
  root.addEventListener("click", () => {
    chosen = (chosen + 1) % crosshairs.length;
    fired = performance.now() / 1000;
  });
  const drift = reducedMotion.matches ? 0 : 1;
  whileVisible(root, (time) => {
    const { clientWidth: width, clientHeight: height } = root;
    const density = window.devicePixelRatio;
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    }
    const crosshair = crosshairs[chosen];
    const [x, y] = target ?? [width * (0.5 + drift * 0.22 * Math.sin(time * 0.7)), height * (0.5 + drift * 0.14 * Math.sin(time * 1.1))];
    const open = shot.gap * clamp(1 - (time - fired) / shot.seconds, 0, 1);
    const parts = crosshairParts(crosshair, open);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(density * shot.scale, 0, 0, density * shot.scale, Math.round(x * density), Math.round(y * density));
    context.fillStyle = "#000000";
    parts.forEach(([left, top, w, h]) => context.fillRect(left - crosshair.outline, top - crosshair.outline, w + 2 * crosshair.outline, h + 2 * crosshair.outline));
    context.fillStyle = crosshair.color;
    parts.forEach((part) => context.fillRect(...part));
  });
  return root;
};

const clip = ({ video: source, poster }, title, site, attachVideo) => {
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
  video.setAttribute("aria-label", title);
  attachVideo(video, source, poster);
  return video;
};

export const newsMedia = (item, ...rest) => (item.wipe ? wipe : item.aim ? range : clip)(item, ...rest);
