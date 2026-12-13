# Natal no Pastel do Agenor: plano de entrega do evento (2026)

- **Data:** 13/12/2026.
- **Tipo:** **só planejamento.** Nada foi implementado e nenhum código mudou.
- **Base:** a candidata `natal-cv1` (`2959929`) fica congelada até a validação física no S23.
- **Produção:** 1.9.2 (versionCode 12) congelada e em análise na Play desde 12/12.
- **Proibido sem autorização expressa:** merge, deploy, AAB e Play.

**Fontes:**

- `docs/natal/P0-diagnostico-2026-12-12.md`;
- `docs/natal/cv1-contrato-e-validacao.md`, com os 32 requisitos C01–C32;
- as diretrizes do Chefe de 13/12, numeradas G1–G12 neste documento;
- o código da `natal` e da `origin/main`.

**Estado verificado das branches em 13/12:**

| Branch | Commit | Conteúdo |
|---|---|---|
| `origin/main` | `5c6a900` | o lançamento 1.9.2 (`e0854d6`) mais a correção de contraste dos seletores (`9b334b2`, `5c6a900`) |
| `lancamento/1.9.2` | `e0854d6` | o que foi para a Play |
| `rc/12` | `aaa33e1` | já está contida na `origin/main` |
| `natal` | `e951010` | parte da `rc/12` |
| `versao.json` publicado | — | `{ "minimo": 5, "atual": 12, "teste": false }` |

---

## 1. Resumo

- **Plano A, site primeiro:**
  - Uma candidata pública do Natal sai da `origin/main`.
  - Vai ao ar no GitHub Pages **adormecida**: o código está publicado, mas o evento ainda não começou.
  - Liga sozinha em **22/12/2026 00:00** (America/Sao_Paulo) e desliga em **06/01/2027 23:59**.
  - A data efetiva depende de os gates G0–G7 fecharem até 20/12.
- **Plano B, app:**
  - O app empacota o `index.html`, então só ganha o Natal com uma **1.9.3** nova, que passa pela revisão do Google.
  - A 1.9.3 só pode ser enviada **depois de a 1.9.2 ser aprovada e verificada**: enviar antes substituiria a 1.9.2 em análise.
  - Na prática, **22/12 no app é improvável** (seção 9). O app entra quando a 1.9.3 for aprovada, se isso acontecer dentro da janela.
  - Se não der tempo, o app fica sem o evento neste ano. As recompensas já ganhas no site ficam no navegador onde foram ganhas.
- **Nenhum perfil é compartilhado entre o site e o app.** O "perfil único" (G4) vale dentro de cada instalação: o navegador tem um `localStorage` e o app tem outro. Não existe sincronização na nuvem, e criar uma estaria fora de escopo (seção 3).

---

## 2. Divergências técnicas em relação às diretrizes

