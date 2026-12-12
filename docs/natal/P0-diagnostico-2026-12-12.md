# Grau 80cc · Natal no Pastel do Agenor (Modo Papai Noel) · P0: diagnóstico e planejamento

Data: 12/12/2026. Tipo: **somente leitura**. Neste P0 não foi alterado nenhum arquivo do produto, não foi criada branch, não houve commit, push, migration nem deploy.

Autorização: o responsável autorizou o P0 em 12/12. **O gate G0 não está confirmado.** Hoje:

- a Google Play ainda analisa o pedido de produção, enviado em 11/12 às 15:22;
- a versão final não foi validada no S23;
- a RC12 está assinada mas não foi enviada.

Fontes do diagnóstico:

- o briefing "Natal no Pastel do Agenor — Modo Papai Noel", colado pelo responsável;
- o `index.html` da branch `rc/12` (commit `aaa33e1`, 6.886 linhas), comparado com o da `main` (`fb721c4`);
- uma leitura pública do placar: a mesma consulta anônima que o jogo faz, só com a coluna `metros` e sem nomes.

As citações `index.html:N` usam a numeração da `rc/12`. Na `main` o arquivo tem 2 linhas a menos depois da linha 800.

---

## 1. Entendimento do propósito

O objetivo é uma **camada sazonal sobre o jogo existente**:

- **Muda:** o mundo (lobby, cenário e aparência dos desafios).
- **Não muda:** a jogabilidade (física, controles, desafios e distância).
- **Fica:** as memórias, isto é, conquistas e cosméticos permanentes.

O Modo Papai Noel é o Modo Motoca com um saco de presentes. Em marcos de distância há uma entrega automática, só visual, para crianças e caramelos na calçada. A progressão por metros libera 8 conquistas e 6 cosméticos.

Pedido adicional do responsável: o Natal sai **só na versão de navegador** (GitHub Pages da `main`), acessada por um endereço com "natal". **Não vai para o APK.**

---

## 2. Baseline preliminar

