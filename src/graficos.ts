// Gráficos em SVG/HTML puro (rosca, colunas por dia, linha, barras simples e minilinha).
export const COR = { certa: '#22b864', errada: '#f5a524', chute: '#c7c7d1' };

export interface Fatia { rotulo: string; v: number; cor: string }

export function rosca(el: HTMLElement, partes: Fatia[], centro: string, sub: string) {
  const tot = partes.reduce((a, p) => a + p.v, 0);
  const R = 54, C = 2 * Math.PI * R;
  let off = 0;
  let s = `<svg width="132" height="132" viewBox="0 0 132 132" style="transform:rotate(-90deg)"><circle cx="66" cy="66" r="${R}" fill="none" stroke="#f0f0f5" stroke-width="16"/>`;
  if (tot > 0) for (const p of partes) {
    if (!p.v) continue;
    const len = (C * p.v) / tot;
    s += `<circle class="arco" cx="66" cy="66" r="${R}" fill="none" stroke="${p.cor}" stroke-width="16" stroke-dasharray="0 ${C}" data-d="${Math.max(0, len - 3)} ${C}" stroke-dashoffset="${-off}" stroke-linecap="round"/>`;
    off += len;
  }
  s += `</svg><div class="rosca-centro"><div><b>${centro}</b><span>${sub}</span></div></div>`;
  el.innerHTML = s;
  requestAnimationFrame(() => setTimeout(() => el.querySelectorAll<SVGCircleElement>('.arco').forEach((a, i) => {
    a.style.transition = `stroke-dasharray 1s cubic-bezier(.2,.8,.2,1) ${i * 0.12}s`;
    a.setAttribute('stroke-dasharray', a.dataset.d!);
  }), 60));
}

export function legenda(el: HTMLElement, partes: Fatia[]) {
  el.innerHTML = partes.map((p) => `<div class="leg-i"><i style="background:${p.cor}"></i><div><span>${p.rotulo}</span><b>${p.v}</b></div></div>`).join('');
}

export interface DiaCol { rotulo: string; data: string; letra: string; total: number; certas: number; meta: number }

/** Uma barra por dia. Laranja = bateu a meta do dia; cinza = abaixo. Tocar mostra o detalhe. */
export function colunas(el: HTMLElement, info: HTMLElement, dias: DiaCol[], metaLinha: number) {
  const H = 128;
  const max = Math.max(metaLinha * 1.15, ...dias.map((d) => d.total), 10);
  const dica = '<b>Cada barra é um dia.</b><br>Laranja: bateu a meta. Cinza: ficou abaixo. Toque numa barra.';
  info.innerHTML = dica;
  const yMeta = H - (H * metaLinha) / max;
  let s = `<div class="col-meta" style="top:${yMeta}px"></div><div class="col-meta-t" style="top:${yMeta - 16}px">meta ${metaLinha}</div><div class="col-barras" style="height:${H}px">`;
  dias.forEach((d, i) => {
    const h = Math.max(4, (H * d.total) / max);
    const bateu = d.total > 0 && d.total >= d.meta;
    const fundo = d.total ? (bateu ? 'linear-gradient(180deg,#FF8A50,#FF5A1F)' : '#d1d1d6') : '#ececf0';
    s += `<div class="colb" data-i="${i}"><div class="cb" style="height:${h}px;background:${fundo};transition-delay:${i * 0.03}s"></div></div>`;
  });
  s += `</div><div class="col-letras" style="top:${H + 8}px">${dias.map((d) => `<span>${d.letra}</span>`).join('')}</div>`;
  el.innerHTML = s;
  setTimeout(() => el.querySelectorAll<HTMLElement>('.cb').forEach((b) => (b.style.transform = 'scaleY(1)')), 50);
  el.querySelectorAll<HTMLElement>('.colb').forEach((c) => (c.onclick = () => {
    el.querySelectorAll<HTMLElement>('.cb').forEach((x) => (x.style.opacity = '.35'));
    (c.firstElementChild as HTMLElement).style.opacity = '1';
    const d = dias[Number(c.dataset.i)];
    info.innerHTML = d.total
      ? `<b>${d.rotulo}, ${d.data}: ${d.total} ${d.total === 1 ? 'questão' : 'questões'}</b><br>${d.certas} certas, ${d.total - d.certas} erradas. ${d.total >= d.meta ? 'Bateu a meta.' : `Faltaram ${d.meta - d.total} para a meta.`}`
      : `<b>${d.rotulo}, ${d.data}</b><br>Sem estudo nesse dia.`;
  }));
}

/** Linha "de cada 10, quantas acerta" por semana. */
export function linha(el: HTMLElement, vals: number[], rotulos: string[], cor: string) {
  const W = 300, H = 130;
  const px = (i: number) => 12 + (i * (W - 24)) / Math.max(1, vals.length - 1);
  const py = (v: number) => H - 10 - (v / 10) * (H - 24);
  const pts = vals.map((v, i) => `${px(i)},${py(v)}`).join(' ');
  const id = 'lg' + Math.random().toString(36).slice(2, 7);
  let s = `<svg viewBox="0 0 ${W} ${H + 20}" width="100%" style="overflow:visible"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".28"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs>`;
  for (const v of [0, 5, 10]) s += `<line x1="0" x2="${W}" y1="${py(v)}" y2="${py(v)}" stroke="#eeeef3"/><text x="${W}" y="${py(v) - 4}" text-anchor="end" font-size="10" fill="#a0a0aa">${v}</text>`;
  s += `<polygon points="${px(0)},${py(0)} ${pts} ${px(vals.length - 1)},${py(0)}" fill="url(#${id})"/><polyline class="ln" points="${pts}" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
  vals.forEach((v, i) => {
    const ult = i === vals.length - 1;
    s += `<circle cx="${px(i)}" cy="${py(v)}" r="${ult ? 6 : 3.5}" fill="${ult ? cor : '#fff'}" stroke="${cor}" stroke-width="2.5"/>`;
    if (ult) s += `<text x="${px(i)}" y="${py(v) - 12}" text-anchor="end" font-size="13" font-weight="700" fill="#111">${v} de 10</text>`;
  });
  rotulos.forEach((r, i) => (s += `<text x="${px(i)}" y="${H + 14}" text-anchor="middle" font-size="10" fill="#a0a0aa">${r}</text>`));
  el.innerHTML = s + '</svg>';
  setTimeout(() => {
    const l = el.querySelector<SVGPolylineElement>('.ln');
    if (l) { l.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.3,.8,.3,1)'; l.style.strokeDashoffset = '0'; }
  }, 80);
}

/** Minilinha branca do cartão "Se a prova fosse hoje". A bolinha fica dentro do quadro. */
export function minilinha(vals: number[]): string {
  if (vals.length < 2) return '';
  const W = 110, H = 50, min = Math.min(...vals), max = Math.max(...vals), amp = max - min || 1;
  const px = (i: number) => 4 + (i * (W - 10)) / (vals.length - 1);
  const py = (v: number) => H - 8 - ((v - min) / amp) * (H - 18);
  const pts = vals.map((v, i) => `${px(i)},${py(v)}`).join(' ');
  const u = vals.length - 1;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible;flex:none"><polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${px(u)}" cy="${py(vals[u])}" r="4" fill="#fff"/></svg>`;
}
