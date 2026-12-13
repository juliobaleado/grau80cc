# Natal no Pastel do Agenor: candidata `natal-cv1`, contrato e validação

Data: 12/12/2026. Candidata de validação: tag anotada **`natal-cv1`** → commit **`2959929`** (branch `natal`, que parte da `rc/12`, `aaa33e1`).

Restrições:

- Produção 1.9.2 congelada.
- Não feito, e não autorizado: merge, deploy público, AAB de produção e submissão à Play.
- O escopo visual está congelado: o acabamento estático foi aprovado pelo Chefe em 12/12.

Este documento:

- revisa o contrato inicial: o briefing, pelo P0 em `docs/natal/P0-diagnostico-2026-12-12.md`;
- registra a validação automatizada feita sem o celular;
- aponta o que falta para um pacote público.

**Nada do que está listado como "falta" foi implementado.** São só achados e opções para decisão.

---

## 1. Matriz do contrato

Legenda de status:

- **atendido**: cumpre o requisito.
- **parcial**: cumpre só uma parte.
- **não atendido**: não cumpre.
- **fora (decisão)**: fora do escopo por decisão registrada.
- **fora (lab)**: desligado de propósito no laboratório.
- **não verificado**: sem evidência ainda.

| # | Requisito (P0) | Status | Evidência |
|---|---|---|---|
| C01 | Só navegador, por endereço com "natal" (`?natal`, `/natal/`) | atendido (como laboratório) | script do `<head>` (`index.html:12-18`); `natal.cjs` "abrir em /natal/ liga o laboratório"; `natal-validacao.cjs` §3 |
| C02 | O app nunca entra no evento (`!NATIVE`) | atendido no código, sem teste em app | `index.html:15` (`Capacitor.isNativePlatform`) |
| C03 | Janela de datas (22–24/12 até 06/01, America/Sao_Paulo) | **não atendido** | não existe checagem de data no código |
| C04 | Desligamento de emergência `NATAL_OFF` | atendido | `index.html:13`; `natal-validacao.cjs` §6 "NATAL_OFF = true: /natal/ abre o jogo normal" |
| C05 | Depois do evento, `?natal` abre o jogo normal com a frase "O Natal acabou, mas os presentes ficam" | **não atendido** | não implementado |
| C06 | Ranking mundial separado: nenhum `grau_iniciar`/`grau_enviar` no Natal | atendido, por outro caminho (flag `NATAL` + rede externa cortada, em vez de `gameMode 'natal'`) | `index.html:2930`, `3148`; `natal.cjs` "fetch externo, WebSocket e RTCPeerConnection recusados" e "tela de fim não oferece envio"; `natal-validacao.cjs` "nenhuma requisição externa" |
| C07 | Recorde próprio do Natal, sem tocar no `grau80-best` | atendido (o recorde fica no prefixo isolado `grau80-natal:grau80-best`) | `natal-validacao.cjs` §4; `natal.cjs` "chaves fora do prefixo idênticas" |
| C08 | Nenhum dado novo vai ao servidor; analytics continua desligado | atendido | `natal.cjs` "nenhuma requisição externa durante o laboratório" |
| C09 | Lobby natalino com o Agenor de Papai Noel; neve, postes, prédios e calçada | atendido (arte aprovada) | galeria `relatorios/natal-lab/index.html` (rodadas 1 e 2, A01–A08) |
| C10 | Desafios decorados sem mudar hitbox, velocidade nem regra | atendido (aprovado em 12/12) | `relatorios/natal-lab/desafios-final/`; `natal.cjs` A12 por desafio (7 cenas × 1.100 quadros idênticos) |
| C11 | Física idêntica com o Natal ligado e desligado; decoração sem `Math.random` | atendido | `natal.cjs`, "equivalência quadro a quadro" (1.801 quadros, até 1.297 m) |
| C12 | Entrega automática em 100, 500 e a cada 500 m, uma por marco, com o grupo antes | atendido | `natal-validacao.cjs` §2: entregas em 100, 500 e 1.000 m numa volta natural; `natal.cjs` "marco cruzado vale uma entrega só" |
| C13 | Crianças e caramelos decorativos distinguíveis dos caramelos da perseguição | atendido (GA aprovado) | rodada 2 (A04, A06) |
| C14 | 8 conquistas com os nomes do briefing | atendido | `natal.cjs` "aba Natal com as 8 conquistas, nomes do briefing"; `natal-validacao.cjs` §4 |
| C15 | 6 recompensas desbloqueáveis | atendido | `natal-validacao.cjs` §4 (as 6 liberadas só com voltas de verdade) |
| C16 | Fantasia do Nóia: trava capacete, camisa, bermuda e mochila sem apagar as escolhas | atendido | `natal.cjs` "fantasia equipada…" e "tirar a fantasia devolve as escolhas" |
| C17 | Progressão acumulada | atendido. **Calibração a confirmar:** o Nóia ficou com 6.000 m somados; o P0 sugeria 10.000–15.000 m | `index.html:2634-2643`; `natal-validacao.cjs` §4 |
| C18 | Conquistas e cosméticos **permanentes, inclusive no jogo normal depois do evento** | **não atendido** | `natal-validacao.cjs` §6. Fora do Natal, as opções natalinas não existem e o progresso fica no prefixo isolado (veja a seção 3) |
| C19 | No app, opções natalinas escondidas | sem efeito hoje | as opções só existem com `NATAL` ligado |
| C20 | Conquistas antigas não contam no Modo Papai Noel (padrão do P0) | **divergente** (só por leitura do código, sem teste) | `checkAch`/`endAchs` rodam com `gameMode === 'motoca'`, e o Modo Papai Noel usa `motoca`. Elas contam, mas são gravadas só no armazenamento isolado, sem efeito no jogo normal |
| C21 | Multiplayer e chat sem mudança; cosméticos natalinos visíveis para os parceiros | fora (lab) | rede externa cortada e CSS que esconde sala, placar, loja e feedback (`index.html:68`, `natal.cjs` "sem multiplayer…") |
| C22 | Modo infantil (KID) coerente no Natal | não verificado | sem teste específico do KID com `?natal` |
| C23 | Onboarding e tutorial sem mudança | atendido | `natal-validacao.cjs` §1: idade, tour e demonstração, depois a primeira volta |
| C24 | i18n (PT, EN e ES) | **não atendido** | os textos natalinos não passam por `T()`; existem só em PT |
| C25 | Compartilhamento temático, áudio natalino | fora (decisão: escopo C e P0 item 13) | — |
| C26 | Progresso só no aparelho, sem prometer recuperação | parcial: o comportamento confere, mas não há aviso ao jogador | — |
| C27 | Chave por edição (`natal26`) | atendido | `grau80-natal-26`, ids `n26_*` |
| C28 | Base na `rc/12` | atendido | `merge-base` da `natal` com a `rc/12` = `aaa33e1` |
| C29 | Testes de referência da RC12 repetidos (531 checks) | parcial: 8 suítes de regressão (334 checks), além de natal.cjs (131) e natal-validacao.cjs (35); faltam as demais (multiplayer, offline, performance, versao…) | `relatorios/natal-lab/cv1/testes/` |
| C30 | Desempenho em aparelho real | pendente (manual no S23) | roteiro `relatorios/natal-lab/cv1/roteiro-s23.md` |
| C31 | Pacote público sem ferramentas de laboratório | **não atendido** | inventário na seção 4 |
| C32 | Atalho `/natal/` mínimo (redirect) | divergente: `natal/index.html` é uma cópia completa, gerada por `natal/gerar.cjs` | `node natal/gerar.cjs --conferir` |