| Item | Estado verificado |
|---|---|
| Versão pública no navegador | `main` em `fb721c4`. O `index.html` é o da 1.9.1 (`APP_BUILD = 9`) e não esconde o feedback no modo infantil. |
| Versão na Play | 1.9.1 (versionCode 11), ativa no teste fechado desde 28/11, com produção em análise. A RC12 (1.9.2, vc 12) está assinada e não foi enviada. |
| Diferença `main` × `rc/12` no `index.html` | 4 linhas: o CSS e o `if (KID) return` do feedback no modo infantil (`index.html:801-802` e `5769`), e `APP_BUILD` 9 → 12 (`index.html:2964`). |
| Working tree | `rc/12` sem alterações pendentes. |
| Arquitetura | Um único `index.html` com canvas 2D. **Nenhum sprite em imagem no jogo:** pessoas, veículos, cachorros e cenário são desenhados por código (`drawBike`, `drawDog`, `drawCar`…). As imagens em `img/` (webp) são só da interface. |
| Laço | Física em passo fixo de 1/120 s (`index.html:6850`, `tick` em `6852`). `step(h)` em `3130` chama `stepPack`, `stepLaw` e `stepKite` em `3258-3260`. `render()` em `3553`. |
| Física e colisões | São **lógicas, por posição** (`x`, `wDist`, `gap`) em `stepPack` (`3286`), `stepLaw` (`3332`) e `stepKite` (`3477`). O formato do desenho não influencia nenhuma colisão. |
| Desafios | Até 1.000 m a sequência é fixa (`fresh()` em `1889`): caramelos 100–200 m, D.U.R.O. 300–400, tropa 500–600, Uno 700–800 e ladrões 900–1.000, com a pipa antes dos caramelos. Depois disso o ciclo `LOOP` (`3331`) arma um desafio a cada 200 m, começando 100 m depois: 1.100, 1.300, 1.500… |
| Distância | No Motoca, a volta é **uma empinada só**: encostou a frente (≥ 3 m) ou virou, acabou (`3196-3204`). Os desafios usam `s.wDist`, a distância da empinada atual (`3208`). |
| Personalização | `LOOKS` (`4462`) tem as linhas `helmet`, `cabeca`, `jersey`, `shorts`, `bag`, `model`, `frame` e `dog`. As categorias da garagem estão em `GCATS` (`4641`). As escolhas ficam em `grau80-look` (`4545`). Os bloqueios por conquista ficam em `isLocked` (`4551`). `applyLook` (`4552`) troca por padrão qualquer item que esteja bloqueado ou não exista. |
| Conquistas | As antigas (`ACHS`, `2518`) só contam no Motoca (`checkAch`, `2604`). As do Welcome Update (`WACHS`, `2532`) contam no Motoca e na sala. Tudo fica gravado em `grau80-ach` e `grau80-ach-data` (`2549-2551`), com fila de avisos (`2555`). |
| Persistência | Só `localStorage` do aparelho. Não existe sincronização remota de conquistas nem de cosméticos. As compras do app são conferidas com a Google Play (`4538`). |
| Ranking mundial | O bilhete é pedido só no Motoca (`askTicket`, `2798`: `gameMode !== 'motoca'` sai). O envio também é só no Motoca (`finish`, `3042`). Leitura em `loadBoard` (`2826`). |
| Multiplayer | Supabase Realtime (`5210`) mais WebRTC. O visual dos parceiros passa por `lookOf` (`6396`): uma opção desconhecida vira a padrão (`6398-6399`, `6414`). |
| Modo infantil | `KID` (`1858-1862`): sem chat, voz, nome, placar e doação. |
| Novidades | `NEWS` (`5738`): uma tela por `id`, que não aparece para jogador novo. |
| Áudio | Sintetizado com WebAudio, com controles de som, efeitos e música (`2206-2386`). |
| Analytics | `track = () => {}` (`1877`): não coleta nada. |
| i18n | `T()` com o dicionário `I18N` em PT, EN e ES (`1402` e seguintes, `1842`). |
| Testes de referência | 37 scripts em `testes/` (Puppeteer e PGlite). Os relevantes aqui: `performance.cjs` (navegador de computador, não aparelho real), `conquistas.cjs`, `lobby.cjs`, `multiplayer.cjs`, `offline.cjs`, `compartilhar.cjs`, `duro-perseguicao.cjs`, `onboarding.cjs`, `versao.cjs`. Os resultados de referência são os 531 checks registrados para a RC12 no relatório de produção. **Precisam ser repetidos na base escolhida antes do P3.** |

**Ponto da baseline que não é do Natal, mas vale registrar:** desde a M1 (12/12), o formulário de feedback **do site** (`main`, que ainda mostra o formulário) recebe recusa do servidor. Ele mostra "Não deu pra enviar. Confere a internet…". O comportamento é seguro, mas a mensagem é enganosa até a RC12 ir para a `main` ou o feedback ser religado.

### Base recomendada para a branch do Natal

A branch `feature/natal-pastel-agenor` deve partir da **`rc/12`**, ou da `main` depois que a `rc/12` for integrada. Se partisse da `main` atual, o merge do Natal no site reintroduziria o feedback no modo infantil e criaria um conflito com a `rc/12`.

**Decisão do responsável:** em que momento integrar a `rc/12` à `main` (site).

---

## 3. Ativação só no navegador, por endereço com "natal"

### Proposta

1. **Endereço do evento:** `https://juliobaleado.github.io/grau80cc/?natal`. Como atalho bonito, um arquivo mínimo `natal/index.html` que só faz `location.replace('../?natal')`, para o endereço ficar `…/grau80cc/natal/`.
2. **Condição única no código:** `const NATAL = !NATIVE && temParamNatal && dentroDaJanela && !NATAL_OFF`.
   - `!NATIVE` (`index.html:2903`) garante que, mesmo que este `index.html` seja empacotado um dia, o app **nunca** entra no evento.
   - Janela: de 22–24/12/2026 00:00 até 06/01/2027 23:59, no relógio do aparelho, em America/Sao_Paulo.
   - `NATAL_OFF` é uma constante que serve de desligamento de emergência. No GitHub Pages um deploy entra em cerca de 1 minuto, sem análise da Play. **Não precisa de serviço remoto.**
