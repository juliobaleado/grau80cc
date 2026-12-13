# Natal no Pastel do Agenor: plano de entrega do evento (2026), revisão 2

- **Data:** 13/12/2026.
- **Tipo:** **só planejamento.** Nada foi implementado e nenhum código do jogo mudou.
- **Base:** a candidata `natal-cv1` (`2959929`) fica congelada até a validação física no S23.
- **Produção:** 1.9.2 (versionCode 12) congelada e em análise na Play desde 12/12.
- **Proibido sem autorização expressa:** merge, deploy, AAB, Play e mudanças no Supabase de produção.
- **Revisão 1:** commit `0f3779a`, mantida no histórico da branch.

**O que mudou da revisão 1 para a 2** (decisões do Chefe de 13/12):

- O Natal **não é um terceiro modo**. É uma **temporada**: uma camada visual e de conteúdo sobre o jogo que já existe.
- O placar mundial e as conquistas normais continuam valendo.
- A ambientação natalina também aparece no multiplayer.
- **Hora do servidor**, com cache e funcionamento offline. O evento não depende só do relógio do aparelho.
- **Período:** início entre 20 e 22/12, depois de alguns dias de funcionamento normal da 1.9.2. Fim em 06/01.
- **Texto aprovado da tela de encerramento:** "O Natal acabou, os presentes ficam".
- **Tradução EN/ES faz parte da entrega.** Um adiamento só com aprovação separada.
- **Duas iniciativas saíram deste plano:**
  - o aviso de atualização do app (`C:\web\curtts\relatorios\atualizacao-app\plano.md`);
  - o Cloud Profile (`C:\web\curtts\relatorios\cloud-profile\descoberta.md`).

  Nenhuma das duas entra no Natal, além do que está dito na seção 7.

**Fontes:**

- `docs/natal/P0-diagnostico-2026-12-12.md`;
- `docs/natal/cv1-contrato-e-validacao.md`, com os 32 requisitos C01–C32;
- as decisões do Chefe de 13/12;
- o código da `natal` (`2959929`) e da `origin/main` (`5c6a900`). As linhas citadas são do `index.html` da `natal`.

**Estado verificado em 13/12:**

| Item | Valor |
|---|---|
| `origin/main` | `5c6a900`: o lançamento 1.9.2 mais a correção de contraste dos seletores, publicada só no site |
| `lancamento/1.9.2` | `e0854d6`: o que foi para a Play |
| `natal` | `0f3779a` (revisão 1 do plano); jogo idêntico a `2959929` |
| `versao.json` publicado | `{ "minimo": 5, "atual": 12, "teste": false }` |
| Plugins nativos do app | `@capacitor/*` 8 e `@capgo/native-purchases`; **não há** plugin de atualização |

---

## 0. Decisões do Chefe sobre N1–N11 (13/12, depois da revisão 2)

A direção técnica e funcional está aprovada. **A implementação depende de dois gates:** o teste físico no S23 e a confirmação do fechamento do G1 pelo Chefe.

| # | Decisão |
|---|---|
| N1 | `?natal` não ativa a temporada no público; `/natal/` pode redirecionar para o jogo. |
| N2 | Início preferido em **20/12**, com 21 ou 22/12 como alternativas. Pelo menos **3 dias completos** de estabilidade depois de a 1.9.2 estar publicada e verificada, sem incidente crítico aberto. Se preciso, adiar. |
| N3 | O evento pode começar no site independentemente do app. |
| N4 | F4.0 aprovada. Se for preciso uma RPC no Supabase, apresentar antes o SQL, as permissões, o impacto, os testes e a reversão. |
| N5 | Sem referência confiável de horário, a temporada não liga e o jogo normal continua. **Testes adicionais:** relógio alterado à mão, aparelho reiniciado, cache vencido e servidor indisponível. |
| N6 | Entregas e progressão sazonal **só no Motoca**; ambientação em todos os modos. |
| N7 | Tela de encerramento com "O Natal acabou, os presentes ficam" e a lista dos itens ganhos. |
| N8 | Uma informação **discreta** sobre o armazenamento local, nas configurações ou no perfil. Sem aviso recorrente e sem prometer sincronização. |
| N9 | O aviso de atualização vai **na mesma release do Natal**, sem release intermediária. |
| N10 | Autorização individual para merge, deploy, envio à Play, mudança na configuração pública e mudança no Supabase. |
| N11 | O laboratório continua como ferramenta interna, nunca no pacote público. |