---

## 2. Validação automatizada (sem celular)

### 2.1 Teste novo: `testes/natal-validacao.cjs` (35 ok, 0 falha)

Como o teste roda:

- relógio virtual e sorteio fixo;
- tela de 915×412;
- **sem** `?lab`, sem modo teste e sem atalho de distância ou de progresso;
- o robô só aperta acelerador e freio (`input.gas`/`input.brake`), com física real.

Resultados:

1. **Jogador novo do zero.** O armazenamento começa vazio. O portão de laboratório aparece. Depois vêm idade, tour, demonstração e, por fim, a primeira volta de verdade no Modo Papai Noel. Sem `?lab` não aparece painel, mas a faixa "LABORATÓRIO DE NATAL · NÃO É O JOGO OFICIAL" fica visível.
2. **Volta natural de 1.103,5 m.** Terminou com a frente encostando.
   - Todos os desafios apareceram: pipa, caramelos, gato, viatura (com balão), ROCAM, fuga, Uno e ladrões.
   - As entregas caíram nos marcos de 100, 500 e 1.000 m.
   - A volta somou 1.104 m e liberou as conquistas até "Trenó de Uma Roda" (Saco, Barriga e Motorizada Rudolph).
   - Nenhuma chave fora de `grau80-natal:` foi criada e não houve requisição externa.
   - O balão do motoca (corte de giro) não apareceu, porque o robô não corta o giro.
