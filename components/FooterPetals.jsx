"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { CALM, footerWind } from "./footerWind";

/*
  Footer çiçeği: yapraklar polenleri taşıyan rüzgarla (footerWind) kıpırdar (WebGL).
  - Fotoğraf, footer görseliyle aynı kadrajda (object-cover, 50% 40%) bir WebGL canvas'ına çizilir.
  - Sadece çiçek bölgeleri (renkten çıkarılan yumuşak maske: turuncu/sarı, doygun) rüzgarla akan
    gürültüyle birkaç piksel kaydırılır; arka plan ve sap sabit kalır.
  - Yapraklar sürekli hafif rüzgarla kıpırdar; ilk gelişteki hızlı rüzgar kartı soldan sağa GUST_TRAVEL
    sürede geçer (önce sol, sonra sağ yapraklar).
  - Canvas ilk kare çizilene kadar görünmez (altında aynı fotoğraf durur); WebGL yoksa statik fotoğraf kalır.
  - Sadece footer ekrandayken çizer (gsap.ticker).
*/

const FOCUS_X = 0.5; // footer görselinin object-position'ı (object-[50%_40%])
const FOCUS_Y = 0.4;
const MAX_DPR = 2;

// Kıpırdama (CSS px): sürekli hafif rüzgarda ve ilk gelişteki fazla rüzgarın her birimi için
const FLUTTER_CALM = 6;
const FLUTTER_GUST = 2.4;
const BEND = 2.2; // ilk gelişteki hızlı rüzgarda çiçek bölgeleri rüzgar yönüne (sağa) bu kadar itilir (rüzgar birimi başına)
const NOISE_SCALE = 0.012; // gürültü ölçeği (1/px): ~80px'lik yaprak boyu dalgalar
const FLOW = 0.6; // gürültünün sağa akış hızı (gürültü birimi / sn, rüzgar gücüyle çarpılır)
const GUST_TRAVEL = 0.9; // rüzgar değişiminin kartın solundan sağına ulaşma süresi (sn)

// Maske: çiçek tonu (derece) ve doygunluk eşikleri (yumuşak geçişli); bulanıklık maske genişliğinin oranı
const HUE_FLOWER = 44;
const HUE_BACKGROUND = 56;
const SATURATION_MIN = 0.35;
const SATURATION_FULL = 0.55;
const MASK_DOWNSCALE = 6;
const MASK_BLUR = 0.015;

const VERTEX = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform vec2 u_size;
uniform float u_phase;
uniform float u_windLeft;
uniform float u_windRight;
uniform float u_noiseScale;
uniform float u_flutterCalm;
uniform float u_flutterGust;
uniform float u_bend;
varying vec2 v_uv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  float mask = texture2D(u_mask, v_uv).r;
  if (mask < 0.004) {
    gl_FragColor = texture2D(u_image, v_uv);
    return;
  }
  float wind = mix(u_windLeft, u_windRight, v_uv.x);
  float gust = max(wind - 1.0, 0.0);
  vec2 q = v_uv * u_size * u_noiseScale - vec2(u_phase, 0.0);
  vec2 sway = vec2(noise(q), noise(q + vec2(5.2, 1.3))) - 0.5;
  vec2 flutter = vec2(noise(q * 2.7 + 3.1), noise(q * 2.7 + vec2(8.3, 2.8))) - 0.5;
  vec2 offset = (sway * 2.0 + flutter * (0.5 + gust * 0.8)) * (u_flutterCalm + u_flutterGust * gust);
  offset.x += u_bend * gust;
  gl_FragColor = texture2D(u_image, v_uv - offset * mask / u_size);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

// Renk → çiçek maskesi değeri (0–1): turuncu/sarı ve doygun bölgeler 1, zeytin yeşili arka plan 0
function flowerScore(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (!max || !delta) return 0;
  let hue;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  if (hue > 300) hue = 0; // kırmızıya dönen tonlar çiçek sayılır
  const saturation = delta / max;
  const hueFactor = Math.min(1, Math.max(0, (HUE_BACKGROUND - hue) / (HUE_BACKGROUND - HUE_FLOWER)));
  const satFactor = Math.min(1, Math.max(0, (saturation - SATURATION_MIN) / (SATURATION_FULL - SATURATION_MIN)));
  return hueFactor * satFactor;
}

// Ayrılabilir kutu bulanıklığı (yerinde, 3 geçiş ≈ gauss): maske kenarları yumuşar, kaydırma yırtılmaz
function blur(values, width, height, radius) {
  const temp = new Float32Array(values.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const xx = x + k;
          if (xx >= 0 && xx < width) {
            sum += values[y * width + xx];
            count++;
          }
        }
        temp[y * width + x] = sum / count;
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const yy = y + k;
          if (yy >= 0 && yy < height) {
            sum += temp[yy * width + x];
            count++;
          }
        }
        values[y * width + x] = sum / count;
      }
    }
  }
}