3. **Sem o parâmetro**, ou fora da janela, o site é o jogo normal, idêntico.
4. **Depois do encerramento**, `?natal` abre o jogo normal com uma frase do Agenor: "O Natal acabou, mas os presentes ficam".

### Garantias para o APK e o ranking

| Garantia | Como fica assegurada |
|---|---|
| O APK não muda | O Natal é publicado só na `main`/Pages. O AAB e o APK da RC12 já estão gerados e não mudam. Se um APK futuro levar este `index.html`, `!NATIVE` mantém o evento desligado, e os cosméticos natalinos ficam escondidos no app (seção 8). |
| Ranking mundial separado | O Modo Papai Noel usa um `gameMode` próprio (`'natal'`). `askTicket` e `finish` já testam `=== 'motoca'`, então **o modo novo fica fora do placar sem mexer no código do placar**. Um teste automatizado confere que nenhuma chamada a `grau_iniciar` ou `grau_enviar` sai durante uma volta natalina. |
| Recordes separados | Recorde próprio em `grau80-natal-best`. `BEST_KEY` (`1843`) ganha uma entrada, e `grau80-best` não é tocado. |
| Sem dado novo | Nada vai para o servidor. Não há analytics (`track` vazio). A política de privacidade e a Segurança dos dados não mudam. |

**Riscos residuais:**

- Mudar o relógio do aparelho prolonga o evento. Isso é aceitável, porque o evento é só cosmético e fica fora do ranking.
- Abas antigas abertas continuam com a versão em cache até recarregar.

---

## 4. Viabilidade da camada visual sazonal

A arquitetura ajuda, por dois motivos:

1. Todo desenho é procedural e parametrizável por função.
2. As colisões são lógicas.

Por isso, acessórios desenhados **não podem** alterar hitbox, velocidade nem regra. Isso atende ao contrato de preservação sem tocar no núcleo.

| Elemento | Onde entra | Reaproveita | Viabilidade |
|---|---|---|---|
| Lobby natalino (luzinhas, árvore, presentes, guirlanda, cascata na fachada) | `drawGarageBack` (`3718`): parede, toldo, placa com lampadinhas (`~3805`), mesa | `drawLights` (`3914`) e as lampadinhas da placa | Alta |
| **Agenor de Papai Noel** distribuindo presentes | Também em `drawGarageBack` | **Não existe desenho do Agenor no jogo.** Hoje ele aparece só por nome, botão e frases. | Média: personagem **novo**, que define pela primeira vez o rosto do Agenor (decisão de arte no GA1) |
| Neve leve | Camada em `render()`, depois do céu (`3580`) | — | Alta. Precisa de limite fixo de flocos e de respeitar a legibilidade. |
| Postes com pisca-pisca | Laço dos postes (`3600-3618`) | Mesmas coordenadas do poste | Alta |
| "Casas e construções de fundo" | `skyline` com parallax (`3584-3599`, `3544`) | Janelas acesas já existem | Alta. **Não há casas no cenário, há prédios ao fundo.** A decoração entra nos telhados e nas janelas dos prédios, sem criar construções novas. |
| Calçada decorada | Faixa da calçada (`3601-3602`) | — | Alta. Só decoração, sem colisão. |
| Pipa natalina | `drawKite` (`4137`) | Paleta e linha | Alta. A linha iluminada tem de continuar legível. |
| Caramelos com chifres de rena | `drawDog` (`4173`), por exemplo `d.natal` | Corpo e animação atuais | Alta |
| VT com pisca-pisca no teto | `drawCar` (`3996`) e `unoBody` | — | Alta. Cores diferentes do giroflex (por exemplo verde e branco quente) para não parecerem indicador. |
| ROCAM Noel (gorro) | `drawTropa` e `drawTrail` (`4014`, `4026`) | Capacete atual | Alta |
| Uno Rudolph (chifres e nariz) | `drawUno` e `unoBody` (`4067`, `3956`) | — | Alta. Desenho só por fora, sem efeito na colisão. |
| Nóia do Natal | `drawFuga` e `drawBravona` (`4052`, `4088`): os ladrões na Bravona com garupa e mochila "PERDEU PLAYBOY" | Pose, moto e animação | Média: recolorir e figurino. O cuidado é de identidade (seção 6). |

