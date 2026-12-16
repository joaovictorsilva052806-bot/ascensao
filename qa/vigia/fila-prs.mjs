// Robô da fila de PRs do Ascension (roda no .github/workflows/fila-prs.yml).
// Só LÊ o GitHub: lista os PRs abertos e separa em "prontos para o Merge", "em conflito", "com teste vermelho",
// "rascunho" e "já dentro de um trem". Escreve o relatório em Markdown num arquivo; o workflow põe numa issue só.
// Nunca faz merge, nunca fecha PR, nunca comenta em PR.
// Uso: GH_TOKEN=... REPO=dono/repo node qa/vigia/fila-prs.mjs saida.md   (usa o `gh api`, só GET)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const REPO = process.env.REPO, OUT = process.argv[2] || 'fila.md';
if (!/^[\w.-]+\/[\w.-]+$/.test(REPO || '')) { console.log('FAIL faltou REPO (dono/repo)'); process.exit(1); }
const api = async (p) => JSON.parse(execFileSync('gh', ['api', '-X', 'GET', p], { maxBuffer: 64e6 }).toString());
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const prs = [];
for (let pg = 1; pg <= 5; pg++) { const l = await api(`repos/${REPO}/pulls?state=open&per_page=100&page=${pg}`); prs.push(...l); if (l.length < 100) break; }
// PRs citados (#123) no título ou na descrição de um "Trem" aberto: já vão juntos com o trem
const trens = prs.filter((p) => /^trem\b/i.test(p.title));
const noTrem = new Map();
for (const t of trens) for (const m of ((t.title || '') + ' ' + (t.body || '')).matchAll(/#(\d+)/g)) if (+m[1] !== t.number) noTrem.set(+m[1], t.number);
const hoje = Date.now();
const linhas = { prontos: [], conflito: [], vermelho: [], rodando: [], rascunho: [], trem: [] };
for (const p of prs) {
  let d = await api(`repos/${REPO}/pulls/${p.number}`);
  if (d.mergeable === null) { await dorme(2000); d = await api(`repos/${REPO}/pulls/${p.number}`); } // o GitHub calcula sob demanda
  const runs = (await api(`repos/${REPO}/commits/${d.head.sha}/check-runs?per_page=100`)).check_runs || [];
  const ruim = runs.filter((c) => ['failure', 'timed_out', 'cancelled', 'action_required'].includes(c.conclusion));
  const rodando = runs.some((c) => c.status !== 'completed');
  const dias = Math.floor((hoje - Date.parse(p.created_at)) / 864e5);
  const item = `- #${p.number} ${p.title.replace(/[\r\n|]/g, ' ').slice(0, 110)} · ${dias} d`;
  if (noTrem.has(p.number)) linhas.trem.push(item + ` · vai no trem #${noTrem.get(p.number)}`);
  else if (d.draft) linhas.rascunho.push(item);
  else if (d.mergeable === false || d.mergeable_state === 'dirty') linhas.conflito.push(item);
  else if (ruim.length) linhas.vermelho.push(item + ' · ' + [...new Set(ruim.map((c) => c.name))].join(', ').slice(0, 80));
  else if (rodando) linhas.rodando.push(item);
  else linhas.prontos.push(item);
}
const sec = (t, l, dica) => `### ${t} (${l.length})\n${dica ? dica + '\n\n' : ''}${l.length ? l.join('\n') : '_nenhum_'}\n`;
const md = [
  `**${prs.length} PRs abertos** em ${new Date().toISOString().slice(0, 10)}. Prontos para o Merge: **${linhas.prontos.length}**. Em conflito: ${linhas.conflito.length}. Vermelhos: ${linhas.vermelho.length}.`,
  '',
  sec('Prontos para o Merge (verde, sem conflito)', linhas.prontos, 'Comece pelos trens: um Merge leva vários PRs juntos.'),
  sec('Em conflito com a main', linhas.conflito, 'Precisam ser refeitos sobre a main atual antes do Merge.'),
  sec('Com teste vermelho', linhas.vermelho),
  sec('Testes ainda rodando', linhas.rodando),
  sec('Já dentro de um trem aberto', linhas.trem, 'Fecham sozinhos quando o trem entrar, ou podem ser fechados depois.'),
  sec('Rascunhos', linhas.rascunho),
  'Este relatório é refeito toda segunda e quinta pelo robô `fila-prs.yml`. Ele só lê: não faz merge, não fecha e não comenta em PR.',
].join('\n');
fs.writeFileSync(OUT, md);
console.log(md);
console.log(`\nPASS fila lida: ${prs.length} PRs`);