export default function FooterPetals() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const card = canvas.parentElement;
    const image = card.querySelector("img");
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl || !image) return undefined; // WebGL yoksa statik fotoğraf kalır

    const program = gl.createProgram();
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return undefined;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
    gl.useProgram(program);

    // Tam ekran üçgen çifti
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name) => gl.getUniformLocation(program, name);
    const u = {
      size: uniform("u_size"),
      phase: uniform("u_phase"),
      windLeft: uniform("u_windLeft"),
      windRight: uniform("u_windRight"),
    };
    gl.uniform1i(uniform("u_image"), 0);
    gl.uniform1i(uniform("u_mask"), 1);
    gl.uniform1f(uniform("u_noiseScale"), NOISE_SCALE);
    gl.uniform1f(uniform("u_flutterCalm"), FLUTTER_CALM);
    gl.uniform1f(uniform("u_flutterGust"), FLUTTER_GUST);
    gl.uniform1f(uniform("u_bend"), BEND);

    const createTexture = (unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };
    const imageTexture = createTexture(0);
    const maskTexture = createTexture(1);

    let width = 0;
    let height = 0;
    let ready = false; // dokular yüklendi
    let shown = false;
    let running = false;
    let phase = 0;
    let time = 0;
    let disposed = false;

    // Rüzgar geçmişi: sağ kenar, sol kenarın GUST_TRAVEL önceki rüzgarını alır (halka tampon, bellek ayırma yok)
    const HISTORY = 256;
    const historyTime = new Float32Array(HISTORY);
    const historyWind = new Float32Array(HISTORY).fill(CALM);
    let historyIndex = 0;
    const windAgo = (seconds) => {
      const target = time - seconds;
      for (let n = 1; n < HISTORY; n++) {
        const i = (historyIndex - n + HISTORY) % HISTORY;
        if (historyTime[i] <= target) return historyWind[i];
      }
      return CALM;
    };

    // Dokular: fotoğraf, ekrandaki kadrajla ve çözünürlükte (tarayıcının yüksek kaliteli küçültmesiyle) hazırlanır
    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height || !image.naturalWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      gl.viewport(0, 0, pixelWidth, pixelHeight);

      // object-cover kadrajı
      const scale = Math.max(pixelWidth / image.naturalWidth, pixelHeight / image.naturalHeight);
      const sourceWidth = pixelWidth / scale;
      const sourceHeight = pixelHeight / scale;
      const sourceX = (image.naturalWidth - sourceWidth) * FOCUS_X;
      const sourceY = (image.naturalHeight - sourceHeight) * FOCUS_Y;

      const frame = document.createElement("canvas");
      frame.width = pixelWidth;
      frame.height = pixelHeight;
      const frameContext = frame.getContext("2d");
      frameContext.imageSmoothingQuality = "high";
      frameContext.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, pixelWidth, pixelHeight);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);

      // Maske: küçük çözünürlükte renkten çıkarılır, bulanıklaştırılır
      const maskWidth = Math.max(32, Math.round(pixelWidth / MASK_DOWNSCALE));
      const maskHeight = Math.max(16, Math.round(pixelHeight / MASK_DOWNSCALE));
      const small = document.createElement("canvas");
      small.width = maskWidth;
      small.height = maskHeight;
      const smallContext = small.getContext("2d", { willReadFrequently: true });
      smallContext.drawImage(frame, 0, 0, maskWidth, maskHeight);
      const pixels = smallContext.getImageData(0, 0, maskWidth, maskHeight).data;
      const values = new Float32Array(maskWidth * maskHeight);
      for (let i = 0; i < values.length; i++) {
        values[i] = flowerScore(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
      }
      blur(values, maskWidth, maskHeight, Math.max(1, Math.round(maskWidth * MASK_BLUR)));
      const bytes = new Uint8Array(values.length);
      for (let i = 0; i < values.length; i++) bytes[i] = Math.round(values[i] * 255);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, maskWidth, maskHeight, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);

      gl.uniform2f(u.size, width, height);
      ready = true;
    };

    const draw = () => {
      gl.uniform1f(u.phase, phase);
      gl.uniform1f(u.windLeft, footerWind.strength);
      gl.uniform1f(u.windRight, windAgo(GUST_TRAVEL));
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!shown) {
        shown = true;
        gsap.set(canvas, { opacity: 1 });
      }
    };

    const tick = (_time, deltaMs) => {
      if (!ready) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      time += dt;
      phase += FLOW * footerWind.strength * dt;
      historyTime[historyIndex] = time;
      historyWind[historyIndex] = footerWind.strength;
      historyIndex = (historyIndex + 1) % HISTORY;
      draw();
    };

    const start = () => {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
    };

    // Kurulum footer'a yaklaşınca: fotoğraf çözülünce dokular hazırlanır
    let setupStarted = false;
    const setup = () => {
      if (setupStarted) return;
      setupStarted = true;
      const loaded = image.complete && image.naturalWidth ? Promise.resolve() : image.decode();
      loaded.then(() => !disposed && build()).catch(() => {});
    };

    // Boyut değişince dokular yeniden hazırlanır (sürükleyerek boyutlandırmada bir kez, sonunda)
    let rebuildCall = null;
    const resizeObserver = new ResizeObserver(() => {
      if (!ready) return;
      rebuildCall?.kill();
      rebuildCall = gsap.delayedCall(0.15, () => {
        build();
        if (ready) draw();
      });
    });
    resizeObserver.observe(canvas);

    // WebGL bağlamı kaybolursa statik fotoğrafa dönülür
    const onContextLost = (event) => {
      event.preventDefault();
      stop();
      ready = false;
      gsap.set(canvas, { opacity: 0 });
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    // Yalnızca kart ekrandayken döner. Footer sayfalar arası geçişte kalıcı olduğu için konumu önceden
    // hesaplanan ScrollTrigger yerine IntersectionObserver: her sayfada kartın güncel konumuna bakar.
    const visibility = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) {
        setup();
        start();
      } else {
        stop();
      }
    });
    visibility.observe(card);

    return () => {
      disposed = true;
      stop();
      visibility.disconnect();
      resizeObserver.disconnect();
      rebuildCall?.kill();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gsap.set(canvas, { clearProps: "opacity" });
      gl.deleteTexture(imageTexture);
      gl.deleteTexture(maskTexture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="footer__petals pointer-events-none absolute inset-0 size-full opacity-0"
    />
  );
}
