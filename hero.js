const VERTEX = "attribute vec2 corner; varying vec2 place; void main() { place = vec2(corner.x, -corner.y) * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }";

const loadImage = async (source) => {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
};

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
};

const bindTexture = (gl, program, image, name, unit) => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, name), unit);
};

export const startHero = async (stage, sources, settings) => {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return;

  const [fragment, art, lightning, depth] = await Promise.all([
    fetch(settings.shader).then((response) => response.text()),
    ...[sources.image, sources.lightning, sources.depth].map(loadImage),
  ]);
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  bindTexture(gl, program, art, "art", 0);
  bindTexture(gl, program, lightning, "lightning", 1);
  bindTexture(gl, program, depth, "depth", 2);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const [crop, origin, shift, time] = ["crop", "origin", "shift", "time"].map(uniform);
  gl.uniform1f(uniform("smoke"), settings.smoke);

  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  let visible = true;
  let frame = 0;

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio, settings.max_pixel_ratio);
    canvas.width = Math.round(stage.clientWidth * ratio);
    canvas.height = Math.round(stage.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const wide = canvas.width / canvas.height / (art.width / art.height);
    const size = [Math.min(1, wide) / settings.zoom, Math.min(1, 1 / wide) / settings.zoom];
    gl.uniform2f(crop, ...size);
    gl.uniform2f(origin, ...size.map((length, axis) => (1 - length) * settings.anchor[axis]));
  };

  const draw = (now) => {
    frame = 0;
    if (!visible || document.hidden) return;
    eased.x += (pointer.x - eased.x) * settings.follow;
    eased.y += (pointer.y - eased.y) * settings.follow;
    const scrolled = Math.min(window.scrollY / stage.clientHeight, 1);
    gl.uniform2f(shift, eased.x * settings.shift[0], eased.y * settings.shift[1] - scrolled * settings.scroll);
    gl.uniform1f(time, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };
  const wake = () => { frame ||= requestAnimationFrame(draw); };

  window.addEventListener("pointermove", (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  resize();
  stage.append(canvas);
  wake();
};
