// Draws a Gaussian splat (.sog) on a WebGL2 canvas, and nothing else: no controls, no scene, no effects. It runs in a worker
// (draw.ts), so however much work it is, the page and its scroll never wait for it. Our tours' usual viewer is a 3 MB engine that has to
// live on the page's own thread.

/** x, y, z in metres, then heading, tilt and roll in degrees. */
export type Place = readonly number[];
/** What is to be seen: from where, the size of the view and how far it sees (focal length), all three in CSS pixels, and how
    much of the photograph lies over the scan (0..1). */
/** (over: the photograph is seen from here instead, lying flat over whatever the scan shows) */
export type View = { at: Place; w: number; h: number; focal: number; photo: number; over?: { at: Place; focal: number } };
/** A camera given by its right, up and back in the world rather than by heading, tilt and roll (live/held.ts), its focal length in
    pixels drawn, and where the middle of the picture is, in pixels from the middle of the view. */
export type Seen = { eye: readonly number[]; basis: number[][]; focal: number; centre: number[] };
/** Where the photograph was taken from, and how wide it sees, in degrees across. */
export type Photo = { src: string; at: Place; lens: number };

type Meta = {
  count: number;
  means: { mins: number[]; maxs: number[]; files: string[] };
  scales: { codebook: number[]; files: string[] };
  quats: { files: string[] };
  sh0: { codebook: number[]; files: string[] };
};