| Diretriz | Risco ou conflito | Proposta |
|---|---|---|
| **G1** Ativação automática no site e no app compatível | No laboratório, o Natal **transforma o Modo Motoca** no Modo Papai Noel. Ligado para todos, isso tiraria o modo competitivo e o placar mundial durante 16 dias. | O Modo Papai Noel vira um **modo próprio** (`gameMode 'natal'`, terceiro botão), como o P0 previa. O Motoca e o placar seguem intactos. Durante o evento, só o cenário, o lobby e os desafios ficam natalinos. |
| **G1** Ativação no app | O app 1.9.2 não tem o código do Natal, e só a 1.9.3 o terá. | Plano B (seção 9). |
| **G2** Período "condicionado à versão pública" | Se a versão pública atrasar, o período encurta. | O fim (06/01 23:59) é fixo. O início é o mais tarde entre 22/12 00:00 e a publicação, porque o deploy entra adormecido. Estender o fim até 12/01 fica como decisão (D3). |
| **G2** e **G4** Controle do período | O relógio do aparelho não é confiável. | Hora do servidor com cache de diferença e regras para quando estiver offline (seção 5). Precisa de um teste curto de viabilidade antes (F4.0). |
| **G4** Perfil único | Só dá para cumprir **por instalação**: site e app têm armazenamentos separados. | Natal sem armazenamento isolado: idade, nome, garagem, inventário e preferências vêm do perfil normal daquela instalação. Sincronização site ↔ app fica fora do escopo. |
| **G3** e **G6** Recompensas permanentes, gravadas na hora | No laboratório, as opções natalinas e o desenho delas só existem com `NATAL` ligado. | As opções ficam **sempre** declaradas e travadas pelas conquistas `n26_*`. O desenho do cosmético passa a depender de "item equipado", não de "evento ativo". O cenário e os desafios continuam dependendo do evento. |
| **G10** Conquistas normais contam no Modo Papai Noel | Não há conflito técnico: a física é idêntica. **Atenção:** o Modo Papai Noel não pode mandar distância para o placar mundial (C06). | As conquistas normais contam com os critérios originais. O placar fica fora (decisão D8). |
| **G12** Restaurar multiplayer, feedback e doação | Cosméticos natalinos vão no payload do Realtime (`look`). Clientes antigos (1.9.2) recebem ids desconhecidos. | Pelo código da `main` (`lookOf`, `index.html:6396-6400`), id desconhecido vira o padrão, o que já é compatível. **Nada no multiplayer muda sem decisão (D9).** Um teste de sala mista entra em F6. |
| **G9** Meta do Nóia 6.000 m | O P0 sugeria 10.000–15.000 m. Com a mediana do placar (222 m por volta) são cerca de 27 voltas, o que é alcançável em 16 dias. | Manter 6.000 m, conforme a diretriz. |
| **G11** Ferramentas de laboratório só no ambiente interno | Hoje estão misturadas no `index.html`. | Tirar do `index.html` e **injetar pelo servidor local** (`natal/lab.js`), com um teste que falha se sobrar qualquer resto (seção 6). |

---

## 3. Persistência, migração e perfil

| Tema | Plano |
|---|---|
| **Onde grava** | Sem prefixo, com chaves próprias do evento no armazenamento normal. `grau80-natal-26` guarda `{acum, melhor, voltas, entregas}` e `grau80-natal-best` guarda o recorde do Modo Papai Noel (`BEST_KEY`). As conquistas `n26_*` vão no `grau80-ach`/`grau80-ach-data` de sempre. O visual fica em `grau80-look`. |
| **Jogadores existentes** | Entram no Modo Papai Noel com idade, nome, garagem e conquistas que já têm. Sem onboarding novo. `grau80-best` e as demais chaves normais não são tocados pela progressão sazonal (G5). |
| **Progressão independente (G5)** | A soma natalina só cresce com voltas do Modo Papai Noel fora do modo teste, como já acontece. Ela não substitui nem apaga a progressão normal. |
| **Concessão idempotente (G6)** | No fim de cada volta e a cada passo, `natalCheck(acum)` chama `unlockW(id)`, que já ignora id liberado. Uma conquista vale uma vez e grava a data uma vez. Não há migração no fim do evento: a recompensa já está no inventário desde o momento em que foi ganha. |
| **Dados do laboratório** | O laboratório roda em outra origem (`http://IP:8780`), então o `localStorage` dele nunca é visto pelo site público. Mesmo assim, o build público **não lê nem migra** nenhuma chave `grau80-natal:` nem o `NPROG.sim`. Um teste confere: um armazenamento semeado com chaves `grau80-natal:` não libera nada no build público. As chaves não são apagadas, porque não são deste perfil. |
| **Offline** | A progressão e a concessão são locais e funcionam offline. Só a **ativação** depende do tempo (seção 5). |
| **Depois do encerramento** | As opções natalinas continuam liberadas para quem ganhou e podem ser usadas no Modo Motoca, no Livre e na sala. O Modo Papai Noel e o cenário somem. |
| **Limite** | O progresso fica no aparelho, como hoje. Limpar os dados do site ou trocar de navegador perde o progresso. Não prometer recuperação (C26: aviso curto na tela do evento, decisão D12). |

---

## 4. Ranking, multiplayer, modo infantil e rede

