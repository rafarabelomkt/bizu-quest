// Cálculo mental: volta aos poucos (reaprender é mais rápido que aprender — Ebbinghaus).
export interface Conta { tipo: string; pergunta: string; resposta: number; dica: string }

const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function multiplicacao(nivel: number): Conta {
  const a = nivel < 2 ? r(12, 49) : r(23, 98), b = r(3, 9);
  const dez = Math.floor(a / 10) * 10, un = a % 10;
  return { tipo: 'multiplicação', pergunta: `${a} × ${b}`, resposta: a * b,
    dica: `Quebre o ${a}: ${dez} × ${b} = ${dez * b}, ${un} × ${b} = ${un * b}. Some: ${dez * b} + ${un * b} = ${a * b}.` };
}
function porcentagem(nivel: number): Conta {
  const p = pick(nivel < 2 ? [10, 20, 25, 50, 5] : [15, 30, 35, 12, 45, 5, 75]);
  const base = pick([40, 60, 80, 120, 160, 200, 240, 300, 360, 420, 480, 640, 800]);
  const res = (p * base) / 100;
  if (!Number.isInteger(res)) return porcentagem(nivel);
  const dez = base / 10;
  let dica = `10% de ${base} = ${dez}.`;
  if (p === 5) dica += ` 5% é a metade: ${res}.`;
  else if (p === 15) dica += ` 15% = 10% + 5% = ${dez} + ${dez / 2} = ${res}.`;
  else if (p === 25) dica += ` Ou: 25% é um quarto de ${base} = ${res}.`;
  else if (p === 50) dica = `50% é a metade de ${base} = ${res}.`;
  else if (p === 75) dica = `75% = três quartos: ${base} ÷ 4 = ${base / 4}, × 3 = ${res}.`;
  else if (p === 12) dica += ` 12% = 10% + 2% = ${dez} + ${(2 * base) / 100} = ${res}.`;
  else if (p === 45) dica += ` 45% = 50% − 5% = ${base / 2} − ${base / 20} = ${res}.`;
  else if (p === 35) dica += ` 35% = 3 × 10% + 5% = ${3 * dez} + ${dez / 2} = ${res}.`;
  else dica += ` ${p}% = ${p / 10} × ${dez} = ${res}.`;
  return { tipo: 'porcentagem', pergunta: `${p}% de ${base}`, resposta: res, dica };
}
function regraDeTres(): Conta {
  const k = r(2, 6), a = r(2, 5), b = a * k, c = pick([3, 4, 6, 7, 8, 9].filter((x) => x !== a));
  const item = pick([['viaturas', 'litros'], ['agentes', 'horas'], ['páginas', 'minutos'], ['entregas', 'km']]);
  return { tipo: 'regra de três', pergunta: `${a} ${item[0]} → ${b} ${item[1]}. ${c} ${item[0]} → ?`, resposta: c * k,
    dica: `Cada 1 vale ${b} ÷ ${a} = ${k}. Então ${c} × ${k} = ${c * k}.` };
}
function subtracao(): Conta {
  const a = r(120, 990), b = r(37, a - 20);
  const arred = Math.ceil(b / 10) * 10;
  return { tipo: 'subtração', pergunta: `${a} − ${b}`, resposta: a - b,
    dica: `Arredonde: ${a} − ${arred} = ${a - arred}, depois devolva ${arred - b}: ${a - b}.` };
}
function divisao(): Conta {
  const b = r(3, 9), q = r(12, 48), a = b * q;
  return { tipo: 'divisão', pergunta: `${a} ÷ ${b}`, resposta: q,
    dica: `Quantas vezes o ${b} cabe? ${b} × ${Math.floor(q / 10) * 10} = ${b * Math.floor(q / 10) * 10}, sobra ${a - b * Math.floor(q / 10) * 10}, que é ${b} × ${q % 10}. Total ${q}.` };
}

export function gerarContas(nivel = 1): Conta[] {
  const geradores = [() => multiplicacao(nivel), () => porcentagem(nivel), regraDeTres, subtracao, divisao];
  const usados = new Set<number>();
  const out: Conta[] = [];
  while (out.length < 3) {
    const i = Math.floor(Math.random() * geradores.length);
    if (usados.has(i)) continue;
    usados.add(i);
    out.push(geradores[i]());
  }
  return out;
}
