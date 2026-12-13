# Roteiro de validação manual no S23 · candidata `natal-cv2` (commit 1d638ad)

> **13/12/2026:** a candidata passou a ser a `natal-cv2` (commit `1d638ad`). Ela é a `natal-cv1` (`2959929`) mais a mudança da Motorizada Rudolph pedida pelo Chefe: nas bicicletas, o nariz fica na frente do topo da coluna de direção e os chifres logo acima; na Titânica, os chifres ficam em cima da carenagem do farol. O resto do jogo é idêntico. A `natal-cv1` fica só como registro histórico.

Leva cerca de 40 min. Marque com `x`. O que der errado vai em **Defeitos**, no fim.

## Preparação

- [ ] No PC, em `C:\web\curtts\grau80cc-natal`, na branch `natal` (o `index.html` é o mesmo da tag `natal-cv2`), rode `node natal/servir.cjs`. O servidor só atende a rede local. Anote o endereço que ele mostra.
- [ ] No S23, no mesmo Wi-Fi, use o Chrome em **aba anônima**. Assim o jogador começa do zero.
- [ ] Celular deitado, brilho normal, bateria acima de 30%, sem economia de energia.

## 1. Jogador novo, sem ferramentas de laboratório

- [ ] Abrir `http://<IP-do-PC>:8780/natal/` (sem `&lab`). O portão aparece; o código libera.
- [ ] Pergunta o ano de nascimento e o apelido, e depois mostra o tour dos menus.
- [ ] O lobby está natalino: Agenor de Papai Noel, luzes, árvore e o botão **Modo Papai Noel**.
- [ ] Não aparece nenhum painel de ferramentas. A faixa "LABORATÓRIO" aparece; é esperado, porque sai no pacote público.
- [ ] No Modo Papai Noel, a demonstração abre na primeira vez. Ao pular, começa a volta de verdade.
- [ ] Aos 100 m acontece a entrega: o braço pega no saco, os presentes saem da mão e as crianças comemoram.

## 2. Desempenho (percebido)

- [ ] Fluidez na saída, na viatura, na ROCAM, no Uno e nos ladrões: ( ) lisa  ( ) engasga às vezes  ( ) trava.
- [ ] Alguma travada ao aparecer um desafio ou numa entrega? Onde: ______
- [ ] Depois de 10 min jogando: aquecimento ( ) normal ( ) quente ( ) muito quente. Bateria gasta: ___%.
- [ ] Controles respondem na hora (Freio, Puxa, acelerar).

## 3. Animações

- [ ] Entrega aos 100, 500 e 1.000 m: braço, presentes, crianças e caramelos.
- [ ] Desafios: pipa estrela (as luzes caem no corte), caramelos com feltro e bandana, gato saindo da caixa, viatura com boneco de neve e balão nevado, ROCAM enfeitada (estrela na líder), fuga, Uno Rudolph (sela, placa), ladrões (parrudo × magrelo, saco "PERDEU, NOEL!"), lombadas de bengala.
- [ ] Nenhuma decoração parece obstáculo ou colisão. A lombada continua lendo como lombada.
- [ ] Rudolph, Nóia e Papai Noel: ficam bem no grau alto e de pé.
- [ ] **Motorizada Rudolph (nova na cv2), em cada bike** (garagem › Cor da bike › Motorizada Rudolph):
  - [ ] Circuleira, XRrôna e Nórdica: o nariz vermelho fica na frente do topo da coluna de direção, onde seria o farol, e os chifres saem logo acima dele, na frente do guidão. Nada fica em cima da roda.
  - [ ] Titânica: os chifres ficam em cima da carenagem do farol, e o nariz continua na ponta do farol. Passar por cima da cabeça do piloto no grau alto é aceito.
  - [ ] Litorânea, Pó-pop e Robozão: iguais à cv1.
  - [ ] Nenhuma mão ou braço fica coberto pelos chifres.

## 4. Persistência

- [ ] Terminar uma volta: a tela de fim mostra os metros somados e a próxima meta.
- [ ] Recarregar a página: o progresso continua.
- [ ] Fechar a aba e abrir de novo (na mesma janela anônima): o progresso continua e o portão pede o código de novo.
- [ ] Equipar um item ganho (Saco, Barriga) e recarregar: continua equipado.

## 5. Ativação e desativação

- [ ] Abrir `http://<IP-do-PC>:8780/index.html` (sem natal): jogo normal, Modo Motoca, sem neve nem faixa.
- [ ] No jogo normal, os itens natalinos **não aparecem**. É o comportamento atual, já registrado como achado do contrato.
- [ ] Voltar para `/natal/`: o progresso natalino está lá.

## 6. Opcional, com o painel (`/natal/?lab`)

- [ ] Botões de desafio (Pipa, Caramelos, Viatura, ROCAM, Uno, Nóias, Rever entrega) para rever cada desafio de perto.
- [ ] "Zerar" no fim, para não deixar progresso simulado.

## Defeitos encontrados

| # | Onde (tela, desafio, momento) | O que aconteceu | Gravidade (bloqueia / incomoda / detalhe) |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

Observações do Chefe:

Aparelho e navegador: S23 · Chrome ______ · data ______