**Sobre o aviso de atualização:**

- A API oficial da Play está aprovada em conceito.
- Antes de instalar o plugin, apresentar: nome e versão, compatibilidade com o Capacitor 8, manutenção, dependências e permissões, impacto no pacote, testes e alternativa se falhar.
- O aviso não obrigatório é dispensável e nunca aparece durante uma partida.
- **Não subir o `minimo` artificialmente** para empurrar a atualização natalina. A recomendação U5 do plano do aviso fica **revogada**.

**Critérios complementares:**

- O kill switch desliga a temporada, não os itens.
- Nenhum rollback apaga progresso ou direito a recompensa.
- Validar a sala mista e o modo infantil.
- Preservar as compras e o fluxo `syncOwned`.
- Manter os 3 idiomas.
- Preservar a baseline pública e as correções de contraste posteriores à RC12.

**Estimativa atualizada com o aviso de atualização embutido: 30–44 h.** São as 22–32 h do Natal (seção 1.1) mais 8–12 h do aviso:

| Bloco do aviso | Horas |
|---|---|
| Avaliação do plugin | 1–2 |
| Integração nativa e build | 2–3 |
| Interface, dispensa e frequência | 2–3 |
| Testes simulados e no S23 | 3–4 |

**Prioridade nova (13/12):** o Chefe pediu para avaliar uma atualização estrutural com o Cloud Profile antes da ativação do Natal, com o Natal embutido e desligado. Essa avaliação está no plano consolidado de execução (em preparação). Este plano do Natal continua válido como o bloco "temporada" daquele plano.

---

## 1. Conceito: temporada, não modo

Durante o evento:

| Aspecto | Comportamento |
|---|---|
| **Modo Motoca** | Assume a identidade visual do Modo Papai Noel. Internamente continua sendo `gameMode 'motoca'`: mesmo modo, mesmo recorde (`grau80-best`), mesmo envio ao placar mundial. |
| **Modo Livre** | Ganha a ambientação natalina (cenário e lobby). Não tem desafios, como hoje. |
| **Multiplayer (sala)** | Ganha a ambientação natalina e os desafios decorados para quem tem o código novo. Quem está numa versão antiga vê o cenário normal na mesma sala. |
| **Física, hitboxes e regras** | Idênticas. A decoração é só desenho, e o teste de equivalência fica obrigatório. |
| **Placar mundial** | Continua o mesmo, sem ranking sazonal. |
| **Conquistas normais** | Continuam contando, com os critérios originais. |
| **Entregas, conquistas `n26_*` e recompensas** | Complementam o jogo. São gravadas no inventário permanente na hora em que são ganhas. |
| **Botões de modo** | Nenhum botão novo. |

Ao encerrar, a identidade visual original volta, e todas as recompensas ganhas continuam na garagem.

### 1.1 Isso simplifica a integração?

**Sim.** A `natal-cv1` já implementa o Natal como **o próprio Motoca com uma flag**:

- `modeLabel` só troca o nome (`index.html:1951`);
- a soma natalina é contada em `gameMode === 'motoca'` (`:2789`);
- as entregas também (`:5396`).

O que a revisão 1 previa e **deixa de ser necessário**:

- criar `gameMode 'natal'`, um terceiro botão e as regras de modo próprio em lobby, tutorial, conquistas e fim de volta;
- manter um recorde separado (`grau80-natal-best`).

O que passa a ser necessário:

1. **Destravar o placar:** retirar os três bloqueios `NATAL` do laboratório (`askTicket` `:2905`, `loadBoard` `:2933`, `canSend` `:3148`) e o CSS `.natal` que esconde placar, multiplayer, saguão, feedback e doação.
2. **Ambientação no Livre e na sala:** conferir se o cenário e os desafios decorados desenham certo na sala. No laboratório a sala estava escondida, então isso **nunca foi exercitado**.
3. **Equivalência das hitboxes com o placar ligado:** o teste de física idêntica passa a proteger um ranking real.

**Estimativa revisada: 22–32 h**, contra 30–45 h na revisão 1:

| Bloco | Horas |
|---|---|
| Perfil único, placar e remoção do isolamento | 3–5 |
| Ambientação no Livre e na sala, com teste de sala mista | 3–5 |
| Período, hora do servidor, cache, kill switch e tela de fim | 6–9 |
| i18n EN/ES | 4–6 |
| Extração do laboratório e teste do pacote público | 3–4 |
| Regressões, modo infantil e evidências | 3–5 |

O período ficou maior que na revisão 1, porque agora exige hora do servidor com cache.

---

## 2. Perfil e persistência

| Tema | Plano |
|---|---|
| **Perfil** | Sem armazenamento isolado: o shim `grau80-natal:` sai do build público. O Natal usa o perfil normal de cada ambiente, com idade, nome, garagem, inventário, conquistas, compras e preferências. **Sem onboarding, idade ou criação de jogador repetidos.** |
| **Chaves do evento** | `grau80-natal-26` guarda `{acum, melhor, voltas, entregas}`. As conquistas `n26_*` vão no `grau80-ach`/`grau80-ach-data` de sempre. O visual equipado fica em `grau80-look`. **Não existe mais recorde natalino próprio.** |
| **Concessão** | Idempotente: `unlockW(id)` ignora um id já liberado. A recompensa entra no inventário na hora. Não há migração no fim. |
| **Item permanente** | As opções natalinas ficam **sempre declaradas** na garagem, travadas pelas conquistas `n26_*`. O desenho depende do item equipado, não do evento ativo. |
| **Compras e dados existentes** | Nada é reescrito ou apagado. Os pastéis da Google Play continuam no fluxo atual (`syncOwned`). Um teste semeia um perfil real (recorde, conquistas, look, pastel, testador, idade) e confere que tudo continua igual depois de abrir com o Natal ligado e desligado. |
| **Dados do laboratório** | O laboratório roda em outra origem (`http://IP:8780`), então o site nunca enxerga esse `localStorage`. Mesmo assim, o build público **não lê nem migra** chaves `grau80-natal:` nem o `NPROG.sim`. Um teste confere isso. |
| **Offline** | A progressão e a concessão são locais. Só a ativação depende do tempo (seção 4). |
| **Limite conhecido** | O progresso continua por instalação até o Cloud Profile existir. As chaves ficam simples e documentadas, para que a futura migração para a conta leve tudo. O aviso de progresso local é a decisão N8. |

---

## 3. Placar, multiplayer, modo infantil e rede

- **Placar mundial:** a volta do Motoca natalino entra no placar normal, com o mesmo bilhete (`grau_iniciar`/`grau_enviar`) e as mesmas validações do servidor.
  - Quem joga no app 1.9.2, sem Natal, e quem joga no site com Natal disputam o mesmo placar. Como a física e as hitboxes são idênticas, isso é aceitável.
  - O Chefe aceitou que a decoração pode deixar o grau mais difícil de ler.
- **Soma do Nóia e entregas:** continuam contando **só no Motoca**, como na cv1 e fora do modo teste. A sala e o Livre têm só a ambientação. Ampliar isso seria escopo novo (decisão N6).
- **Multiplayer:** sem mudança de protocolo.
  - Os cosméticos natalinos vão no `look`. Um cliente antigo recebe ids desconhecidos e mostra o padrão (`lookOf`).
  - O cenário é desenhado por cada aparelho. Numa sala mista, cada um vê o próprio cenário, e os obstáculos são os mesmos.
  - **Teste obrigatório** (F6): sala com um cliente 1.9.2 e um cliente novo, com o Natal ligado.
