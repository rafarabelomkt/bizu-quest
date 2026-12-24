// Recompensas em frase (sem porcentagem): mostram ganho real, nunca elogio vazio.
import { db } from './db';
import type { Hoje } from './engine';

export interface ResultadoRonda { qid: string; acertou: boolean; marca: string | null; tipo: string }

export async function frasesFimDeRonda(res: ResultadoRonda[], h: Hoje, seq: number): Promise<string[]> {
  const out: string[] = [];
  const acertos = res.filter((r) => r.acertou).length;

  // Questões que você já tinha errado antes e agora acertou
  let recuperadas = 0;
  for (const r of res) {
    if (!r.acertou) continue;
    const ant = await db.tentativas.where('qid').equals(r.qid).toArray();
    if (ant.length >= 2 && ant.slice(0, -1).some((t) => !t.acertou)) recuperadas++;
  }
  if (recuperadas === 1) out.push('Uma questão que você tinha errado antes, hoje acertou. Isso é aprendizado de verdade.');
  else if (recuperadas > 1) out.push(`${recuperadas} questões que você tinha errado antes, hoje acertou.`);

  if (res.some((r) => !r.acertou && r.marca === 'certeza'))
    out.push('Você achou uma ideia errada que estava escondida. Melhor descobrir hoje do que no dia da prova.');

  if (acertos === res.length && res.length >= 5) out.push(`${acertos} de ${acertos}. O app vai subir o nível com você.`);
  else if (!res.length) out.push('Você pediu para aprender do zero. As próximas missões já trazem o começo.');
  else if (acertos === 0) out.push('Missão dura. Elas voltam no momento certo, e da próxima vez você já conhece o caminho.');

  if (h.restante === 0 && h.feitas > 0) out.push('Meta de hoje batida. O que vier agora é lucro.');
  else if (h.restante > 0) {
    const rondas = Math.ceil(h.restante / 5);
    out.push(rondas === 1 ? 'Falta só mais 1 missão para a meta de hoje.' : `Faltam ${rondas} missões para a meta de hoje.`);
  }
  if (seq >= 3 && out.length < 3) out.push(`${seq} dias seguidos. O hábito está pegando.`);

  if (out.length === 0) out.push(pick(GENERICAS));
  return out.slice(0, 2);
}

const GENERICAS = [
  'Mais 5 no banco. Questão feita é questão que a prova não pega de surpresa.',
  'Cada missão dessas é um minuto que a concorrência passou rolando o feed.',
  'Constância ganha de intensidade. Você está fazendo a parte que importa.',
  'Essas questões voltam na hora certa para ficarem de vez.',
];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