**Garantia de comparabilidade (GT2):** as decorações não podem chamar `Math.random()`. As lombadas da física usam `Math.random()` (`3188-3193`). Com posição determinística (hash do índice do poste ou do prédio), dá para gravar em teste a sequência da física com o evento ligado e desligado, com `Math.random` semeado, e comparar as duas quadro a quadro.

---

## 5. Animação de entrega e grupos na calçada

**Gatilho:** em `step` ou numa função `stepNatal(h)` chamada depois de `stepKite`, com o marco em `s.wDist`.

- Uso `próximoMarco = 100, depois 500, 1000, 1500…`. A comparação é `s.wDist >= próximoMarco`, seguida de avanço do marco. Isso **resolve o cruzamento entre quadros e impede disparo duplicado**, porque cada marco vale uma vez por volta.
- O grupo aparece antes, na calçada, em `s.wStart + marco` (como `stepPack` faz com os caramelos, `3288`). Por isso ele já está na tela quando o piloto passa.
- O grupo sai da lista quando fica mais de 40 m para trás (padrão já usado na pipa, `3496`).
- Grupos e presentes têm limite fixo (por exemplo, até 2 grupos vivos e 12 presentes).

**Animação do braço:** no `drawBike` (`5032`), o piloto é desenhado com `line()`. A ideia é interpolar só o braço de trás: ele vai para trás, até o saco, e depois arremessa durante cerca de 0,8 s.

- Os presentes são partículas **visuais**, como `s.parts` e `s.sparks`, que caem na calçada.
- **Nada disso entra em `s.th`, `s.om`, `s.v` nem nos controles.**
- Fica de fora quando houver um estado prioritário: queda, `s.mode !== 'ride'`, caramelo (`dog`) e tutorial.

**Crianças:** também **não existe desenho de pedestre** no jogo. As crianças são personagens novos, no traço do piloto (linhas e cabeça simples), com os tons de pele da `TROPA` (`4023`). Os caramelos decorativos reaproveitam `drawDog` com um estado próprio de comemoração. Eles são entidades separadas de `s.pack`, sem lógica de perseguição.

**Achado importante: coincidência com os desafios.**

| Marco | O que já acontece na pista |
|---|---|
| 100 m | Os caramelos da perseguição acordam (100–200 m) |
| 500 m | A tropa de moto começa (500–600 m) |
| 1.000, 2.000, 3.000… | Termina um desafio |
| 1.500, 2.500, 3.500… | Começa um desafio |

A entrega é só na calçada e não interfere na jogabilidade. **O risco é de leitura:** caramelos decorativos ao lado dos caramelos que perseguem confundem.

Proposta, para decisão do responsável:

- (a) manter 100 m e os múltiplos de 500, com caramelos decorativos claramente diferentes (gorrinho, sentados, longe da pista); ou
- (b) deslocar só o lugar do grupo para +50 m (150, 550, 1.050…). A conquista continua contando no marco exato.

**Recomendo (a)**, que respeita o briefing, com validação no GA2.

---

## 6. As seis recompensas e a fantasia na categoria de chapéus