- **Modo infantil (KID): validação obrigatória** (F6), com o Natal ligado.
  - Continuam ocultos: chat, voz, nome, placar e doação.
  - Os textos do evento devem ser adequados para crianças.
  - A idade não é perguntada de novo.
- **Feedback e doação:** voltam a funcionar, porque o Natal deixa de cortar a rede.
  - A política de privacidade só muda se a hora vier de uma RPC nova. Mesmo assim nenhum dado do jogador é enviado (seção 4).

---

## 4. Controle do período

### 4.1 Configuração no servidor

Um bloco novo no `versao.json`, publicado pelo GitHub Pages, que é controlado pela Curtts:

```json
"temporada": {
  "id": "natal26",
  "inicio": "2026-12-22T00:00:00-03:00",
  "fim": "2027-01-06T23:59:59-03:00",
  "ativo": true
}
```

- **Mudar a data de início** (20, 21 ou 22/12) ou estender o fim é só editar o JSON, sem deploy de código.
- **A 1.9.2 é compatível:** ela só lê `teste` e `minimo` (`:3074`, `:3078`), então campos novos são ignorados.
- **Hoje o site não lê o `versao.json`; só o app lê.** O build público passa a ler nos dois.

### 4.2 Fonte de horário, em camadas

| Ordem | Fonte | Onde | Custo |
|---|---|---|---|
| 1 | Cabeçalho HTTP `Date` da resposta do `versao.json` | Site (mesma origem, legível) | Nenhum |
| 2 | Cabeçalho `Date` de uma leitura já existente do Supabase (o GET do placar) | App, **se** o Supabase expuser o `Date` no CORS | Nenhum. Verificar na **F4.0** com uma leitura comum, sem mudar nada. |
| 3 | RPC só de leitura `grau_agora()`, que devolve `now()` | App, se a camada 2 não for legível | **Mudança no Supabase de produção:** só com aprovação prévia, mostrando o SQL exato (decisão N4). |
| — | Relógio do aparelho | Nunca sozinho | Serve só para medir o tempo passado desde a última leitura válida. |

### 4.3 Cache e regras

**O cache.** A chave `grau80-temporada` guarda:

- a última configuração válida;
- a **diferença** `servidor − aparelho`;
- a data da leitura.

**Regras de ativação:**

- O evento está ativo quando valem as três condições: `temporada.ativo === true`, `inicio ≤ agora_estimada ≤ fim` e `agora_estimada = relógio do aparelho + diferença guardada`.
- **Sem nenhuma leitura de servidor bem-sucedida desde a instalação, o evento não liga.** O evento não depende só do relógio do aparelho (decisão N5).
- **A diferença guardada vale por até 7 dias sem nova leitura.** Depois disso, conta como "sem leitura válida" e o evento desliga até a próxima leitura. Desligar é sempre seguro, porque não apaga nada.

**Situações:**

| Situação | O que acontece |
|---|---|
| **Offline** | Usa a configuração em cache e a diferença guardada. O jogo nunca espera rede. |
| **Servidor indisponível** | Pedido com tempo limite de 4 s, em segundo plano. Se falhar, usa o cache. Sem cache, o jogo normal. Nunca bloqueia nem mostra erro. |
| **Ativação e encerramento programados** | Decorrem das datas: ninguém precisa publicar nada à meia-noite. |
| **Desativação emergencial** | `"ativo": false`. Vale na próxima abertura ou na próxima volta de quem estiver online. Quem está offline com cache para no `fim` do cache, no máximo. A constante `NATAL_OFF` continua como desligamento por deploy. |
| **Recompensas** | Desligar nunca apaga recompensa: sai só a ambientação. Os itens equipados continuam. |

**Decisão por volta:** o estado é decidido ao abrir o lobby e no começo de cada volta. Uma volta começada antes do fim vale inteira.

