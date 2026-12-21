// Céu do dia: o Início ganha o céu de Palmas, inspirado no app Tempo.
// Clima pela Open-Meteo (grátis, sem cadastro e sem pedir a localização do aparelho).
// As nuvens são desenhadas por ruído (como fumaça), não são figurinhas.
export type Fase = 'amanhecer' | 'manha' | 'dia' | 'tarde' | 'por' | 'noite';
export type Tempo = 'limpo' | 'nuvens' | 'nublado' | 'neblina' | 'chuva' | 'tempestade';

const LAT = -10.18, LON = -48.33; // Palmas-TO
const K_CLIMA = 'bizu.clima';
const VALIDADE = 30 * 60 * 1000;

interface Clima { codigo: number; nascer: number; por: number; dia: string; em: number }

const minDoDia = (iso: string) => { const [h, m] = iso.slice(11, 16).split(':').map(Number); return h * 60 + m; };
const hojeStr = () => new Date().toLocaleDateString('sv-SE');

async function buscarClima(): Promise<Clima | null> {
  try {
    const c: Clima = JSON.parse(localStorage.getItem(K_CLIMA) || 'null');
    if (c && c.dia === hojeStr() && Date.now() - c.em < VALIDADE) return c;
  } catch { /* refaz */ }
  if (!navigator.onLine) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=weather_code&daily=sunrise,sunset&timezone=America%2FAraguaina&forecast_days=1`;
    const r = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    const c: Clima = { codigo: j.current.weather_code, nascer: minDoDia(j.daily.sunrise[0]), por: minDoDia(j.daily.sunset[0]), dia: hojeStr(), em: Date.now() };
    localStorage.setItem(K_CLIMA, JSON.stringify(c));
    return c;
  } catch { return null; }
}

/** Fase do céu pelo nascer e pôr do sol de verdade. */
export function faseDe(agora: number, nascer = 350, por = 1100): Fase {
  if (agora < nascer - 35 || agora > por + 45) return 'noite';
  if (agora < nascer + 45) return 'amanhecer';
  if (agora < 10 * 60) return 'manha';
  if (agora < por - 110) return 'dia';
  if (agora < por - 15) return 'tarde';
  return 'por';
}

export function tempoDe(codigo: number): Tempo {
  if (codigo >= 95) return 'tempestade';
  if ((codigo >= 51 && codigo <= 67) || (codigo >= 80 && codigo <= 86)) return 'chuva';
  if (codigo === 45 || codigo === 48) return 'neblina';
  if (codigo === 3) return 'nublado';
  if (codigo === 2) return 'nuvens';
  return 'limpo';
}

// ── Ruído suave que se repete na horizontal (para as nuvens passarem sem emenda) ──
function hash(x: number, y: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function ruido(x: number, y: number, P: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % P) + P) % P, x1 = (x0 + 1) % P;
  const a = hash(x0, yi, s), b = hash(x1, yi, s), c = hash(x0, yi + 1, s), d = hash(x1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, P: number, s: number, oit = 5, queda = .5) {
  let soma = 0, amp = .5, f = 1, total = 0;
  for (let o = 0; o < oit; o++) { soma += amp * ruido(x * f, y * f, P * f, s + o); total += amp; amp *= queda; f *= 2; }
  return soma / total;
}
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Rgb = [number, number, number];
interface Estilo { limiar: number; largura: number; alfa: number; luz: Rgb; sombra: Rgb; fiapos: boolean }

function estiloNuvem(fase: Fase, tempo: Tempo): Estilo | null {
  const luzFase: Record<Fase, [Rgb, Rgb]> = {
    amanhecer: [[255, 226, 214], [150, 140, 182]], manha: [[255, 255, 255], [178, 196, 222]], dia: [[255, 255, 255], [170, 188, 214]],
    tarde: [[255, 240, 222], [176, 172, 196]], por: [[255, 186, 160], [112, 86, 128]], noite: [[104, 112, 146], [34, 40, 66]],
  };
  let [luz, sombra] = luzFase[fase];
  if (tempo === 'chuva') { luz = fase === 'noite' ? [80, 88, 104] : [168, 176, 188]; sombra = fase === 'noite' ? [30, 34, 44] : [84, 92, 106]; }
  if (tempo === 'tempestade') { luz = fase === 'noite' ? [70, 76, 90] : [128, 136, 150]; sombra = fase === 'noite' ? [22, 26, 34] : [52, 58, 70]; }
  if (tempo === 'nublado' && fase !== 'noite') { luz = [236, 240, 245]; sombra = [140, 152, 168]; }
  switch (tempo) {
    case 'limpo': return { limiar: .56, largura: .22, alfa: fase === 'noite' ? .35 : .6, luz, sombra, fiapos: true };
    case 'nuvens': return { limiar: .52, largura: .2, alfa: .95, luz, sombra, fiapos: false };
    case 'nublado': return { limiar: .36, largura: .26, alfa: .97, luz, sombra, fiapos: false };
    case 'neblina': return { limiar: .3, largura: .45, alfa: .7, luz: [228, 232, 236], sombra: [176, 184, 194], fiapos: false };
    case 'chuva': return { limiar: .32, largura: .3, alfa: .97, luz, sombra, fiapos: false };
    case 'tempestade': return { limiar: .28, largura: .3, alfa: .98, luz, sombra, fiapos: false };
  }
}

/** Desenha a textura das nuvens: 2 períodos lado a lado, para deslizar sem emenda. */
function desenharNuvens(e: Estilo): HTMLCanvasElement {
  const W = 256, H = e.fiapos ? 220 : 300;
  const cv = document.createElement('canvas');
  cv.width = W * 2; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(W * 2, H);
  const s = Math.floor(Math.random() * 1000);
  const P = e.fiapos ? 2 : 3, cx = W / P;          // tamanho da célula em px
  const cy = e.fiapos ? 16 : cx * .8;               // fiapos: esticados na horizontal
  for (let y = 0; y < H; y++) {
    const queda = e.fiapos ? 1 - suave(.35, 1, y / H) : 1 - .35 * suave(.5, 1, y / H);
    for (let x = 0; x < W; x++) {
      const n = fbm(x / cx, y / cy, P, s, 5, e.fiapos ? .5 : .42);
      const n2 = fbm(x / cx, (y - 6) / cy, P, s, 5, e.fiapos ? .5 : .42);    // um pouco acima: luz vem de cima
      const d = suave(e.limiar, e.limiar + e.largura, n) * queda;
      if (d <= 0.002) continue;
      const luzF = Math.min(1, Math.max(0, .55 + (n2 - n) * 6 - d * .25));
      const r = e.sombra[0] + (e.luz[0] - e.sombra[0]) * luzF;
      const g = e.sombra[1] + (e.luz[1] - e.sombra[1]) * luzF;
      const b = e.sombra[2] + (e.luz[2] - e.sombra[2]) * luzF;
      const a = Math.round(255 * d * e.alfa);
      for (const ox of [0, W]) {
        const i = (y * W * 2 + x + ox) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

const acaso = (a: number, b: number) => a + Math.random() * (b - a);
function estrelas(n: number, cor: string, alt: number) {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) pts.push(`${Math.round(acaso(0, 460))}px ${Math.round(acaso(0, alt))}px 0 ${Math.random() < .12 ? .6 : 0}px ${cor}`);
  return pts.join(',');
}

/** Monta o céu. Devolve o elemento para colocar atrás do Início. */
export async function montarCeu(): Promise<HTMLElement> {
  const prm = new URLSearchParams(location.search);
  const clima = await buscarClima();
  const horaTeste = prm.get('hora');
  const d = new Date();
  const agora = horaTeste ? Number(horaTeste) * 60 : d.getHours() * 60 + d.getMinutes();
  const fase = (prm.get('ceu') as Fase) || faseDe(agora, clima?.nascer, clima?.por);
  const tempo = (prm.get('tempo') as Tempo) || (clima ? tempoDe(clima.codigo) : 'limpo');

  const el = document.createElement('div');
  el.className = 'ceu';
  el.dataset.fase = fase;
  el.dataset.tempo = tempo;
  const partes: string[] = ['<div class="tinta"></div>', '<div class="veu"></div>'];

  // Sem sol à vista: só o brilho e os raios entrando pela borda, como no Tempo.
  const luzSol: Partial<Record<Fase, string>> = { amanhecer: 'left:-2%;top:36%', manha: 'left:6%;top:-30px', dia: 'left:100%;top:-10px', tarde: 'left:102%;top:110px' };
  const abafado = tempo === 'nublado' || tempo === 'chuva' || tempo === 'tempestade' || tempo === 'neblina';
  if (fase === 'noite') {
    const nubl = tempo !== 'limpo' && tempo !== 'nuvens';
    partes.push(`<div class="estrelas" style="box-shadow:${estrelas(nubl ? 30 : 120, 'rgba(255,255,255,.7)', 700)}"></div>`);
    if (!nubl) partes.push(`<div class="estrelas2" style="box-shadow:${estrelas(30, '#fff', 600)}"></div>`);
  } else if (fase === 'por') {
    partes.push('<div class="brilho-por"></div>');
  } else if (luzSol[fase]) {
    partes.push(`<div class="luz ${abafado ? 'fraca' : ''}" style="${luzSol[fase]}"><div class="bloom"></div>${abafado ? '' : '<div class="raios"></div>'}</div>`);
  }
  partes.push('<div class="nuvens"></div>');
  if (tempo === 'neblina') partes.push('<div class="nevoa" style="top:30%"></div><div class="nevoa" style="top:62%;animation-delay:-12s"></div>');
  if (tempo === 'chuva' || tempo === 'tempestade') {
    const n = tempo === 'tempestade' ? 110 : 80;
    for (let i = 0; i < n; i++) partes.push(`<div class="gota" style="left:${acaso(-5, 120).toFixed(1)}%;height:${acaso(14, 34).toFixed(0)}px;animation-duration:${acaso(.5, .8).toFixed(2)}s;animation-delay:-${acaso(0, 1).toFixed(2)}s;opacity:${acaso(.25, .7).toFixed(2)}"></div>`);
  }
  if (tempo === 'tempestade') partes.push('<div class="raio"></div>');
  el.innerHTML = partes.join('');

  const est = estiloNuvem(fase, tempo);
  if (est) {
    const cv = desenharNuvens(est);
    cv.className = est.fiapos ? 'fiapos' : '';
    el.querySelector('.nuvens')!.append(cv);
  }
  return el;
}
