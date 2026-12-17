// 16 tırtıllı yıldız (iç oran 0.87), 188.31 çap
export const STAR_SIZE = 188.31;
export const STAR_CENTER = STAR_SIZE / 2;
export const STAR_PATH =
  "M86.16 6.91Q94.16 0 102.15 6.91Q110.14 13.81 120.16 10.49Q130.19 7.17 134.93 16.61Q139.66 26.05 150.2 26.81Q160.73 27.58 161.5 38.11Q162.26 48.65 171.7 53.38Q181.14 58.12 177.82 68.15Q174.5 78.17 181.4 86.16Q188.31 94.16 181.4 102.15Q174.5 110.14 177.82 120.16Q181.14 130.19 171.7 134.93Q162.26 139.66 161.5 150.2Q160.73 160.73 150.2 161.5Q139.66 162.26 134.93 171.7Q130.19 181.14 120.16 177.82Q110.14 174.5 102.15 181.4Q94.16 188.31 86.16 181.4Q78.17 174.5 68.15 177.82Q58.12 181.14 53.38 171.7Q48.65 162.26 38.11 161.5Q27.58 160.73 26.81 150.2Q26.05 139.66 16.61 134.93Q7.17 130.19 10.49 120.16Q13.81 110.14 6.91 102.15Q0 94.16 6.91 86.16Q13.81 78.17 10.49 68.15Q7.17 58.12 16.61 53.38Q26.05 48.65 26.81 38.11Q27.58 27.58 38.11 26.81Q48.65 26.05 53.38 16.61Q58.12 7.17 68.15 10.49Q78.17 13.81 86.16 6.91Z";

/*
  Giriş için daireden yıldıza geçiş.
  Yıldızın tüm uç noktaları aynı dairenin üzerinde; tırtıkları kontrol noktaları oluşturur.
  Dairesel hali: kontrol noktaları da daireye çekilir (her eğri bir yay olur). Geçişte sadece
  kontrol noktaları daireden tırtık konumuna kayar.
*/
const STAR_NUMBERS = STAR_PATH.match(/-?\d+(\.\d+)?/g).map(Number);
const radiusOf = (x, y) => Math.hypot(x - STAR_CENTER, y - STAR_CENTER);

// Uç noktalar: M ve her Q'nun son çifti; kontrol noktaları: her Q'nun ilk çifti
const isControl = (pairIndex) => pairIndex % 2 === 1;
const PAIR_COUNT = STAR_NUMBERS.length / 2;
const SEGMENT_COUNT = (PAIR_COUNT - 1) / 2;

let endpointRadiusSum = 0;
for (let p = 0; p < PAIR_COUNT; p += 2) endpointRadiusSum += radiusOf(STAR_NUMBERS[p * 2], STAR_NUMBERS[p * 2 + 1]);
export const STAR_CIRCLE_RADIUS = endpointRadiusSum / (SEGMENT_COUNT + 1);

// Dairesel yay için kontrol noktası yarıçapı (ikinci dereceden eğriyle daire)
const CIRCLE_CONTROL_RADIUS = STAR_CIRCLE_RADIUS / Math.cos(Math.PI / SEGMENT_COUNT);

const CIRCLE_NUMBERS = STAR_NUMBERS.map((value, index) => {
  const pair = Math.floor(index / 2);
  const x = STAR_NUMBERS[pair * 2];
  const y = STAR_NUMBERS[pair * 2 + 1];
  const angle = Math.atan2(y - STAR_CENTER, x - STAR_CENTER);
  const radius = isControl(pair) ? CIRCLE_CONTROL_RADIUS : STAR_CIRCLE_RADIUS;
  return index % 2 === 0 ? STAR_CENTER + radius * Math.cos(angle) : STAR_CENTER + radius * Math.sin(angle);
});

// progress 0: daire, 1: yıldız
export function starMorphPath(progress) {
  let d = "";
  for (let pair = 0; pair < PAIR_COUNT; pair++) {
    const x = CIRCLE_NUMBERS[pair * 2] + (STAR_NUMBERS[pair * 2] - CIRCLE_NUMBERS[pair * 2]) * progress;
    const y = CIRCLE_NUMBERS[pair * 2 + 1] + (STAR_NUMBERS[pair * 2 + 1] - CIRCLE_NUMBERS[pair * 2 + 1]) * progress;
    d += `${pair === 0 ? "M" : isControl(pair) ? "Q" : " "}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d + "Z";
}

export const STAR_CIRCLE_PATH = starMorphPath(0);
