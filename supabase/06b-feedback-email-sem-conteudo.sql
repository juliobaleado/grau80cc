-- Grau 80cc · aviso por e-mail de feedback novo, SEM o conteúdo (PROPOSTA: só roda com aprovação do responsável)
-- Substitui o 06-feedback-email.sql (mesma função e mesmo gatilho; roda por cima dele ou sozinho, depois do 05).
--
-- Por quê: no 06, o e-mail leva a mensagem e a info técnica. Isso deixa uma cópia do texto do jogador no Resend e na
-- caixa do Gmail, fora do alcance da retenção automática do banco (07-feedback-retencao.sql). Aqui o e-mail só avisa
-- que chegou um feedback (número, assunto escolhido e data); o texto fica só no banco e segue a retenção de 180 dias.
-- O que passa pelo Resend e fica no Gmail: número do feedback, categoria (bug/melhoria/moto/opiniao/outro) e data.
--
-- Mesmas regras do 06: sem a chave 'resend_api_key' no Vault não faz nada; no máximo 90 e-mails por dia; qualquer erro
-- no envio não derruba o feedback.
-- Desfazer: ver o fim do arquivo.

begin;

create extension if not exists pg_net with schema extensions;

create or replace function public.grau_feedback_email() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  k text;
begin
  begin
    select decrypted_secret into k from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
    if k is null or btrim(k) = '' then return new; end if;
    if (select count(*) from public.grau_feedback where criado_em > now() - interval '1 day') > 90 then return new; end if;
    perform net.http_post(
      url := 'https://api.resend.com/emails',
      headers := jsonb_build_object('Authorization', 'Bearer ' || btrim(k), 'Content-Type', 'application/json'),
      body := jsonb_build_object(
        'from', 'Grau 80cc <onboarding@resend.dev>',
        'to', jsonb_build_array('grau80ccgame@gmail.com'),
        'subject', '[Grau 80cc] Feedback novo: ' || new.categoria,
        -- sem a mensagem e sem a info técnica: o texto do jogador fica só no banco
        'text', 'Chegou o feedback nº ' || new.id || ' (assunto: ' || new.categoria || ') em '
          || to_char(new.criado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI')
          || E'.\nPra ler: painel do Supabase › Table editor › grau_feedback.'
      )
    );
  exception when others then
    null; -- o e-mail nunca derruba o feedback
  end;
  return new;
end $$;
revoke all on function public.grau_feedback_email() from public, anon, authenticated;

drop trigger if exists grau_feedback_email on public.grau_feedback;
create trigger grau_feedback_email after insert on public.grau_feedback
  for each row execute function public.grau_feedback_email();

commit;

-- ROLLBACK:
--   voltar ao e-mail com conteúdo: rodar de novo o 06-feedback-email.sql (create or replace da mesma função);
--   ou parar só o e-mail:  drop trigger if exists grau_feedback_email on public.grau_feedback;
--                          drop function if exists public.grau_feedback_email();