- **Placar mundial:** o Modo Papai Noel fica **fora** do placar (P0). `askTicket` e `finish` só aceitam `'motoca'`, então um modo novo já fica fora por construção. Um teste confere que nenhuma chamada a `grau_iniciar`/`grau_enviar` acontece numa volta natalina.
  - Alternativa: um placar natalino separado. Fica fora deste plano, porque exigiria tabela e RPC novas em produção.
- **Multiplayer:** sem mudança de protocolo.
  - Cosméticos natalinos aparecem para quem tem o código novo.
  - Clientes 1.9.2 mostram o padrão, pelo fallback do `lookOf`. Um teste com duas versões em sala mista entra em F6.
  - A sala não ganha cenário natalino nesta edição, salvo decisão (D9).
- **Feedback e doação:** voltam a funcionar, porque o Natal deixa de cortar a rede. A política de privacidade não muda, porque nenhum dado novo vai ao servidor.
- **Modo infantil (KID):** validação completa com o Natal ligado em F6.
  - Continuam ocultos: chat, voz, nome, placar e doação.
  - Os textos do evento precisam ser adequados.
  - O fluxo de idade não pode ser repetido.

---

## 5. Controle do período, kill switch e encerramento

**Fonte de tempo, em ordem de preferência:**

1. **Hora do servidor:**
   - **No site:** o cabeçalho HTTP `Date` do `versao.json`, que é da mesma origem e por isso pode ser lido.
   - **No app:** o pedido ao `github.io` é de outra origem. O `Date` **não é cabeçalho liberado por padrão no CORS**, então pode não ser legível.
   - **F4.0:** verificar o que o GitHub Pages e o Supabase expõem. Se nada for legível no app, as opções são: (a) uma RPC `agora()` no Supabase, que é mudança em produção e precisa de aprovação específica (D6); (b) só o relógio do aparelho no app, com as regras abaixo.
2. **Diferença guardada:** a cada leitura válida, gravar `diferença = servidor − aparelho` e a data da leitura (chave `grau80-natal-relogio`). Offline, usar o aparelho mais a última diferença.
3. **Sem nenhuma leitura:** relógio do aparelho. Risco aceito: é só cosmético e fica fora do placar. Quem adiantar o relógio vê o evento antes; quem atrasar pode ganhar itens fora do período, sem efeito competitivo (D5).

**Regras:**

- O evento está ativo quando `início ≤ agora ≤ fim`, `natal.ativo !== false` no `versao.json` e o app não é a 1.9.2.
- O estado é decidido **ao abrir o lobby e ao começar cada volta**. Uma volta começada antes do fim vale inteira e soma normalmente, mesmo que termine depois das 23:59.
- A volta seguinte já começa sem evento.

**Kill switch remoto:**

- Novo campo no `versao.json`: `"natal": { "ativo": true }`, opcionalmente com `"inicio"` e `"fim"` para estender a janela.
- Hoje o site **não lê** o `versao.json`; só o app lê. O build público passaria a ler nos dois.
- Desligar **nunca** apaga recompensa: só tira o modo, o lobby e o cenário.
- A constante `NATAL_OFF` continua como desligamento por deploy.
- **Não usar o `minimo`** para forçar a 1.9.3: ele mostra a barra "atualize" para todos os jogadores da 1.9.2.

**Tela de encerramento (G7):**

- Na primeira abertura depois do fim, aparece uma vez a tela "O Natal acabou, os presentes ficam".
- Ela lista as recompensas ganhas. Fica marcada como vista em `grau80-natal-26.fim`.
- `?natal` depois do fim abre o jogo normal com a mesma frase.

---

## 6. Exclusão verificável das ferramentas de laboratório (G11)

**Mecanismo recomendado:**

1. **Tirar do `index.html` público:** portão, faixa "LABORATÓRIO", painel `?lab` (`natalSim`, `natalZera`, `natalLabJump`, `NLAB`, `NJUMP`, `NJ_NOME`), selo "simulado", `noindex` e corte de rede.
2. **Mover para `natal/lab.js`.** Esse arquivo é injetado **só** pelo `natal/servir.cjs` (rede local), por um gancho mínimo e inerte no jogo: `window.__labHook`, que só existe se o servidor injetar.
3. **Teste novo `testes/natal-publico.cjs`.** Falha se o `index.html` público contiver qualquer um destes itens:
   - `natalGate`, `natalBadge`, `natalLab`, `GRAU_NATAL_LAB`, `natalSim`, `natalZera`, `NJUMP`;
   - o hash do portão (`1a5fb273`);
   - "LABORATÓRIO";
   - `noindex`;
   - o corte de `fetch`/`WebSocket`.

   Também abre o build público com `?natal&lab` e confere que não aparece painel, portão nem faixa.
