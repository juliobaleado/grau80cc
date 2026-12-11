// Testa supabase/07-feedback-retencao.sql num Postgres isolado (PGlite), em cima da fase 1 e do 05-feedback.
// O PGlite não tem pg_cron: o schema "cron" é simulado (tabela job + função schedule), como em sql-limpeza.mjs.
// O comando agendado é extraído e executado de verdade. Confere: trava sem 05, trava contra sobrescrever o job,
// hash do IP expira depois de 1 dia, mensagens apagadas depois de 180 dias, limite de envio continua funcionando,
// nada fora de grau_feedback muda. Uso: PGLITE=<node_modules com pglite> node testes/sql-feedback-retencao.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.PGLITE || 'node_modules';
const { PGlite } = await import(pathToFileURL(path.join(base, '@electric-sql/pglite/dist/index.js')).href);
const { pgcrypto } = await import(pathToFileURL(path.join(base, '@electric-sql/pglite/dist/contrib/pgcrypto.js')).href);
const rd = f => fs.readFileSync(path.join(DIR, '..', 'supabase', f), 'utf8');
process.env.PERFIL = 'real';
const t = fs.readFileSync(path.join(DIR, 'sql-fase1.mjs'), 'utf8'); const i0 = t.indexOf('const PROD = `') + 14;
const PROD = eval('`' + t.slice(i0, t.indexOf('\n`;', i0)) + '\n`');
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok    ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const R = rd('07-feedback-retencao.sql');
const db = await PGlite.create({ extensions: { pgcrypto } });
await db.exec(PROD); await db.exec(rd('01-placar-seguro.sql'));
await db.exec(`create schema cron; create table cron.job (jobid bigserial primary key, jobname text unique, schedule text, command text, active boolean default true);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid $$;`);

console.log('\nA. Travas');
let err = null; try { await db.exec(R); } catch (e) { err = e.message; } await db.exec('rollback').catch(() => {});
ok(/05-feedback/.test(err || '') && (await db.query(`select count(*)::int n from cron.job`)).rows[0].n === 0, 'sem a tabela do 05, para e não cria job', err);
await db.exec(rd('05-feedback.sql'));
await db.exec(R);
const j = (await db.query(`select jobname, schedule, command from cron.job`)).rows;
ok(j.length === 1 && j[0].jobname === 'grau-feedback-retencao' && j[0].schedule === '23 * * * *', 'cria um job só, de hora em hora no minuto 23', j.map(x => x.schedule));
const cmd = j[0].command;
await db.query(`update cron.job set command = 'MARCA'`);
err = null; try { await db.exec(R); } catch (e) { err = e.message; } await db.exec('rollback').catch(() => {});
ok(/já existe/.test(err || '') && (await db.query(`select command from cron.job`)).rows[0].command === 'MARCA', 'rodar de novo com o job existente para e NÃO sobrescreve', err);
await db.query(`update cron.job set command = $1`, [cmd]);

console.log('\nB. Efeito do comando agendado');
const dig = async () => (await db.query(`select (select md5(string_agg(id||nome||metros||via, ';' order by id)) from placar) p,
  (select count(*) from denuncias) d, (select count(*) from grau_corridas) c, (select count(*) from grau_nomes) n, (select md5(string_agg(chave||valor, ';')) from grau_config) g`)).rows[0];
// feedbacks de várias idades (em horas)
const idades = [0.5, 12, 23.9, 24.2, 48, 24 * 179, 24 * 181, 24 * 400];
for (const h of idades) await db.query(`insert into grau_feedback (criado_em, categoria, mensagem, info, ip_hash) values (now() - make_interval(secs => $1), 'bug', 'idade ' || $1, 'v12', 'h' || $1)`, [h * 3600]);
const antes = await dig();
await db.exec(cmd);
const rows = (await db.query(`select round(extract(epoch from now() - criado_em) / 3600, 1)::float8 h, ip_hash, mensagem from grau_feedback order by criado_em desc`)).rows;
ok(rows.length === 6 && rows.every(r => r.h < 180 * 24), 'apaga só as mensagens com mais de 180 dias (ficam 6 de 8)', rows.map(r => r.h));
ok(rows.filter(r => r.h < 24).every(r => r.ip_hash !== 'expirado'), 'hash do IP fica enquanto serve pro limite (menos de 1 dia)');
ok(rows.filter(r => r.h > 24).every(r => r.ip_hash === 'expirado'), 'hash do IP vira "expirado" depois de 1 dia', rows.map(r => r.ip_hash));
ok(rows.every(r => /^idade \d/.test(r.mensagem)), 'mensagens dentro do prazo continuam inteiras');
ok(JSON.stringify(await dig()) === JSON.stringify(antes), 'placar, denúncias, bilhetes, nomes e config intactos');
await db.exec(cmd);
ok((await db.query(`select count(*)::int n from grau_feedback`)).rows[0].n === 6, 'rodar de novo não muda nada (idempotente)');

console.log('\nC. O limite de envio continua valendo');
await db.exec(`select set_config('request.headers', '{"x-real-ip":"9.9.9.9"}', false)`);
const fb = async m => (await db.query(`select grau_feedback('opiniao', $1) r`, [m])).rows[0].r;
for (let i = 0; i < 5; i++) await fb('envio ' + i);
await db.exec(cmd);
ok(await fb('sexto envio') === 'muitos_envios', 'depois da rotina, o 6º envio em 10 min do mesmo IP continua barrado');

console.log(`\n${pass} ok, ${fail} falha(s)`); process.exit(fail ? 1 : 0);