| Recompensa | Encaixe no sistema atual | Esforço e observações |
|---|---|---|
| Saco do Papai Noel | Nova opção em `bag` (`4497`). O desenho da mochila tem posição fixa (`4377-4390` e `5064-5075`). | Baixo. Durante o Modo Papai Noel, o saco é desenhado **por cima da escolha, só nesta volta**, sem gravar em `grau80-look`. Assim a mochila do jogador fica preservada. |
| Barriga do Papai Noel | Nova opção em `jersey` (camisa vermelha com cinto) e uma barriga desenhada no tronco do `drawBike` | Médio. Só visual. Não toca em `GEO`, peso nem centro de gravidade. Alternativa: uma linha nova "Corpo", mas a camisa evita categoria nova. |
| Motorizada Rudolph | Opção em `frame` ("cor da bike"), como pedido, que desenha também chifres no guidão e nariz no farol | **Médio a alto**: são 7 modelos com desenhos diferentes. Três têm desenho próprio (`nordPaint`, `CSSBIKE` da Pó-pop, `ROBO_PAINT`, `4737-4957`). Cada modelo precisa de um ponto de ancoragem no guidão e no farol. Ao escolher a Rudolph, a cor base fica sendo a de fábrica do modelo. |
| Óculos escuros, gorro e barba | Nova opção em `cabeca` (`4473`), no mesmo caminho do `bone` (`drawBone`, `5087` e `5116`) | Baixo a médio. Óculos sem marca. |
| Caramelo Rudolph | Nova opção em `dog` (`4523`): chifres, nariz que pulsa devagar (cerca de 1 Hz, sem flash) e arreio | Médio. A skin aparece quando o jogador vira caramelo (`becomeDog`, `6471`) e no multiplayer. Clientes antigos recebem um id desconhecido e mostram o caramelo raiz (`6414`). **Não existe um "companheiro" fixo no modo normal:** a `pick.dog` só aparece quando o jogador vira caramelo. Decisão: aceitar isso ou também vestir o caramelo da pastelaria (`s.dog`). |
| Fantasia do Nóia do Natal | Opção em `cabeca` com a marca `fantasia: true` | Médio. Detalhe abaixo. |

**Como a fantasia entra na categoria de chapéus.** Viável **sem mudar a física**, porque só o desenho muda:

- **Equipar:** grava `pick.cabeca = 'noia'`. Em `drawBike`, a marca `fantasia` desenha o piloto inteiro como Nóia e **ignora na tela** capacete, camisa, bermuda e mochila. Como as escolhas anteriores continuam em `pick.helmet`, `pick.jersey` e as outras, elas não são apagadas.
- **Garagem:** com a fantasia equipada, as linhas Capacete, Camisa, Bermuda e Mochila ficam desabilitadas, com a explicação "Tira a fantasia pra trocar".
- **Desequipar:** escolher outra opção em Cabeça restaura tudo, porque as escolhas nunca foram apagadas.
- **Bike, cor e caramelo** continuam livres.

**Identidade do Nóia do Natal** (para não lembrar o Grinch):

- pele verde-oliva **humana**: sem pelo, sem orelhas pontudas, sem olhos amarelos e sem o sorriso característico;
- touca torta, suéter natalino "feio" e cara fechada;
- usa a silhueta do ladrão atual, que tem óculos espelhado e a mochila "PERDEU PLAYBOY".

Esse é um ponto obrigatório do GA1.

**Persistência:** as conquistas natalinas entram no mesmo `grau80-ach` com ids estáveis (`natal26_entrega100` … `natal26_noia`). Os cosméticos usam `lock` por conquista, como já é feito (`isLocked`, `4551`). Por isso **ficam para sempre**, inclusive no modo normal depois do evento, sem infraestrutura nova.

- **Limite real:** o progresso fica só no navegador daquele aparelho. Limpar os dados do site ou trocar de navegador perde o progresso, como já acontece com recordes e conquistas. **Não prometer recuperação.**
- **No app** (`NATIVE`), as opções natalinas ficam escondidas, porque o app não participa do evento.

---

## 7. Marcos de distância: dados reais e calibração

Leitura pública do placar (68 registros desde o início, com recordes antigos e o registro-meta de 2.000 m). **Viés:** só entram recordes que chegaram ao top 10, então os dados sobrestimam o jogador típico.

