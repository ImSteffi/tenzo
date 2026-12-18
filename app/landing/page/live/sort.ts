// Puts the splats that can be seen in order, the farthest first, beside the drawing (draw.ts) so that never waits for it. They are ordered by
// how far away they are, not how deep into the picture, so looking round does not change their order.
export type Look = { eye: number[]; right: number[]; up: number[]; back: number[]; x: number; y: number };

let places = new Float32Array(0), keys = new Uint16Array(0), seen = new Uint32Array(0);
const starts = new Uint32Array(65536);

function sort({ eye, right, up, back, x, y }: Look, out: Uint32Array) {
  const [ex, ey, ez] = eye, [rx, ry, rz] = right, [ux, uy, uz] = up, [bx, by, bz] = back;
  let n = 0;
  starts.fill(0);
  for (let i = 0, j = 0; j < places.length; i++, j += 3) {
    const a = places[j] - ex, b = places[j + 1] - ey, c = places[j + 2] - ez;
    const deep = -(a * bx + b * by + c * bz);
    if (deep < 0.1 || Math.abs(a * rx + b * ry + c * rz) > deep * x + 0.15 || Math.abs(a * ux + b * uy + c * uz) > deep * y + 0.15) continue;
    // 2.5 mm apart up to 40 m: twice as fine as needed, and the same in every view
    const key = Math.max(0, 65535 - ((Math.sqrt(a * a + b * b + c * c) * 1638) | 0));
    keys[n] = key;
    seen[n++] = i;
    starts[key]++;
  }
  for (let k = 0, sum = 0; k < 65536; k++) { const here = starts[k]; starts[k] = sum; sum += here; }
  for (let i = 0; i < n; i++) out[starts[keys[i]]++] = seen[i];
  return n;
}

let port: MessagePort;
addEventListener("message", (e: MessageEvent<{ port: MessagePort }>) => {
  port = e.data.port;
  port.onmessage = ({ data }: MessageEvent<{ places?: Float32Array<ArrayBuffer>; look?: Look; camera?: number; out?: Uint32Array<ArrayBuffer> }>) => {
    if (data.places) {
      places = data.places;
      keys = new Uint16Array(places.length / 3);
      seen = new Uint32Array(places.length / 3);
    }
    if (data.look && data.out) {
      const from = performance.now(), count = sort(data.look, data.out);
      port.postMessage({ out: data.out, camera: data.camera, count, took: performance.now() - from }, [data.out.buffer]);
    }
  };
});