**Tela de encerramento:**

- Aparece uma vez, na primeira abertura depois do fim, com o texto aprovado: "O Natal acabou, os presentes ficam".
- Lista os itens ganhos (N7). Fica marcada como vista em `grau80-natal-26.fim`.

---

## 5. Exclusão verificável das ferramentas de laboratório

Mecanismo da revisão 1, sem mudança:

1. Tirar do `index.html` público:
   - o portão e a faixa "LABORATÓRIO";
   - o painel `?lab` (`natalSim`, `natalZera`, `natalLabJump`, `NLAB`, `NJUMP`, `NJ_NOME`);
   - o selo "simulado";
   - o `noindex`;
   - o corte de rede;
   - o shim de armazenamento.
2. Mover tudo para `natal/lab.js`, injetado **só** pelo `natal/servir.cjs` na rede local.
3. Criar o teste `testes/natal-publico.cjs`. Ele falha se houver qualquer resto no pacote público, e também abre o público com `?natal&lab` e confere que nada aparece.
4. O pacote publicado no Pages e o `www/` do app **não levam** `natal/lab.js` nem `servir.cjs`. O teste confere a lista de arquivos.

`?natal` no público não tem efeito especial: o evento é decidido só pela temporada (N1).

---

## 6. Tradução

- Cerca de 80 textos natalinos passam pelo `T()`, em pt, en e es, incluindo a tela de encerramento e os nomes das conquistas.
- **É objetivo da entrega.** Se o prazo apertar, o adiamento de EN/ES só acontece com aprovação separada do Chefe.

---

## 7. Releases do app e o Natal

O app empacota o `index.html`. Por isso, o Natal só chega ao app numa versão nova que passe pela revisão do Google. Os números das versões ficam em aberto; nesta seção, "R-A" é a release do aviso de atualização e "R-N" é a release do Natal.

**Regras fixas:**

- O `versionCode` sobe de 1 em 1 a partir do 12. O `APP_BUILD` do `index.html` é igual ao `versionCode` (`testes/versao.cjs`).
- **Nunca enviar uma release enquanto outra estiver em análise na produção**, porque a nova substitui a que está na fila.
- A primeira release possível só é enviada **depois de a 1.9.2 ser aprovada e de o checklist pós-aprovação fechar**.
- A R-N vai **adormecida**: o código está no app, e a temporada no `versao.json` decide quando liga. Assim ela pode ser enviada dias antes do início, e site e app ligam juntos.
- **Os jogadores da 1.9.2** só recebem algum aviso pela barra antiga (`minimo > 12`). Ela não é dispensável e não confere se a versão está disponível para aquele jogador. Só subir o `minimo` quando a versão nova estiver 100% disponível e verificada. O plano do aviso detalha isso.

**Sequência.** O plano do aviso tem a análise completa. O resumo:

- **Sequência 1:** 1.9.2 → R-A (13) → R-N (14). Só cabe se a 1.9.2 e a R-A forem aprovadas rápido.
- **Sequência 2 (recomendada se o calendário apertar):** 1.9.2 → **R-N com o aviso embutido** (13). Uma revisão só.
- A escolha é a decisão N9, tomada num gate datado: se a R-A não estiver aprovada até 17/12, o aviso vai embutido na R-N.

---

## 8. Fases, gates e critérios de aceite