| Distância em uma volta | Registros que chegaram lá (de 68) |
|---|---|
| ≥ 100 m | 49 (72%) |
| ≥ 250 m | 33 (49%) |
| ≥ 500 m | 23 (34%) |
| ≥ 1.000 m | 17 (25%) |
| ≥ 1.500 m | 11 (16%) |
| ≥ 2.500 m | 8 (12%) |
| ≥ 4.000 m | 2 (3%) |
| ≥ 6.000 m | **0** (o maior é 4.977 m) |

Mediana: 222 m. Percentil 75: 916 m. Percentil 90: 2.503 m.

**Conclusão:** em **uma volta**, as metas de 4.000 m e 6.000 m são praticamente inalcançáveis. Mesmo 1.000 m fica para uma minoria.

---

## 8. Progressão acumulada × volta única

| Critério | Acumulada no evento | Volta única |
|---|---|---|
| Casual completa a coleção | Sim. Uns 6.000 m somados equivalem a cerca de 30 voltas medianas. | Não. 6.000 m nunca foram feitos. |
| Simples de implementar | Sim. Soma o `s.runBest` de cada volta natalina em `grau80-natal-26` (`{ acum, melhor, voltas }`). | Sim, com `s.wDist` |
| Risco de exploração | Baixo e sem consequência, porque é cosmético e fora do ranking. Voltas com menos de 3 m não contam, como hoje. | Nenhum |
| Valor de "feito" | Menor | Alto |

**Recomendação:**

- As 6 recompensas e as conquistas principais usam a distância **acumulada**, com os valores da tabela como metas somadas.
- O **Caramelo Rudolph (4.000 m)** fica acumulado, como marco significativo.
- **Nóia do Natal:** a opção principal é **acumulada, com uma meta maior** (por exemplo 10.000–15.000 m, a calibrar). Os 6.000 m de **volta única** podem virar uma conquista opcional extra, sem cosmético, para quem quiser o feito.
- A conquista **"Primeira Entrega"** acontece na primeira entrega real, aos 100 m de uma volta, que coincide com o acumulado de 100.
- **As entregas** usam sempre a distância da volta atual, como pede o briefing.

Os nomes e a ordem das conquistas foram mantidos como estão no briefing. **Não corrigi nenhum texto.**

**Exige calibração e decisão do responsável:**

- os valores exatos;
- se o Nóia é secreto;
- se a progressão continua ou recomeça numa edição futura. Proposta: chave por edição (`natal26`) e conquistas permanentes.

---

## 9. Preservação dos sistemas originais

1. **Modo isolado:** `gameMode = 'natal'`, com `CHAL()` verdadeiro, ou seja, os mesmos desafios na mesma ordem (`1863`), e `FREE()` falso (entrada nova em `CHAL()`, `1863`).
   - O modo normal não muda de comportamento.
   - O `grau80-mode` salvo aceita só `'livre'` ao abrir (`1846`), então o jogo nunca reabre no Natal.
2. **Física:** nenhuma linha de `step()` muda. A entrega e os cosméticos são só desenho.
3. **Conquistas existentes:** `checkAch`, `checkTimeAch` e `endAchs` só rodam no Motoca (`2604`, `2575`, `3027`). No Modo Papai Noel, por padrão, **as conquistas antigas não contam**.
   - É a opção mais isolada.
   - **Decisão do responsável:** pode valer a pena deixar contar, já que a dificuldade é igual.
4. **Ranking:** separado por construção (seção 3).
5. **Multiplayer e chat:** não mudam. A sala continua `multi`. Os cosméticos natalinos aparecem para os parceiros, e versões antigas mostram o padrão.
6. **Compras e restauração:** não mudam. O evento não existe no app.
7. **Onboarding e tutorial:** não mudam. A demonstração usa `TUT` e não passa pelo modo natalino.
8. **Compartilhamento:** pode ganhar um texto temático (escopo C), sem mexer no normal.
9. **Kill switch:** `NATAL_OFF = true` apaga o lobby, o cenário e o modo. Os cosméticos ganhos continuam.