3. **Persistência.** Depois de recarregar, a progressão continua igual. Numa aba nova, por `/natal/`, o portão pede o código de novo e a progressão continua. A idade não é perguntada de novo.
4. **Progressão natural até 6.024 m somados**, em 5 voltas (1.104 · 1.404 · 1.404 · 1.404 · 710 m), com 14 entregas.
   - As 8 conquistas e as 6 recompensas foram liberadas.
   - O Caramelo Rudolph entrou ao fim da volta que chegou a 5.314 m e o Nóia aos 6.024 m. Os itens da 1.ª volta já tinham entrado nela.
5. **Compatibilidade.** 140 combinações de cosméticos natalinos foram desenhadas nos 7 modelos, em repouso e no grau, sem erro e sem desenho vazio. Nesta checagem o modo teste libera os modelos do jogo normal e nada é gravado.
6. **Ativação e desativação.**
   - Sem `?natal`, o jogo normal abre sem portão nem faixa.
   - `?natal=0` desliga.
   - Com `NATAL_OFF = true`, `/natal/` abre o jogo normal.
   - O progresso natalino continua guardado e volta quando o Natal é religado.
   - **Achado:** fora do Natal, os itens e as conquistas natalinas não aparecem, e o jogo normal pergunta a idade como se o jogador fosse novo.

### 2.2 Suítes existentes, rodadas sobre o código da candidata

Saídas completas em `relatorios/natal-lab/cv1/testes/`.

| Suíte | Resultado |
|---|---|
| `natal.cjs` | 131 ok, 0 falha |
| `seguranca` | 23 ok |
| `lobby` | 105 ok |
| `conquistas` | 28 ok |
| `marcas-compat` | 44 ok |
| `duro-perseguicao` | 9 ok |
| `onboarding` | 81 ok |
| `compartilhar` | 30 ok |
| `contraste` | 14 ok |
| `node natal/gerar.cjs --conferir` | em dia |

Desempenho medido pelo `natal.cjs`: mediana em ms por quadro, desligado → ligado, só JavaScript, 1280×720, sem GPU.

| Cena | ms por quadro |
|---|---|
| Saída | 0,4 → 0,4 |
| Entrega | 0,4 → 0,5 |
| Viatura | 0,6 → 0,8 |
| ROCAM | 0,7 → 0,9 |
| Uno | 0,5 → 0,7 |
| Ladrões | 0,5 → 1,1 |

Isso não substitui a medição no aparelho.

---

## 3. Isolamento × progresso real (comportamento atual, sem correção)

- Com o Natal ligado, o `localStorage` é trocado por um com prefixo (`grau80-natal:`). O jogo natalino nunca lê nem escreve uma chave do jogo normal.
- **Consequência para o jogador:**
  - entra no Natal como novo: refaz idade e tour;
  - não leva recorde, visual nem conquistas do jogo normal;
  - ao sair do Natal, o que ganhou não aparece no jogo normal.
- As opções natalinas (`LOOKS.*.opts.saco/noel/rudolph/noia`) e as conquistas `n26_*` só são criadas quando `NATAL` está ligado. Fora do Natal, elas não existem.
- O progresso natalino **não se perde** ao desligar o evento: continua no prefixo e volta ao religar.
- Esse comportamento contraria o C18, que pede que os presentes fiquem.

---

## 4. Inventário: exclusivo de laboratório × o que mudaria num pacote público

