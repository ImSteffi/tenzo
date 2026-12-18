// Cuts the generated logos (data/logo-NN.webp) into the mark and the word, on a clear background, for the logo picker
// under the pill at the foot of /landing/page. Run: node concepts/clay-logo/cut-for-landing.cjs
// The background is the colour of the picture's edge; what is near it becomes clear. Mark and word are told apart by the
// widest empty gap between them (side by side: a column; stacked: a row).
const sharp = require("../../node_modules/sharp");
const fs = require("fs");
const path = require("path");

const src = path.join(__dirname, "data");
const out = path.join(__dirname, "../../public/landing/logos");
// layout of each logo: word, symbol, beside (mark left of the word), stacked (mark over the word). 25-28 are hidden.
const kinds = {
  11: "word", 12: "beside", 13: "stacked", 14: "symbol", 15: "beside", 16: "beside", 17: "word", 18: "beside", 19: "word",
  20: "stacked", 21: "word", 22: "beside", 23: "word", 24: "word", 29: "beside", 30: "beside", 31: "beside", 32: "stacked",
  33: "word", 34: "beside", 35: "stacked", 36: "symbol", 37: "beside", 38: "stacked", 39: "word", 40: "symbol",
  41: "beside", 42: "beside", 43: "beside", 44: "stacked", 45: "symbol", 46: "word",
};

/** Bounding box of alpha > 110 within [x0, x1) × [y0, y1). */
function box(a, w, x0, y0, x1, y1) {
  let l = x1, r = x0, t = y1, b = y0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (a[y * w + x] > 110) {
    if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
  }
  return r < l ? null : { left: l, top: t, width: r - l + 1, height: b - t + 1 };
}

/** Where mark and word part: the emptiest line (column side by side, row stacked) in the stretch where the mark should
 *  end. The mark is about as wide as it is tall, so side by side it ends near one height from the left; stacked, the
 *  break is in the middle part. (The widest empty run is not used: gaps between letters can be wider.) */
function gap(a, w, bx, across) {
  const [from, to] = across ? [Math.round(bx.height * 0.55), Math.round(bx.height * 1.5)] : [Math.round(bx.height * 0.4), Math.round(bx.height * 0.85)];
  let best = from, least = Infinity;
  for (let i = from; i < Math.min(to, across ? bx.width : bx.height); i++) {
    let c = 0;
    const m = across ? bx.height : bx.width;
    for (let j = 0; j < m; j++) {
      const x = across ? bx.left + i : bx.left + j, y = across ? bx.top + j : bx.top + i;
      c += a[y * w + x];
    }
    if (c < least) { least = c; best = i; }
  }
  return best;
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const list = { marks: [], words: [] };
  for (const [n, kind] of Object.entries(kinds)) {
    const { data, info } = await sharp(path.join(src, `logo-${n}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info;
    // the edge colour: the median of the outermost pixels
    const edge = [];
    for (let x = 0; x < w; x += 4) edge.push(x, x + (h - 1) * w);
    for (let y = 0; y < h; y += 4) edge.push(y * w, y * w + w - 1);
    const med = [0, 1, 2].map(k => { const v = edge.map(p => data[p * 3 + k]).sort((p, q) => p - q); return v[v.length >> 1]; });
    const rgba = Buffer.alloc(w * h * 4), a = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const d = Math.hypot(data[p * 3] - med[0], data[p * 3 + 1] - med[1], data[p * 3 + 2] - med[2]);
      const al = Math.max(0, Math.min(1, (d - 45) / 55));
      a[p] = Math.round(al * 255);
      rgba[p * 4] = data[p * 3]; rgba[p * 4 + 1] = data[p * 3 + 1]; rgba[p * 4 + 2] = data[p * 3 + 2]; rgba[p * 4 + 3] = a[p];
    }
    const all = box(a, w, 0, 0, w, h);
    if (!all) { console.log(n, "nothing found"); continue; }
    const parts = {};
    if (kind === "word") parts.word = all;
    else if (kind === "symbol") parts.mark = all;
    else {
      const across = kind === "beside", at = gap(a, w, all, across);
      const first = across ? box(a, w, all.left, all.top, all.left + at, all.top + all.height) : box(a, w, all.left, all.top, all.left + all.width, all.top + at);
      const second = across ? box(a, w, all.left + at, all.top, all.left + all.width, all.top + all.height) : box(a, w, all.left, all.top + at, all.left + all.width, all.top + all.height);
      parts.mark = first; parts.word = second;
    }
    for (const [part, bx] of Object.entries(parts)) {
      if (!bx) continue;
      if (bx.height < 8 || bx.width < 8) { console.log(n, part, "too small", JSON.stringify(bx)); continue; }
      const pad = 4, ext = { left: Math.max(0, bx.left - pad), top: Math.max(0, bx.top - pad) };
      ext.width = Math.min(w - ext.left, bx.width + 2 * pad); ext.height = Math.min(h - ext.top, bx.height + 2 * pad);
      const file = `${part}-${n}.webp`;
      await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).extract(ext).resize({ height: 240, withoutEnlargement: true })
        .webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(out, file));
      list[part === "mark" ? "marks" : "words"].push({ id: Number(n), src: `/landing/logos/${file}`, ratio: +(ext.width / ext.height).toFixed(3) });
    }
    console.log(n, kind, Object.entries(parts).map(([k, b]) => `${k} ${b?.width}x${b?.height}`).join(", "));
  }
  fs.writeFileSync(path.join(out, "logos.json"), JSON.stringify(list));
  console.log("marks", list.marks.length, "words", list.words.length);
})();