**Requisitos que exigem tocar em código compartilhado.** Nenhum altera a física. São pontos de integração que entram na lista de preservação:

| Ponto | Onde |
|---|---|
| Ramo do saco temporário, da barriga e da fantasia | `drawBike` (`5032`) |
| Parâmetros opcionais de desenho | `drawDog`, `drawCar`, `drawTropa`, `drawUno`, `drawBravona`, `drawKite` |
| Botão do modo no lobby | `#pPlay` (`1033-1040`) |
| Recorde, rótulo e linha de progresso no fim da volta | `begin`, `finish`, `modeLabel`, `BEST_KEY` |
| Opções natalinas e bloqueio de linhas pela fantasia | `LOOKS`, `isLocked` e `renderGarage` |

---

## 10. Riscos

| # | Risco | Mitigação |
|---|---|---|
| R1 | **Prazo:** o G0 depende da aprovação da Play, prevista até cerca de 18/12, e da validação no S23. Isso deixa uns 3–6 dias úteis até 22–24/12. | Publicação no navegador (sem análise da Play) e entrega em ondas (seção 12). Se o tempo apertar, reduzir a arte, nunca os testes. |
| R2 | Personagens **novos** (Agenor, crianças, Nóia) dependem de aprovação de arte (GA1) e de iterações | Rascunhos rápidos no próprio canvas, numa página de laboratório fora do jogo, para decidir cedo. |
| R3 | Motorizada Rudolph nos 7 modelos | Ancoragem por modelo, com captura de cada um no GA2. Se faltar tempo, lançar nos modelos principais e completar depois. |
| R4 | Leitura da pista: caramelos decorativos × perseguição, pisca-pisca × giroflex, linha da pipa | Paleta distinta, decoração só na calçada e no fundo, validação no GA2. |
| R5 | Performance em partida longa: neve, luzes e partículas | Limites fixos e reutilização. Comparar com `testes/performance.cjs`, com a ressalva de que ele roda em navegador de computador. Testar no S23 pelo navegador. |
| R6 | Semelhança com o Grinch | Guia de identidade (seção 6) e checagem explícita no GA1. |
| R7 | Progresso só no navegador | Avisar com clareza e não prometer recuperação. |
| R8 | Merge no site antes da `rc/12` | Base na `rc/12` (seção 2). |
| R9 | Relógio adulterado prolonga o evento | Aceito: só cosmético e fora do ranking. |

---

## 11. Estimativa de esforço

Estimativa de horas de desenvolvimento, sem contar o tempo do responsável nas aprovações. Ela vem do inventário acima, porque todo desenho é procedural e precisa ser feito à mão.

| Bloco | Horas |
|---|---|
| Infraestrutura: flag, janela, kill switch, `gameMode` natal, recorde, progressão acumulada, conquistas, desbloqueio, tela de fim, i18n | 7–10 |
| Lobby natalino com Agenor Noel (personagem novo) e botão do modo | 6–9 |
| Cenário: postes, prédios, calçada e neve | 3–5 |
| Seis desafios decorados (o Nóia é o maior) | 8–11 |
| Entrega: gatilhos, braço, presentes, crianças e caramelos decorativos | 6–9 |
| Seis cosméticos (o Rudolph nos 7 modelos e a fantasia são os maiores) | 16–22 |
| Testes automatizados (equivalência, progressão, persistência, regressão, ranking isolado), GA2, ajustes e validação no S23 pelo navegador | 8–12 |
| **Total do escopo B** | **≈ 54–78 h** |

---

## 12. Comparativo dos escopos