| Item | Onde | Num build público |
|---|---|---|
| Portão com código (FNV-1a `1a5fb273`) | `index.html:48-65` (script) e CSS `#natalGate` (`:70-76`) | remover |
| Faixa "LABORATÓRIO DE NATAL · NÃO É O JOGO OFICIAL" | `natalLobby` (`:6545`), CSS `#natalBadge` (`:77`) | remover |
| Painel `?natal&lab`: simular, zerar, modo teste, saltos para desafios | `GRAU_NATAL_LAB` (`:18`), `natalLabPanel`/`natalSim`/`natalZera`/`natalLabJump` (`:6559+`), `NLAB`/`NJUMP`/`NJ_NOME` (`:5339`, `:5419-5421`), CSS `#natalLab` (`:79-84`) | remover ou condicionar a um build interno |
| Marca "(simulado)" e selo `#natalSim` | `natalLobby`/`natalEnd` (`:6544-6556`), `NPROG.sim` | remover junto com o painel |
| `noindex,nofollow` e remoção do manifest | `:21-23` | decidir. Um evento público talvez queira ser indexável. |
| Rede externa cortada (`fetch`, `WebSocket`, `XHR`, `sendBeacon`, `RTCPeerConnection`) e CSS que esconde sala, placar, loja e feedback | `:36-47`, `:68` | decidir: manter isolado ou liberar multiplayer e feedback no evento |
| Armazenamento isolado (`grau80-natal:`) | `:24-35` | decidir (seção 3) |
| Comentários e textos "laboratório" no código | vários | revisar (só comentários) |
| `natal/servir.cjs` (servidor só de rede local) | `natal/` | fora do deploy |
| `natal/index.html` (cópia completa gerada) | `natal/gerar.cjs` | decidir: cópia ou redirect mínimo (P0) |
| Modo teste (`agenor`) e Modo Livre | já existem no jogo normal | sem mudança |

---

## 5. Decisões necessárias do Chefe (opções; nada implementado)

1. **Ativação pública.**
   - (a) `?natal` mais `/natal/` como redirect mínimo (proposta do P0).
   - (b) Natal automático para todo mundo no site durante a janela, com opção de sair.
   - (c) Só por link, sem divulgação.
   - Em qualquer opção, manter `!NATIVE` e `NATAL_OFF`.
2. **Período.**
   - Início: 22, 23 ou 24/12.
   - Fim: 06/01 ou estendido até 12/01.
   - Referência: relógio do aparelho em America/Sao_Paulo (o P0 aceita o risco de relógio adulterado).
3. **Depois do Natal.**
   - (a) Os itens e as conquistas ficam no jogo normal para sempre (exige ler ou migrar o prefixo isolado para `grau80-ach`/`grau80-look`, com as opções natalinas sempre criadas e travadas por `n26_*`).
   - (b) Os itens ficam guardados e só voltam na próxima edição.
   - (c) Só valem durante o evento.
   - Também falta decidir a frase do Agenor quando `?natal` for aberto depois da janela.
4. **Isolamento × integração.**
   - (a) Manter isolado: risco zero ao progresso real, mas o jogador começa do zero.
   - (b) Integrar: o Natal usa o armazenamento real com chaves e recorde próprios do Natal.
   - (c) Híbrido: compartilha idade, nome, tutorial e visual; isola recorde e progresso do evento; ao fim, copia conquistas e itens para o real.
5. **Ferramentas de laboratório.**
   - Confirmar a remoção do portão, da faixa, do painel, do "simulado" e do `servir.cjs` no pacote público.
   - Decidir se fica um build interno com `?lab`.
6. **Multiplayer, placar da sala, feedback e doação durante o evento:** continuam desligados (como no laboratório) ou religados.
7. **Idiomas:** traduzir os textos natalinos para EN e ES, ou lançar só em PT.
8. **Conquistas antigas no Modo Papai Noel:** contam (hoje contam, só no isolado) ou não contam.
9. **Calibração.**
   - Hoje o Nóia está em 6.000 m somados; o P0 sugeria 10.000–15.000 m.
   - Referência medida: o robô fez 6.000 m em 5 voltas de ~1.400 m. Com a mediana do placar (222 m), seriam cerca de 27 voltas.
10. **Modo infantil:** validar o KID com `?natal` antes de publicar.
11. **Integração com `main`/`rc/12` e produção 1.9.2:** quando e como. Produção continua congelada até autorização.