4. **Na publicação:** o `natal/` do Pages leva **só** um redirect mínimo para `../?natal` (P0), nunca a cópia completa nem o `servir.cjs`. O teste confere a lista de arquivos publicados.

**Alternativa:** um gerador que remove blocos marcados (`/*@lab:inicio*/ … /*@lab:fim*/`), mais o mesmo teste. É mais frágil, porque o código de lab continua no fonte público.

---

## 7. Fases, gates e critérios de aceite

Cada gate só fecha com evidência em `C:\web\curtts\relatorios\natal-lab\` (pasta da fase) e com o aceite registrado do Chefe quando indicado. Nada é declarado sem verificação.

| Fase | Contrato | Gate | Testes e evidências | Critério de aceite |
|---|---|---|---|---|
| **F0 · Validação física da cv1** | Roteiro `cv1/roteiro-s23.md` no S23 | **G0-S23** (Chefe) | Checklist preenchida, defeitos anotados, desempenho percebido | Sem defeito que bloqueie; animações aceitas. Defeito concreto vira correção pontual, sem escopo novo. |
| **F1 · P1, contrato definitivo** | Este plano mais as decisões D1–D14 | **G1** (Chefe assina) | `docs/natal/P1-contrato.md` | Todas as decisões respondidas; escopo público fechado. |
| **F2 · Base pública e extração do lab** | Branch `natal-publico` a partir da `origin/main` `5c6a900`, com o código da `natal` trazido por merge; lab movido para `natal/lab.js` | **G2** | `natal-publico.cjs`; `natal.cjs` adaptado; `contraste.cjs` da main; `versao.cjs` | Nenhum resto de lab no público; o lab local continua funcionando com o `lab.js` injetado. |
| **F3 · Perfil único e modo próprio** | Seções 3 e 4: sem shim de armazenamento; `gameMode 'natal'`; opções sempre declaradas; desenho por item equipado; conquistas normais contando; placar fora | **G3** | Testes novos de perfil, concessão, lab ignorado e placar; regressões `conquistas`, `onboarding`, `lobby`, `marcas-compat` | Jogador existente entra sem onboarding. Conquista concedida uma vez. Item usável fora do evento. Nenhum pedido ao placar no modo natalino. Física idêntica. |
| **F4 · Período, kill switch e encerramento** | Seção 5, começando pela F4.0 (viabilidade da hora do servidor) | **G4** | Testes com relógio virtual: antes, durante, depois, offline com e sem diferença guardada, volta que atravessa 23:59, kill switch, tela de fim | Ativa e desativa nas datas. Kill switch não apaga nada. Tela de encerramento aparece uma vez. |
| **F5 · Textos pt/en/es** | Cerca de 80 textos natalinos passando por `T()`; nomes das conquistas como no briefing, em PT, com tradução para EN/ES | **G5** (Chefe revisa os textos) | Teste de i18n: nenhum texto natalino fora do dicionário; capturas nos 3 idiomas | Os 3 idiomas completos e legíveis no lobby, no fim e nas conquistas. |
| **F6 · Rede, sala mista e modo infantil** | Seção 4 | **G6** | `multiplayer.cjs`, `offline.cjs`, `seguranca.cjs`; teste de sala mista (cliente 1.9.2 × novo); teste KID com o Natal ligado | Cliente antigo vê o padrão sem erro. KID sem chat, voz, nome, placar e doação. Feedback e doação funcionam fora do KID. |
| **F7 · Validação integral da candidata pública** | Tag `natal-pub1` | **G7** (Chefe, com o S23) | Todas as suítes (os 531 checks da RC12, mais as do Natal); desempenho; roteiro S23 adaptado ao público | Tudo verde; S23 aceito; relatório em `relatorios/natal-lab/pub1/`. |
| **F8 · Publicação do site (Plano A)** | Merge `natal-publico` → `main`, Pages | **G8** (autorização expressa) | Conferência pós-deploy: site abre normal antes de 22/12; com o relógio virtual o evento liga; o `versao.json` tem o campo `natal` | Publicado adormecido até 21/12; liga em 22/12 00:00. Rollback ensaiado. |
| **F9 · App 1.9.3 (Plano B)** | Só depois de a 1.9.2 ser aprovada e verificada (checklist de lançamento). AAB 1.9.3 a partir da `main` publicada | **G9** (autorização expressa) | `versao.cjs`; AAB; teste no S23 com a build assinada | Enviada à Play. Disponível só depois de aprovada; status registrado como submetida, em análise, aprovada, publicada ou disponível. |
| **F10 · Encerramento** | 06/01 23:59 | **G10** | Conferência em 07/01: evento desligado, recompensas visíveis, tela de fim | Relatório final e retrospectiva. |

**Rollback:**

- **Site:** `"natal": {"ativo": false}` no `versao.json` desliga em cerca de 1 min sem deploy de código. Se for preciso, reverter o merge na `main`. Nenhuma recompensa se perde.
- **App:** kill switch pelo `versao.json`. Uma versão já distribuída não pode ser despublicada.

---

## 8. Integração (ordem)

1. **Nada** entra na `main` antes de G7 e G8.
2. A `natal-publico` parte da `origin/main` `5c6a900`, que já contém a 1.9.2 e a correção de contraste. O merge da `natal` traz o código do Natal.
   - Conflito esperado: o mesmo trecho de contraste foi feito nas duas linhas (`c2badfb` na natal, `9b334b2` na main). Resolver mantendo a versão da main.
3. A `natal-cv1` fica como registro histórico do laboratório e não é publicada.
4. O app 1.9.3 sai da `main` já publicada no site, numa branch `lancamento/1.9.3`, com `APP_BUILD` e `versionCode` 13, depois do G9.

---

## 9. Cronograma realista

Hoje é 13/12 (domingo). Datas de hipótese, sem compromisso.

| Data | Etapa | Depende de |
|---|---|---|
| 13–14/12 | Este plano; F0 no S23 (G0-S23) | Chefe |
| 14–15/12 | F1: decisões e P1 (G1) | Chefe |
| 15–18/12 | F2 a F6. Estimativa: **30–45 h** de desenvolvimento (refatoração do modo próprio e do perfil 8–12 h, período e encerramento 5–8 h, i18n 4–6 h, lab e teste do público 3–5 h, sala mista e KID 3–5 h, testes 7–9 h) | G1 até 15/12 |
| 19–20/12 | F7: validação integral e S23 (G7) | Chefe com o S23 |
| 20–21/12 | F8: publicação do site, adormecido (G8) | Autorização |
| **22/12 00:00** | Evento liga no site | — |
| ? | 1.9.2 aprovada pelo Google e verificada | **Google** (em análise desde 12/12; prazo não controlável) |
| aprovação + 1–2 dias | F9: AAB 1.9.3 e envio | 1.9.2 aprovada; G9 |
| envio + 1 a 7 dias ou mais | Revisão da 1.9.3 | **Google** (fim de ano pode ser mais lento) |
| 06/01/2027 23:59 | Fim automático | — |

**Viabilidade honesta:**

- **Site em 22/12: viável, mas apertado.** Depende de G0 e G1 até 15/12 e de 30–45 h de desenvolvimento em 4 dias.
  - Se o G1 escorregar para depois de 16/12, a alternativa é publicar em 22/12 só o que estiver pronto e validado. Por exemplo: o modo próprio e o perfil único primeiro, os textos em EN/ES numa segunda entrega dentro do evento. Isso é decisão D13.
- **App em 22/12: improvável.** Exige três coisas ao mesmo tempo: (1) 1.9.2 aprovada até cerca de 17/12; (2) a 1.9.3 pronta e validada até 18–19/12; (3) revisão da 1.9.3 em 3 dias ou menos.
  - **Cenário provável:** o app entra entre 24/12 e 02/01, se a 1.9.2 for aprovada nesta semana.
  - **Cenário de risco:** a 1.9.3 é aprovada depois de 06/01 e o app não tem evento neste ano. Nesse caso ninguém ganha itens natalinos no app, e a 1.9.3 só deixa o código pronto (as recompensas ganhas no site continuam no navegador).

---

## 10. Riscos e mitigação

| # | Risco | Mitigação |
|---|---|---|
| R1 | O prazo de 22/12 do site estoura | Escopo fechado no G1; entrega em duas partes (D13); deploy adormecido 1–2 dias antes |
| R2 | Revisão do Google (1.9.2 e depois 1.9.3) | O site não depende da Play; o app é bônus; nunca enviar a 1.9.3 antes da 1.9.2 aprovada |
| R3 | Hora do servidor ilegível no app (CORS) | F4.0 antes de implementar; alternativas (a) RPC com aprovação ou (b) relógio do aparelho |
| R4 | Refatoração do Natal toca o Motoca, o perfil e as conquistas reais | Testes de equivalência de física; regressões completas; teste "jogador existente" com dados reais semeados |
| R5 | Sobra de lab no público | `natal-publico.cjs` obrigatório no G2 e no G7 |
| R6 | Cliente antigo em sala mista | Teste de sala mista; sem mudança de protocolo |
| R7 | Modo infantil exposto a algo novo | Teste KID dedicado em F6 |
| R8 | Desempenho em aparelho fraco | S23 em F0 e F7; limite de partículas já fixo |
| R9 | Relógio adulterado | Aceito: cosmético e fora do placar (D5) |
| R10 | Deploy da `main` afeta o app futuro | O código fica condicionado; a 1.9.3 só sai depois do G9 |

---

## 11. Matriz consolidada: requisitos do contrato × plano

| # | Requisito | Status na cv1 | Como o plano resolve (fase) | Decisão |
|---|---|---|---|---|
| C01 | Endereço com "natal" | atendido (laboratório) | ativação automática no período; `?natal` vira atalho e redirect (F4, F8) | D1 |
| C02 | O app não entra (`!NATIVE`) | atendido no código | muda: a 1.9.3 entra (G1); a 1.9.2 nunca (F9) | — |
| C03 | Janela de datas | não atendido | F4 | D3, D5 |
| C04 | `NATAL_OFF` | atendido | mantido, mais o kill switch remoto (F4) | — |
| C05 | Tela pós-evento | não atendido | F4 (G7 das diretrizes) | — |
| C06 | Placar separado | atendido | `gameMode 'natal'` fora do placar (F3) | D8 |
| C07 | Recorde próprio | atendido (isolado) | `grau80-natal-best` no perfil normal (F3) | — |
| C08 | Sem dado novo ao servidor | atendido | mantido; leitura de hora não envia dado (F4) | D6 (se precisar de RPC) |
| C09 | Lobby e cenário | atendido | só com o evento ativo (F3, F4) | — |
| C10 | Desafios decorados | atendido | só com o evento ativo e no modo próprio (F3) | D7 (decorar também no Motoca?) |
| C11 | Física idêntica | atendido | testes de equivalência mantidos (F3, F7) | — |
| C12 | Entregas | atendido | sem mudança (F3) | — |
| C13 | Crianças e caramelos distintos | atendido | sem mudança | — |
| C14 | 8 conquistas | atendido | gravadas no `grau80-ach` real (F3) e traduzidas (F5) | — |
| C15 | 6 recompensas | atendido | inventário permanente na hora (F3) | — |
| C16 | Fantasia trava e restaura | atendido | mantido fora do evento (F3) | — |
| C17 | Progressão acumulada (Nóia 6.000) | atendido | 6.000 m (G9 das diretrizes) | — |
| C18 | Permanente no jogo normal | **não atendido** | opções sempre declaradas e desenho por item equipado (F3) | — |
| C19 | Opções escondidas no app | sem efeito | muda: a 1.9.3 mostra as ganhas; a 1.9.2 não tem as opções | — |
| C20 | Conquistas antigas | divergente | contam pelos critérios originais (G10), no perfil real (F3) | D8 (placar) |
| C21 | Multiplayer e chat | fora no lab | restaurados; sala mista testada (F6) | D9 |
| C22 | Modo infantil | não verificado | teste KID (F6) | — |
| C23 | Onboarding e tutorial | atendido | sem repetir para quem já tem perfil (F3) | — |
| C24 | i18n | **não atendido** | F5 | D13 |
| C25 | Compartilhamento e áudio temáticos | fora (decisão) | continua fora | — |
| C26 | Aviso de progresso local | parcial | aviso curto (F3) | D12 |
| C27 | Chave por edição | atendido | `grau80-natal-26` e `n26_*` mantidos | — |
| C28 | Base `rc/12` | atendido | nova base: `origin/main` `5c6a900` (F2) | — |
| C29 | Testes de referência | parcial | todas as suítes no G7 | — |
| C30 | Desempenho em aparelho | pendente | S23 em F0 e F7 | — |
| C31 | Sem lab no público | **não atendido** | `lab.js` injetado mais `natal-publico.cjs` (F2) | D10 |
| C32 | `/natal/` mínimo | divergente | redirect mínimo no Pages (F8) | — |

---

## 12. Decisões que dependem do Chefe

1. **D1 · `?natal` durante o evento:** atalho para o Modo Papai Noel, ou só o automático.
2. **D2 · Botão do lobby:** o Modo Papai Noel como terceiro botão, ao lado do Motoca e do Livre (recomendado), ou no lugar do Motoca (não recomendado: tira o placar).
3. **D3 · Fim:** 06/01 23:59 (diretriz) ou estendido até 12/01 se o início atrasar.
4. **D4 · App:** aceitar que o app entra só quando a 1.9.3 for aprovada, ou fica fora neste ano.
5. **D5 · Relógio:** aceitar o relógio do aparelho como último recurso (risco cosmético).
6. **D6 · Hora do servidor no app:** se o F4.0 mostrar que o `Date` não é legível, autorizar ou não uma RPC `agora()` no Supabase (mudança em produção).
7. **D7 · Motoca durante o evento:** desafios e cenário natalinos também no Motoca, ou só no Modo Papai Noel (recomendado: só no Papai Noel, para não mudar a leitura do competitivo).
8. **D8 · Placar:** o Modo Papai Noel fica fora do placar mundial (recomendado), e as conquistas normais contam (G10).
9. **D9 · Sala:** com ou sem cenário natalino nesta edição (recomendado: sem; só os cosméticos aparecem).
10. **D10 · Lab:** confirmar o mecanismo de `lab.js` injetado e se o lab interno continua existindo depois do evento.
11. **D11 · Encerramento:** texto final da tela (proposta: "O Natal acabou, os presentes ficam") e se ela lista os itens ganhos.
12. **D12 · Aviso de progresso local:** se entra e onde.
13. **D13 · Corte de escopo se o prazo apertar:** o que pode ficar para uma segunda entrega dentro do evento (sugestão: EN/ES).
14. **D14 · Autorizações de execução:** cada uma explícita, na ordem: merge na `main` (G8), deploy no Pages (G8) e envio da 1.9.3 (G9).

---

## 13. Padrões reaproveitáveis (curto)

Isto não é uma engine. São só as práticas desta edição que valem copiar.

- **Evento como camada:** o desenho fica condicionado e a física e as regras não mudam. Teste de equivalência quadro a quadro com o evento ligado e desligado.
- **Recompensa como conquista com id por edição** (`n26_*`): concessão idempotente, grava no inventário na hora e não migra no fim.
- **Modo sazonal próprio**, fora do placar por construção (`gameMode` diferente de `'motoca'`).
- **Janela com fonte de tempo em camadas** (servidor, diferença guardada, aparelho) e decisão no começo da volta.
- **Kill switch remoto** no `versao.json`, sem apagar dados.
- **Ferramentas de laboratório fora do fonte público:** script injetado mais um teste que falha se sobrar algum resto.
- **Gates com evidência** em `relatorios/` e status da Play registrados como submetida, em análise, aprovada, publicada ou disponível.
