# Formato das questões do Bizu Quest

Cada arquivo em `content/questoes/*.json` segue este formato. Valide com:

```
node bizu-quest/scripts/validate-questions.mjs
```

## Arquivo

```json
{
  "arquivo": "pcpe23-agente-p1",
  "descricao": "PC-PE 2023 – Agente de Polícia – P1 (Conhecimentos Básicos)",
  "textos": {
    "T1": { "titulo": "Texto CB1A1-I", "texto": "…texto-base completo…" }
  },
  "questoes": [ { …questão… } ]
}
```

`textos` é opcional (usado quando várias questões de Português dividem o mesmo texto).

## Questão

```json
{
  "id": "pcpe23-ag-p1-q07",
  "materia": "informatica",
  "editalRef": "informatica.4.1",
  "topico": "Endereçamento IPv4 e IPv6",
  "fonte": {
    "tipo": "oficial",
    "banca": "Cebraspe",
    "orgao": "PC-PE",
    "ano": 2024,
    "cargo": "Agente de Polícia",
    "numero": 7,
    "gabarito": "definitivo"
  },
  "textoId": "T1",
  "enunciado": "…",
  "alternativas": ["…A…", "…B…", "…C…", "…D…", "…E…"],
  "correta": 2,
  "logica": {
    "regra": "Uma frase com a regra/ideia-chave.",
    "raciocinio": "Uma ou duas frases: o porquê, com analogia do dia a dia se ajudar.",
    "pegadinha": "Por que a alternativa mais tentadora está errada.",
    "maisDetalhes": "Opcional. Até ~120 palavras para quem tocar em 'ver mais'.",
    "base": "Opcional. Ex.: Lei 12.965/2014, art. 5º, VI."
  },
  "dificuldade": 2
}
```

### Campos

| Campo | Regras |
|---|---|
| `id` | único em todos os arquivos, minúsculo, sem espaço |
| `materia` | uma de: `informatica`, `portugues`, `matematica`, `contabilidade`, `direitos_humanos`, `estatistica`, `administrativo`, `constitucional`, `penal`, `processo_penal`, `hist_geo_to`, `legislacao` |
| `editalRef` | `materia.N` ou `materia.N.M` apontando para o item do edital da **PC-TO** (ver `content/edital-pcto-conteudo.txt`). Ex.: `informatica.12.1` = Marco Civil |
| `topico` | nome curto do assunto (até ~6 palavras) |
| `fonte.tipo` | `oficial` (questão real, texto fiel), `adaptada` (real, mas modificada; ex.: certo/errado virou A–E) ou `inedita` (criada) |
| `fonte.ano` | ano em que a prova foi **aplicada** |
| `fonte.gabarito` | `definitivo` ou `preliminar` (só para oficial/adaptada) |
| `alternativas` | exatamente 5 (A–E), sem a letra na frente |
| `correta` | índice 0–4 (0 = A) |
| `dificuldade` | 1 fácil · 2 média · 3 difícil (estimativa inicial) |

### Estilo da lógica (o mais importante)

O leitor estuda no celular, na fila, em 20 segundos. Ele quer **entender o porquê**, não decorar.

- **regra**: até ~25 palavras. A ideia que resolve a questão.
- **raciocinio**: até ~45 palavras. O caminho lógico. Analogias simples são bem-vindas (IP = endereço do prédio, porta = apartamento).
- **pegadinha**: até ~30 palavras. Por que a alternativa tentadora está errada.
- Português do Brasil, claro e direto, falando com "você". Sem enrolação, sem "excelente pergunta".
- Nunca copie a justificativa oficial palavra por palavra: reescreva com as suas palavras.
- Lei: cite artigo exato em `base` e confira no texto oficial (planalto.gov.br).
- Questão anulada: **não incluir**. Gabarito alterado: usar o **definitivo**.