| | A · Natal cosmético | **B · Natal jogável (recomendado)** | C · Experiência completa |
|---|---|---|---|
| Conteúdo | Lobby, Agenor, decoração, desafios decorados, 2–3 cosméticos, ativação e encerramento | A, mais Modo Papai Noel, entregas, progressão, 8 conquistas e 6 cosméticos | B, mais arte extra, frases, novidades, compartilhamento temático e áudio natalino |
| Esforço | ≈ 22–32 h | ≈ 54–78 h | ≈ 75–110 h |
| Risco técnico | Baixo | Médio (toca o desenho do piloto) | Médio a alto |
| Prazo até 24/12 após o G0 | Folgado | Apertado, viável em ondas | Inviável completo |
| Valor para o jogador | Ambientação | Jogo com objetivo e memória | Máximo |
| Complexidade artística | Média | Alta (3 personagens novos) | Muito alta |
| Custo de validação | Baixo | Médio | Alto |
| Obtenção dos cosméticos | A definir. Por exemplo: ganhos por jogar o Motoca durante o evento. | Por progressão | Por progressão |

### Entrega do B em ondas

Possível porque o site publica na hora:

- **Onda 1, 22–24/12:**
  - flag, lobby, cenário e desafios decorados;
  - Modo Papai Noel com entregas;
  - progressão e as 8 conquistas;
  - Saco, Barriga e o kit Óculos, gorro e barba.
- **Onda 2, até cerca de 28/12:** Motorizada Rudolph, Caramelo Rudolph e Nóia do Natal.

Quem alcançar a meta antes de a arte existir **já fica com a conquista gravada**, e o item aparece quando a onda 2 entrar. Isso funciona porque a chave é a conquista, que tem id estável.

---

## 13. Calendário proposto (hipótese, não compromisso)

| Data | Etapa |
|---|---|
| Até ~18/12 | Aprovação da Play, validação no S23 e decisão de promoção (fora do Natal) |
| **G0 confirmado** | P1 (contrato definitivo), branch a partir da `rc/12` e testes de referência repetidos |
| G0 + 1–2 dias | P2/GA1: estudos de Agenor, crianças, Nóia e cosméticos, numa página de laboratório |
| G0 + 2–5 dias | P3–P5 e GA2 da onda 1, com testes |
| **22–24/12** | Onda 1 no ar em `…/grau80cc/natal/` |
| até ~28/12 | Onda 2 |
| **06/01/2027 23:59** | Encerramento automático pela janela. Os cosméticos ficam. |

**Duração e casuais:** com metas acumuladas, 2 semanas bastam. Se a onda 1 atrasar, recomendo **estender o fim até 12/01**, em vez de cortar testes.

**Se o G0 sair depois de ~20/12:** lançar o escopo A em 24/12 e ligar o Modo Papai Noel em seguida, com a mesma janela.

---

## 14. Decisões do responsável

1. **G0:** as cinco confirmações do briefing. Sem elas não há P1 nem implementação.
2. **Endereço:** `…/grau80cc/natal/` (atalho) mais `?natal`, ou outro.
3. **Datas:** início 22, 23 ou 24/12; fim 06/01 ou estendido.
4. **Escopo:** B em duas ondas (recomendado), B completo de uma vez, ou A.
5. **Progressão:** acumulada (recomendado) e os valores das metas. Nóia acumulado com meta maior, ou volta única de 6.000 m. Conquista extra de volta única, sim ou não. Nóia secreto, sim ou não.
6. **Conquistas antigas no Modo Papai Noel:** contam ou não (padrão: não contam).
7. **Grupos de entrega:** no marco exato (recomendado) ou deslocados +50 m.
8. **Caramelo Rudolph:** só quando o jogador vira caramelo (como as outras skins) ou também no caramelo da pastelaria.
9. **Barriga:** como camisa (recomendado) ou categoria nova.
10. **Visual do Agenor:** primeira vez que ele aparece desenhado (GA1).
11. **Base e integração:** quando a `rc/12` vai para a `main` (site). Isso também corrige a mensagem do feedback do site.
12. **Edição futura:** a progressão recomeça (chave `natal26`, recomendado) ou continua.
13. **Áudio e analytics:** fora do B. O analytics continua desligado.

---

Nenhum arquivo do produto foi alterado. **Aguardando autorização.**
