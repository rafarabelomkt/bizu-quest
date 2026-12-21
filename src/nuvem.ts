// Backup automático: guarda o progresso num gist SECRETO do GitHub da própria pessoa.
// A chave fica só neste aparelho (localStorage), fora do backup, com permissão apenas de "gist".
import { db, exportar, importar, emTeste } from './db';

const API = 'https://api.github.com';
const DESCRICAO = 'Bizu Quest · backup automático (não apagar)';
const K_TOKEN = 'bizu.nuvem.token';
const K_GIST = 'bizu.nuvem.gist';
const K_FOTOS = 'bizu.nuvem.fotos';
const K_ULTIMO = 'bizu.nuvem.ultimo';
const INTERVALO = 3 * 60 * 1000; // no máximo um envio a cada 3 minutos

export const nuvemLigada = () => !!localStorage.getItem(K_TOKEN);
export const ultimoBackupNuvem = () => localStorage.getItem(K_ULTIMO);

async function gh(caminho: string, init: RequestInit = {}) {
  const r = await fetch(API + caminho, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${localStorage.getItem(K_TOKEN)}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (r.status === 401) throw new Error('A chave do GitHub não vale mais. Ligue o backup de novo em Ajustes.');
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status}.`);
  return r.status === 204 ? null : r.json();
}

interface ArquivoGist { filename: string; truncated?: boolean; content?: string; raw_url: string }
interface Gist { id: string; description: string; files: Record<string, ArquivoGist> }

async function acharGist(): Promise<Gist | null> {
  const salvo = localStorage.getItem(K_GIST);
  if (salvo) { try { return await gh(`/gists/${salvo}`); } catch { /* procura de novo */ } }
  for (let p = 1; p <= 5; p++) {
    const lista: Gist[] = await gh(`/gists?per_page=100&page=${p}`);
    const g = lista.find((x) => x.description === DESCRICAO);
    if (g) { localStorage.setItem(K_GIST, g.id); return gh(`/gists/${g.id}`); }
    if (lista.length < 100) break;
  }
  return null;
}

async function conteudo(f: ArquivoGist): Promise<string> {
  if (!f.truncated && f.content != null) return f.content;
  const r = await fetch(f.raw_url);
  if (!r.ok) throw new Error('Não consegui baixar o backup.');
  return r.text();
}

/** Testa a chave e liga o backup. Devolve true se já existe um backup na nuvem (para oferecer restaurar). */
export async function ligarNuvem(token: string): Promise<boolean> {
  localStorage.setItem(K_TOKEN, token.trim());
  try {
    await gh('/gists?per_page=1');
  } catch (e) {
    localStorage.removeItem(K_TOKEN);
    throw new Error('Essa chave não funcionou. Confira se a opção "gist" ("essência") estava marcada e se copiou a chave inteira.');
  }
  localStorage.removeItem(K_GIST);
  localStorage.removeItem(K_FOTOS);
  const g = await acharGist();
  return !!g?.files['dados.json'];
}

export function desligarNuvem() {
  [K_TOKEN, K_GIST, K_FOTOS, K_ULTIMO].forEach((k) => localStorage.removeItem(k));
}

let enviando: Promise<void> | null = null;
/** Envia o progresso. Silencioso: se estiver sem internet, tenta na próxima vez. */
export function salvarNaNuvem(forcar = false): Promise<void> {
  if (!nuvemLigada() || !navigator.onLine || emTeste()) return Promise.resolve(); // teste de hoje não vai pra nuvem
  const ult = Number(localStorage.getItem(K_ULTIMO) ? Date.parse(localStorage.getItem(K_ULTIMO)!) : 0);
  if (!forcar && Date.now() - ult < INTERVALO) return Promise.resolve();
  if (enviando) return enviando;
  enviando = (async () => {
    const dados = JSON.parse(await exportar());
    // Fotos das redações vão em arquivos separados, uma vez só cada.
    const jaFoi = new Set<number>(JSON.parse(localStorage.getItem(K_FOTOS) || '[]'));
    const files: Record<string, { content: string }> = {};
    for (const r of dados.redacoes as { id: number; foto?: string }[]) {
      if (r.foto) {
        if (!jaFoi.has(r.id)) files[`redacao-${r.id}.txt`] = { content: r.foto };
        r.foto = `@redacao-${r.id}.txt`;
      }
    }
    files['dados.json'] = { content: JSON.stringify(dados) };
    let id = localStorage.getItem(K_GIST);
    if (!id) id = (await acharGist())?.id ?? null;
    if (id) await gh(`/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) });
    else {
      const novo: Gist = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: DESCRICAO, public: false, files }) });
      localStorage.setItem(K_GIST, novo.id);
    }
    for (const n of Object.keys(files)) { const m = n.match(/^redacao-(\d+)\.txt$/); if (m) jaFoi.add(Number(m[1])); }
    localStorage.setItem(K_FOTOS, JSON.stringify([...jaFoi]));
    localStorage.setItem(K_ULTIMO, new Date().toISOString());
  })().catch((e) => { console.warn('[nuvem]', e); }).finally(() => { enviando = null; });
  return enviando;
}

/** Traz o backup da nuvem e substitui os dados deste aparelho. */
export async function restaurarDaNuvem(): Promise<void> {
  const g = await acharGist();
  const f = g?.files['dados.json'];
  if (!g || !f) throw new Error('Não achei backup na nuvem ainda.');
  const dados = JSON.parse(await conteudo(f));
  const fotos: number[] = [];
  for (const r of dados.redacoes || []) {
    if (typeof r.foto === 'string' && r.foto.startsWith('@')) {
      const arq = g.files[r.foto.slice(1)];
      r.foto = arq ? await conteudo(arq) : undefined;
      if (arq) fotos.push(r.id);
    }
  }
  await importar(JSON.stringify(dados));
  localStorage.setItem(K_FOTOS, JSON.stringify(fotos));
  localStorage.setItem(K_ULTIMO, new Date().toISOString());
}

/** Aparelho novo/vazio? (para oferecer restaurar) */
export const aparelhoVazio = async () => (await db.tentativas.count()) === 0;