Cada gate fecha com evidência em `C:\web\curtts\relatorios\natal-lab\<fase>\` e, quando indicado, com o aceite registrado do Chefe.

| Fase | Contrato | Gate | Testes e evidências | Critério de aceite |
|---|---|---|---|---|
| **F0 · Validação física da cv1** | `cv1/roteiro-s23.md` | **G0-S23** (Chefe) | Checklist preenchida | Sem defeito bloqueante. Defeito concreto vira correção pontual. |
| **F1 · Contrato P1** | Esta revisão mais as decisões N1–N11 | **G1** (Chefe assina) | `docs/natal/P1-contrato.md` | Decisões respondidas; escopo fechado. |
| **F2 · Base pública e extração do lab** | Branch `natal-publico` a partir da `origin/main`, com o código da `natal` trazido por merge | **G2** | `natal-publico.cjs`; `contraste.cjs`; `versao.cjs` | Nenhum resto de lab no público; lab local funcionando com o `lab.js`. |
| **F3 · Temporada sobre o jogo** | Seções 1–3: sem shim; placar destravado; Motoca com identidade Papai Noel; Livre e sala ambientados; itens sempre declarados | **G3** | Perfil real semeado; concessão; lab ignorado; **equivalência de física e hitboxes** com o evento ligado e desligado; placar recebendo a volta natalina (com o Supabase simulado no teste); regressões `conquistas`, `onboarding`, `lobby`, `marcas-compat`, `duro-perseguicao` | Sem onboarding repetido. Dados e compras intactos. Recompensa na hora e uma vez. Item usável fora do evento. Física idêntica. |
| **F4 · Período** | Seção 4. A **F4.0** verifica a camada 2 (leitura comum, sem mudar o Supabase) | **G4** (mais **N4**, se precisar de RPC) | Relógio virtual: antes, durante, depois, offline com e sem cache, cache vencido, servidor fora, volta que atravessa o fim, kill switch, tela de fim | Liga e desliga pelas datas da configuração. Não liga sem leitura de servidor. Nunca bloqueia o jogo. Kill switch não apaga nada. |
| **F5 · Textos pt/en/es** | Seção 6 | **G5** (Chefe revisa) | Teste de i18n; capturas nos 3 idiomas | Os 3 idiomas completos. |
| **F6 · Sala mista e modo infantil** | Seção 3 | **G6** | `multiplayer.cjs`, `offline.cjs`, `seguranca.cjs`; sala mista 1.9.2 × novo; KID com o Natal ligado | O cliente antigo vê o padrão sem erro. KID sem chat, voz, nome, placar e doação. Feedback e doação funcionam. |
| **F7 · Validação integral** | Tag `natal-pub1` | **G7** (Chefe, com o S23) | Todas as suítes, desempenho e roteiro S23 do público | Tudo verde; S23 aceito. |
| **F8 · Site** | Merge `natal-publico` → `main`; Pages | **G8** (autorização expressa) | Conferência pós-deploy: sem evento antes do início; com a configuração de teste, liga | Publicado adormecido; liga na data da temporada. |
| **F9 · App (R-N)** | Seção 7; depois de a 1.9.2 ser aprovada e verificada | **G9** (autorização expressa) | `versao.cjs`; AAB; S23 com a build assinada | Status registrado como submetida, em análise, aprovada, publicada ou disponível. |
| **F10 · Encerramento** | 06/01 23:59 | **G10** | Conferência em 07/01 | Evento desligado; recompensas visíveis; tela de fim vista uma vez. |

**Rollback:**

- **Site e app:** `"ativo": false` no `versao.json`, sem deploy de código. No site, se preciso, reverter o merge.
- **App:** uma versão distribuída não pode ser despublicada. Por isso a R-N vai adormecida e controlada pela configuração.

---

## 9. Cronograma

Hoje é 13/12. "A" é o dia em que a 1.9.2 é aprovada e verificada.

| Data | Etapa | Depende de |
|---|---|---|
| 13–14/12 | F0 no S23; esta revisão; decisões N1–N11 | Chefe |
| 15–18/12 | F2–F6 (22–32 h) | G1 até 15/12 |
| A + 1 a 2 dias | Envio da primeira release do app (sequência 1 ou 2) | 1.9.2 aprovada; G9 |
| 18–19/12 | F7, validação integral e S23 | Chefe |
| 19–20/12 | F8, site publicado adormecido | G8 |
| **20, 21 ou 22/12** | Início da temporada (data no `versao.json`) | **Regra de estabilidade (N2)** |
| 06/01/2027 23:59 | Fim | — |

**Regra de estabilidade proposta (N2):**

- A temporada só começa **3 dias ou mais depois de a 1.9.2 estar disponível publicamente e verificada**, e sem incidente crítico aberto.
- Se A cair até 17/12, o início pode ser 20/12.
- Se A atrasar, o início desliza com ele.

**Site sem o app (N3):** se a R-N não estiver aprovada na data de início, recomendo começar no site e ligar o app quando ele chegar, já que a temporada é a mesma configuração.

**Viabilidade honesta:**

- **Site:** viável entre 20 e 22/12 se o G1 fechar até 15/12.
- **App no mesmo dia:** depende de duas revisões do Google, a da 1.9.2 e a da R-N, num fim de ano. É possível na sequência 2, se a 1.9.2 for aprovada até cerca de 16/12; não dá para garantir.

---

## 10. Riscos

| # | Risco | Mitigação |
|---|---|---|
| R1 | Prazo do site | Escopo fechado no G1; estimativa menor sem o terceiro modo |
| R2 | Revisões do Google | Site independente; R-N adormecida; nunca duas releases na fila |
| R3 | Hora do servidor ilegível no app | F4.0; RPC só com aprovação (N4) |
| R4 | Decoração mudando a leitura do placar | Equivalência de hitboxes obrigatória; aceite do Chefe |
| R5 | Sobra de lab no público | `natal-publico.cjs` no G2 e no G7 |
| R6 | Sala mista | Teste dedicado; sem mudança de protocolo |
| R7 | Modo infantil | Teste KID obrigatório |
| R8 | Desempenho com a sala ambientada | S23 em F7, com sala |
| R9 | Perda de progresso por troca de aparelho | Limite conhecido até o Cloud Profile; chaves preparadas para migração |
| R10 | Barra antiga da 1.9.2 incomodando durante a corrida | Verificar no S23 antes de subir o `minimo`; plano do aviso |

---

## 11. Matriz consolidada: requisitos do contrato × revisão 2

| # | Requisito | Status na cv1 | Como a revisão 2 resolve (fase) | Mudou? |
|---|---|---|---|---|
| C01 | Endereço com "natal" | atendido (laboratório) | substituído pela temporada no `versao.json`; `?natal` sem efeito no público (F4, F5) | **sim**, N1 |
| C02 | O app não entra | atendido no código | a R-N entra; a 1.9.2 nunca (F9) | sim |
| C03 | Janela de datas | não atendido | configuração no servidor, hora em camadas e cache (F4) | sim, N2 e N4 |
| C04 | `NATAL_OFF` | atendido | mantido, mais o `ativo: false` remoto (F4) | — |
| C05 | Tela pós-evento | não atendido | texto aprovado, uma vez (F4) | — |
| C06 | Placar separado | atendido (bloqueado) | **revogado pelo Chefe:** o Motoca natalino vai ao placar normal (F3) | **sim** |
| C07 | Recorde próprio | atendido (isolado) | **revogado:** usa o recorde normal do Motoca (F3) | **sim** |
| C08 | Sem dado novo ao servidor | atendido | mantido: a volta vai ao placar como hoje e a leitura de hora não envia dado do jogador (F3, F4) | — |
| C09 | Lobby e cenário | atendido | em todos os modos durante a temporada (F3) | sim |
| C10 | Desafios decorados | atendido | no Motoca e na sala; hitboxes idênticas (F3, F6) | sim |
| C11 | Física idêntica | atendido | obrigatório; protege o placar (F3, F7) | — |
| C12 | Entregas | atendido | só no Motoca (F3) | N6 |
| C13 | Crianças e caramelos distintos | atendido | sem mudança | — |
| C14 | 8 conquistas | atendido | no `grau80-ach` real (F3), traduzidas (F5) | — |
| C15 | 6 recompensas | atendido | inventário permanente na hora (F3) | — |
| C16 | Fantasia trava e restaura | atendido | mantido (F3) | — |
| C17 | Nóia em 6.000 m | atendido | **mantido em 6.000 m** | — |
| C18 | Permanente no jogo normal | não atendido | opções sempre declaradas; desenho por item equipado (F3) | — |
| C19 | Opções escondidas no app | sem efeito | a R-N mostra as ganhas; a 1.9.2 não tem as opções | sim |
| C20 | Conquistas antigas | divergente | contam pelos critérios originais, no perfil real (F3) | — |
| C21 | Multiplayer e chat | fora no lab | restaurados **com ambientação**; sala mista testada (F6) | sim |
| C22 | Modo infantil | não verificado | **validação obrigatória** (F6) | — |
| C23 | Onboarding e tutorial | atendido | nunca repetido para quem tem perfil (F3) | — |
| C24 | i18n | não atendido | **objetivo da entrega** (F5); adiar só com aprovação | — |
| C25 | Compartilhamento e áudio temáticos | fora (decisão) | continua fora (sem ampliar a arte) | — |
| C26 | Aviso de progresso local | parcial | decisão N8 | N8 |
| C27 | Chave por edição | atendido | `grau80-natal-26`, `n26_*`, `natal26` | — |
| C28 | Base `rc/12` | atendido | nova base: `origin/main` (F2) | sim |
| C29 | Testes de referência | parcial | todas as suítes no G7 | — |
| C30 | Desempenho em aparelho | pendente | S23 em F0 e F7, agora com sala | — |
| C31 | Sem lab no público | não atendido | `lab.js` injetado mais `natal-publico.cjs` (F2) | — |
| C32 | `/natal/` mínimo | divergente | redirect mínimo, ou nada, no Pages (F8) | N1 |

---

## 12. Decisões que ainda dependem do Chefe

1. **N1 · `?natal` e `/natal/` no público:** recomendo que `?natal` não tenha efeito e que `/natal/` seja só um redirect para o jogo.
2. **N2 · Data de início e regra de estabilidade:** 20, 21 ou 22/12. A regra proposta é começar 3 dias ou mais depois de a 1.9.2 estar pública e verificada, sem incidente crítico aberto.
3. **N3 · Site antes do app:** se a R-N não estiver aprovada no início, começar no site mesmo assim (recomendado).
4. **N4 · RPC `grau_agora()` no Supabase:** só se a F4.0 mostrar que a camada 2 não é legível no app. Pedirei a aprovação com o SQL exato.
5. **N5 · Sem nenhuma leitura de servidor, o evento não liga** (recomendado), ou o relógio do aparelho como último recurso.
6. **N6 · Soma do Nóia e entregas só no Motoca**, como na cv1 (recomendado), ou também na sala.
7. **N7 · A tela de encerramento lista os itens ganhos** (recomendado).
8. **N8 · Aviso de progresso local:** recomendo **não** mostrar. O Cloud Profile vai migrar o progresso local, e as chaves já ficam preparadas para isso.
9. **N9 · Sequência de releases:** R-A antes da R-N, ou o aviso embutido na R-N. O gate é 17/12.
10. **N10 · Autorizações explícitas, uma a uma:** merge na `main`, deploy no Pages, envio de cada release à Play, edições do `versao.json` em produção e qualquer mudança no Supabase.
11. **N11 · Laboratório depois do evento:** continua existindo só na rede local, ou é arquivado.

---

## 13. Padrões reaproveitáveis (curto)

Isto não é uma engine genérica de temporadas, só as práticas que valem repetir.

- **A temporada é uma camada:**
  - o desenho fica condicionado e a física, as hitboxes e as regras não mudam;
  - o teste de equivalência é obrigatório, porque o placar continua ligado.
- **A recompensa é uma conquista com id por edição:** concessão idempotente, gravada no inventário na hora.
- **A configuração mora no servidor** (`versao.json`). A hora vem do servidor, em camadas, com cache, e o evento é decidido no começo da volta.
- **Kill switch remoto** sem apagar dados.
- **Release do app adormecida:** o código vai antes e a configuração liga depois.
- **Ferramentas de laboratório fora do fonte público**, com um teste que falha se sobrar algum resto.