/** The files in a .sog, which is a zip that packs nothing. */
function unzip(buffer: ArrayBuffer) {
  const view = new DataView(buffer), text = new TextDecoder(), files = new Map<string, Uint8Array<ArrayBuffer>>();
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Not a .sog file");
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const size = view.getUint32(at + 20, true), name = view.getUint16(at + 28, true), local = view.getUint32(at + 42, true);
    const from = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    files.set(text.decode(new Uint8Array(buffer, at + 46, name)), new Uint8Array(buffer, from, size));
    at += 46 + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

const half = new Float32Array(1), bits = new Uint32Array(half.buffer);
function toHalf(v: number) {
  half[0] = v;
  const b = bits[0], sign = (b >>> 16) & 0x8000, e = ((b >>> 23) & 255) - 112;
  if (e <= 0) return e < -10 ? sign : sign | (((b & 0x7fffff) | 0x800000) >> (14 - e));
  return e > 30 ? sign | 0x7bff : sign | (e << 10) | ((b >>> 13) & 0x3ff);
}

/** Shapes are kept as half floats, this many times larger, so that the thinnest splats are not lost. */
const LARGER = 1024;

/** BONES: each splat moves with up to two of the hands' bones (live/held.ts), as its last number says. */
const splatVertex = (bones: boolean) => `#version 300 es
${bones ? "#define BONES" : ""}
precision highp float;
precision highp int;
uniform highp usampler2D data;
uniform mat3 turn;
uniform vec3 eye;
uniform vec2 size;
uniform float focal;
uniform vec2 centre;
#ifdef BONES
uniform mat4 bones[7];
#endif
in vec2 corner;
in uint index;
out vec4 colour;
out vec2 at;
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  ivec2 cell = ivec2(int(index & 1023u) << 1, int(index >> 10));
  uvec4 a = texelFetch(data, cell, 0);
  vec3 here = uintBitsToFloat(a.xyz);
#ifdef BONES
  // (blended between its two bones, so a thumb bends smoothly at its joints)
  uvec4 b = texelFetch(data, cell + ivec2(1, 0), 0);
  float near = float((b.w >> 16) & 255u) / 255.0;
  mat4 move = bones[b.w & 255u] * near + bones[(b.w >> 8) & 255u] * (1.0 - near);
  here = (move * vec4(here, 1.0)).xyz;
#endif
  vec3 c = turn * (here - eye);
  float z = -c.z;
  if (z < 0.12) return;
#ifndef BONES
  uvec4 b = texelFetch(data, cell + ivec2(1, 0), 0);
#endif
  vec2 u = unpackHalf2x16(b.x), v = unpackHalf2x16(b.y), w = unpackHalf2x16(b.z);
  mat3 shape = mat3(u.x, u.y, v.x, u.y, v.y, w.x, v.x, w.x, w.y) / ${LARGER}.0;
#ifdef BONES
  shape = mat3(move) * shape * transpose(mat3(move));
#endif
  float k = focal / z;
  mat3 flat3 = mat3(k, 0.0, 0.0, 0.0, k, 0.0, k * c.x / z, k * c.y / z, 0.0) * turn;
  mat3 seen = flat3 * shape * transpose(flat3);
  float p = seen[0][0] + 0.3, q = seen[0][1], r = seen[1][1] + 0.3;
  float mid = 0.5 * (p + r), radius = length(vec2(0.5 * (p - r), q));
  float most = min(1024.0, min(size.x, size.y));
  float l1 = 2.0 * min(sqrt(2.0 * (mid + radius)), most), l2 = 2.0 * min(sqrt(2.0 * max(mid - radius, 0.1)), most);
  vec2 middle = c.xy * k + centre;
  if (any(greaterThan(abs(middle) - l1, 0.5 * size))) return;
  vec2 along = radius < 1e-5 ? vec2(1.0, 0.0) : normalize(abs(q) < 1e-5 ? (p >= r ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) : vec2(q, mid + radius - p));
  vec2 place = middle + corner.x * l1 * along + corner.y * l2 * vec2(along.y, -along.x);
  colour = vec4(a.w & 255u, (a.w >> 8) & 255u, (a.w >> 16) & 255u, a.w >> 24) / 255.0;
  at = corner;
  gl_Position = vec4(place / (0.5 * size), 0.0, 1.0);
}`;
const splatFragment = `#version 300 es
precision mediump float;
in vec4 colour;
in vec2 at;
out vec4 picture;
void main() {
  float d = dot(at, at);
  if (d > 1.0) discard;
  float a = colour.a * (exp(-4.0 * d) - 0.0183156) * 1.0186574;
  picture = vec4(colour.rgb * a, a);
}`;
const photoVertex = `#version 300 es
uniform mat3 turn;
uniform vec3 eye;
uniform vec2 size;
uniform float focal;
uniform vec3 corners[4];
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 c = turn * (corners[gl_VertexID] - eye);
  gl_Position = vec4(c.xy * focal / (0.5 * size), 0.0, -c.z);
}`;
const photoFragment = `#version 300 es
precision mediump float;
uniform sampler2D photo;
uniform float much;
in vec2 at;
out vec4 picture;
void main() { picture = vec4(texture(photo, at).rgb, 1.0) * much; }`;

/** The camera's right, up and back, in the world. */
export function axes([, , , yaw, pitch, roll = 0]: Place) {
  const rad = Math.PI / 180, cy = Math.cos(yaw * rad), sy = Math.sin(yaw * rad), cp = Math.cos(pitch * rad), sp = Math.sin(pitch * rad);
  const cr = Math.cos(roll * rad), sr = Math.sin(roll * rad);
  const x = [cy, 0, -sy], y = [sy * sp, cp, cy * sp], z = [sy * cp, -sp, cy * cp];
  return [x.map((v, i) => v * cr + y[i] * sr), y.map((v, i) => v * cr - x[i] * sr), z];
}

/** The hero's camera, the showings' and the photo steps'. */
export const CAMERAS = 3;

const stepped = (v: number, by: number) => by ** Math.round(Math.log(v) / Math.log(by));

/** How far in front of where it was taken the photograph hangs, in metres: about as far as the middle of the room. */
const HANGS = 3.5;

export class Splat {
  readonly gl: WebGL2RenderingContext;
  positions = new Float32Array(0);
  count = 0;
  /** For each camera the splats in its order, and how many. More than one can be at work while one section leaves and the next comes. */
  private orders: { buffer: WebGLBuffer; rows: WebGLVertexArrayObject; count: number }[] = [];
  private splats: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
  private picture: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
  private data: WebGLTexture | null = null;
  private photo: WebGLTexture | null = null;
  private corners = new Float32Array(12);
  private none: WebGLVertexArrayObject;

  /** For a splat made with bones (live/held.ts), how each bone has moved: seven 4 by 4, the first standing still. */
  bones: Float32Array | null = null;

  /** clear: a canvas that is seen through where nothing is drawn (the hands over the page), not one the colour of the night. */
  constructor(readonly canvas: OffscreenCanvas, { bones = false, clear = false } = {}) {
    // (the caveat: no graphics card, so everything would be worked out by the processor)
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true, alpha: clear, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    const names = gl?.getExtension("WEBGL_debug_renderer_info");
    if (!gl || (names && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)))) throw new Error("no graphics card for it");
    this.gl = gl;
    if (bones) this.bones = new Float32Array(7 * 16).map((_, i) => (i % 16) % 5 === 0 ? 1 : 0);
    this.splats = this.program(splatVertex(bones), splatFragment);
    this.picture = this.program(photoVertex, photoFragment);
    this.none = gl.createVertexArray()!;
    const square = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(this.splats.program, "corner"), index = gl.getAttribLocation(this.splats.program, "index");
    for (let i = 0; i < CAMERAS; i++) {
      const rows = gl.createVertexArray()!, buffer = gl.createBuffer()!;
      gl.bindVertexArray(rows);
      gl.bindBuffer(gl.ARRAY_BUFFER, square);
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribIPointer(index, 1, gl.UNSIGNED_INT, 0, 0);
      gl.vertexAttribDivisor(index, 1);
      this.orders.push({ buffer, rows, count: 0 });
    }
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (clear) gl.clearColor(0, 0, 0, 0);
    else gl.clearColor(0.07, 0.09, 0.1, 1);
  }

  private program(vertex: string, fragment: string) {
    const gl = this.gl, program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader");
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Program");
    const known = new Map<string, WebGLUniformLocation | null>();
    return { program, at: (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name));
      return known.get(name)!;
    } };
  }

  /** A picture's exact bytes. (A 2D canvas would change the colours where the fourth number, which is not see-throughness, is small.) */
  private async bytes(file: Uint8Array<ArrayBuffer>) {
    const gl = this.gl, image = await createImageBitmap(new Blob([file], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const texture = gl.createTexture(), frame = gl.createFramebuffer(), out = new Uint8Array(image.width * image.height * 4);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.readPixels(0, 0, image.width, image.height, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(texture);
    image.close();
    return out;
  }

  /** skin: for a splat made with bones, which bones each splat goes with (live/held.ts), from where the splats are. */
  async load(src: string, skin?: (places: Float32Array) => Uint32Array) {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`${src}: ${response.status}`);
    const files = unzip(await response.arrayBuffer());
    const meta: Meta = JSON.parse(new TextDecoder().decode(files.get("meta.json")));
    const read = (name: string) => this.bytes(files.get(name)!);
    const low = await read(meta.means.files[0]), high = await read(meta.means.files[1]), quats = await read(meta.quats.files[0]);
    const scales = await read(meta.scales.files[0]), colours = await read(meta.sh0.files[0]);
    const n = (this.count = meta.count), rows = Math.ceil(n / 1024);
    const out = new Uint32Array(2048 * rows * 4), places = (this.positions = new Float32Array(n * 3)), asBits = new Uint32Array(places.buffer);
    const { mins, maxs } = meta.means;
    const spread = meta.scales.codebook.map(v => Math.exp(2 * v) * LARGER), shade = meta.sh0.codebook.map(v => Math.max(0, Math.min(255, Math.round((0.5 + v * 0.28209479177387814) * 255))));
    const q = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      for (let m = 0; m < 3; m++) {
        const v = mins[m] + (maxs[m] - mins[m]) * (((high[j + m] << 8) | low[j + m]) / 65535), size = Math.exp(Math.abs(v)) - 1;
        // The scan lies on its head in the file: turned half round z, x and y change sign.
        places[i * 3 + m] = (v < 0 ? -size : size) * (m < 2 ? -1 : 1);
      }
      const a = (quats[j] / 255 - 0.5) * Math.SQRT2, b = (quats[j + 1] / 255 - 0.5) * Math.SQRT2, c = (quats[j + 2] / 255 - 0.5) * Math.SQRT2;
      const d = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c)), largest = quats[j + 3] - 252;
      if (largest === 0) { q[0] = a; q[1] = b; q[2] = c; q[3] = d; } else { q[3] = a; q[0] = largest === 1 ? d : b; q[1] = largest === 1 ? b : largest === 2 ? d : c; q[2] = largest === 3 ? d : c; }
      const [x, y, z, w] = q;
      const sx = spread[scales[j]], sy = spread[scales[j + 1]], sz = spread[scales[j + 2]];
      const r00 = 1 - 2 * (y * y + z * z), r01 = 2 * (x * y - z * w), r02 = 2 * (x * z + y * w), r10 = 2 * (x * y + z * w), r11 = 1 - 2 * (x * x + z * z);
      const r12 = 2 * (y * z - x * w), r20 = 2 * (x * z - y * w), r21 = 2 * (y * z + x * w), r22 = 1 - 2 * (x * x + y * y);
      const xx = r00 * r00 * sx + r01 * r01 * sy + r02 * r02 * sz, xy = r00 * r10 * sx + r01 * r11 * sy + r02 * r12 * sz, yy = r10 * r10 * sx + r11 * r11 * sy + r12 * r12 * sz;
      const xz = -(r00 * r20 * sx + r01 * r21 * sy + r02 * r22 * sz), yz = -(r10 * r20 * sx + r11 * r21 * sy + r12 * r22 * sz), zz = r20 * r20 * sx + r21 * r21 * sy + r22 * r22 * sz;
      const o = i * 8;
      out[o] = asBits[i * 3];
      out[o + 1] = asBits[i * 3 + 1];
      out[o + 2] = asBits[i * 3 + 2];
      out[o + 3] = shade[colours[j]] | (shade[colours[j + 1]] << 8) | (shade[colours[j + 2]] << 16) | (colours[j + 3] << 24);
      out[o + 4] = toHalf(xx) | (toHalf(xy) << 16);
      out[o + 5] = toHalf(xz) | (toHalf(yy) << 16);
      out[o + 6] = toHalf(yz) | (toHalf(zz) << 16);
    }
    if (skin) {
      const bones = skin(places);
      for (let i = 0; i < n; i++) out[i * 8 + 7] = bones[i];
    }
    const gl = this.gl;
    gl.deleteTexture(this.data); // (of a heavier scan that was tried first)
    this.data = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.data);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, 2048, rows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, out);
    for (const { buffer } of this.orders) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, n * 4, gl.DYNAMIC_DRAW);
    }
    return response.url;
  }

  async loadPhoto({ src, at, lens }: Photo) {
    const gl = this.gl, image = await createImageBitmap(await (await fetch(src)).blob());
    this.photo = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.photo);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    this.place(at, lens, image.height / image.width);
    image.close();
  }

  /** Where the photograph hangs. Its corners go left to right, then down, as its pixels do. */
  place(at: Place, lens: number, ratio: number) {
    const [right, up, back] = axes(at), x = HANGS * Math.tan((lens * Math.PI) / 360), y = x * ratio;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], i) => {
      for (let m = 0; m < 3; m++) this.corners[i * 3 + m] = at[m] + right[m] * x * sx + up[m] * y * sy - back[m] * HANGS;
    });
  }

  /** The splats in the order they are drawn in, the farthest first. */
  sorted(camera: number, order: Uint32Array, count: number) {
    const gl = this.gl, mine = this.orders[camera];
    gl.bindBuffer(gl.ARRAY_BUFFER, mine.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, order, 0, count);
    mine.count = count;
  }

  /** Into the lower left corner of the canvas, which is as large as the largest view. Says how large the picture is.
      scale: how many pixels are drawn for each CSS pixel. */
  draw({ at, w, h, focal, photo, over = { at, focal } }: View, scale: number, camera = 0) {
    const gl = this.gl;
    // In steps of size and of shape, as a canvas that changes size every frame makes the page lay itself out every frame. The page
    // fills the view with the picture (object-fit: cover), so what is between two steps is not seen.
    const area = stepped(w * h * scale * scale, 1.25), shape = stepped(w / h, 1.12);
    const wide = Math.max(16, Math.round(Math.sqrt(area * shape))), tall = Math.max(16, Math.round(Math.sqrt(area / shape)));
    if (this.canvas.width < wide) this.canvas.width = wide;
    if (this.canvas.height < tall) this.canvas.height = tall;
    gl.viewport(0, 0, wide, tall);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const from = (place: { at: Place; focal: number }): Seen => ({ eye: place.at, basis: axes(place.at), focal: place.focal / Math.max(w / wide, h / tall), centre: [0, 0] });
    if (photo < 1) this.splatsFrom(from({ at, focal }), wide, tall, camera);
    if (photo > 0 && this.photo) {
      this.set(this.picture, from(over), wide, tall);
      gl.uniform3fv(this.picture.at("corners"), this.corners);
      gl.uniform1f(this.picture.at("much"), photo);
      gl.bindTexture(gl.TEXTURE_2D, this.photo);
      gl.bindVertexArray(this.none);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return [wide, tall];
  }

  private set({ program, at: where }: typeof this.splats, { eye, basis: [x, y, z], focal, centre }: Seen, wide: number, tall: number) {
    const gl = this.gl;
    gl.useProgram(program);
    gl.uniformMatrix3fv(where("turn"), false, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]);
    gl.uniform3f(where("eye"), eye[0], eye[1], eye[2]);
    gl.uniform2f(where("size"), wide, tall);
    gl.uniform1f(where("focal"), focal);
    if (program !== this.splats.program) return;
    gl.uniform2f(where("centre"), centre[0], centre[1]);
    if (this.bones) gl.uniformMatrix4fv(where("bones"), false, this.bones);
  }

  /** The splats as seen from there, in the camera's order, into the lower left corner, wide by tall (pixels). */
  splatsFrom(seen: Seen, wide: number, tall: number, camera = 0) {
    const gl = this.gl;
    if (!this.data) return;
    this.set(this.splats, seen, wide, tall);
    gl.bindTexture(gl.TEXTURE_2D, this.data);
    gl.bindVertexArray(this.orders[camera].rows);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.orders[camera].count);
  }
}
