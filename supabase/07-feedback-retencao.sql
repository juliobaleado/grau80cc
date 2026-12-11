-- Grau 80cc · retenção dos dados do feedback (PROPOSTA: só roda com aprovação do responsável)
-- Depende de: 05-feedback.sql aplicado (tabela grau_feedback) e pg_cron instalado (01b-limpeza-agendada.sql).
--
-- Regras:
--   * hash do IP: só serve pro limite de envio (5 a cada 10 min, 30 por dia). Depois de 1 dia não tem mais uso, então
--     vira 'expirado'. Com a rotina de hora em hora: no máximo ~25 h guardado.
--   * mensagem e info técnica: apagadas 180 dias depois do envio (tempo pra ler, corrigir e responder).
--   * pedido de exclusão antes disso: por e-mail (grau80ccgame@gmail.com), apagando a linha pelo painel.
-- O e-mail de aviso (06-feedback-email.sql) é uma cópia fora do banco: fica na caixa grau80ccgame@gmail.com e passa
-- pelo Resend. Os prazos desses dois ficam descritos na política de privacidade, não neste arquivo.
--
-- Efeitos: cria UM job do pg_cron, no minuto 23 de cada hora. Não toca placar, denúncias, bilhetes, nomes nem config.
-- Desfazer: ver o fim do arquivo.

begin;

do $$
begin
  if to_regclass('public.grau_feedback') is null then
    raise exception 'grau_feedback não existe: aplicar 05-feedback.sql antes; nada foi alterado';
  end if;
  if exists (select 1 from cron.job where jobname = 'grau-feedback-retencao') then
    raise exception 'job grau-feedback-retencao já existe; nada foi alterado';
  end if;
end $$;

select cron.schedule('grau-feedback-retencao', '23 * * * *',
  $$update public.grau_feedback set ip_hash = 'expirado' where ip_hash <> 'expirado' and criado_em < now() - interval '1 day'; delete from public.grau_feedback where criado_em < now() - interval '180 days'$$);

commit;

-- conferir:   select jobid, jobname, schedule, active, command from cron.job;
-- histórico:  select status, return_message, start_time from cron.job_run_details
--               where jobid = (select jobid from cron.job where jobname = 'grau-feedback-retencao') order by start_time desc limit 5;
-- PAUSAR:     select cron.alter_job((select jobid from cron.job where jobname = 'grau-feedback-retencao'), active := false);
-- DESFAZER:   select cron.unschedule('grau-feedback-retencao');
