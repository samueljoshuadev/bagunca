# Bagunça

Jogos de festa para 1 a 12 pessoas. Uma tela mostra a partida e cada jogador usa o navegador do celular como controle. A TV pode ser o próprio Mac ou uma tela espelhada.

## Como jogar no Mac

1. Abra a pasta do projeto no Finder. Se recebeu um ZIP, descompacte-o primeiro e copie a pasta para um local gravável no Mac.
2. Abra o Terminal, digite `cd ` com um espaço, arraste a pasta para a janela e aperte Return. Confira `node -v` e `npm -v`. Use Node.js 22 ou superior com npm. O projeto foi testado com Node.js 24.
3. Em uma cópia nova do GitHub ou do ZIP, prepare as dependências uma vez com `npm ci --ignore-scripts`. Esse comando precisa de internet e recria `node_modules`. Pule esta etapa em uma pasta já preparada.
4. Dê dois cliques em `jogar.command` ou execute `npm start` e abra [a TV](http://localhost:3210/tv). Se o Finder não executar o arquivo, use `bash jogar.command` no Terminal. Deixe a janela aberta.
5. Conecte os celulares ao mesmo Wi-Fi. Se o macOS pedir permissão para conexões locais, permita na rede de confiança. Escaneie o QR da TV ou digite o endereço exibido. Na página inicial do servidor, também é possível informar o código de oito caracteres.
6. Escolha nome, avatar e acessório. O primeiro celular que entrar recebe a coroa. Escolha um jogo nele. Na TV local, use as setas e Enter, Esc para voltar e F para tela cheia. Clique para liberar o áudio. A música tem um botão próprio.
7. Para encerrar o servidor, use Control + C no Terminal. Guarde o endereço completo da TV se quiser voltar à mesma sala. Abrir apenas `/tv` cria outra.

Se a porta estiver ocupada, use `PORT=3211 bash jogar.command`. Se o QR apontar para a rede errada, confira o IP Wi-Fi do Mac e use `http://IP-DO-MAC:3210` com o código mostrado na TV. Redes de convidados podem bloquear o acesso entre aparelhos. Para simular dois controles em abas no mesmo navegador, acrescente `&p=1` e `&p=2` ao link completo do celular.

## Catálogo

| Jogo | Mínimo | Como jogar |
| --- | ---: | --- |
| Fachada | 2 | Blefe com sete personagens. Junte diamantes e desafie declarações. |
| Infiltrados | 5 | Forme uma equipe, jogue cartas secretas e descubra sabotagens. |
| Rei da Boia | 2 | Use o direcional e a arrancada para empurrar os rivais para a água. |
| Salve a Ceia | 1 | Proteja a mesa em grupo contra ondas de bichos. |
| Sinal Verde | 2 | Toque depois do verde. Quem se antecipar perde a vez. |
| Na Minoria | 3 | Vote em Sol ou Lua. O menor grupo não vazio pontua se não houver empate. |

**Copa.** Em Opções, o anfitrião inicia uma série de três jogos diferentes. Volte ao painel após cada final e escolha o próximo. Cada vencedor ganha um ponto. Em uma Ceia salva, todos os participantes ganham um ponto. Em igualdade de pontos, a liderança é compartilhada. Fechar a Copa descarta seu placar. Os troféus gerais são separados da Copa e seguem as regras de cada jogo.

**Opções.** Partida curta usa três rodadas em vez de cinco na Boia e nos dois jogos novos, e quatro ondas em vez de oito na Ceia. O modo difícil acelera o encolhimento da boia em 50% e os bichos da Ceia em 20%, reduz o tempo de reação no Sinal Verde e deixa quatro segundos para votar na Minoria. Os valores originais são o padrão. Fachada e Infiltrados mantêm os tempos originais.

**Sala.** O anfitrião pode remover participantes pelo painel. A medida desconecta o jogador, que pode entrar de novo com o código. A coroa passa após 30 segundos sem conexão. No painel, vagas offline expiram após um minuto e podem ser reaproveitadas antes se a sala lotar. Durante a partida, o jogador pode se reconectar. A sala vazia sai da memória após dez minutos.

## Dados e privacidade

Use apelidos. Quem tiver o link da sala pode ver os resultados e entrar se houver vagas. O código é um convite compartilhado. A sessão individual fica no armazenamento local do navegador. Para recuperar troféus, use o mesmo navegador, endereço e sala. As mãos e os papéis são enviados ao jogador correspondente durante a partida. Os jogos de cartas podem revelá-los no final.

O servidor grava em `.data/rooms.json` os códigos, resumos das 50 últimas partidas por sala, apelidos, avatares, troféus e identificadores derivados das sessões dos últimos 60 participantes por sala. As salas com histórico permanecem em disco até remoção pelo operador. Partidas em andamento, opções, coroa e Copa ficam em memória. Para zerar todos os dados, pare o servidor e mova a pasta de dados para fora do projeto. Para esquecer um aparelho, limpe os dados do site no navegador. Evite compartilhar URLs de salas ativas, históricos ou logs.

## Hospedagem opcional

A aplicação requer processo Node persistente e WebSocket. GitHub Pages sozinho não executa o servidor. Para jogar à distância, compartilhe a tela da TV por chamada e envie o link dos controles aos convidados. A latência pode influenciar jogos de reflexo.

- Execute uma única instância com `node server.js`. Configure `HOST` (padrão `0.0.0.0`), `PORT` (3210), `DATA_DIR` (pasta gravável persistente) e `PUBLIC_URL` (origem HTTPS externa sem caminho, por exemplo `https://jogo.example.org`).
- O Dockerfile opcional usa a porta 3210 e grava em `/data`. Monte armazenamento gravável pelo usuário `node`. O build requer acesso às dependências.
- Termine TLS em um proxy com suporte a WebSocket em `/ws`, preserve o cabeçalho Origin e restrinja o acesso direto à porta interna. Com `PUBLIC_URL`, a TV fica em modo de visualização e o anfitrião comanda pelo celular. Sem essa variável, os comandos de TV exigem conexão local ao endereço localhost ou 127.0.0.1.
- Para eventos privados, limite o acesso no proxy e a taxa de criação de salas e conexões. O servidor limita mensagens, tamanho de pacotes, salas ativas e conexões. Não há contas, moderação permanente nem compartilhamento de estado entre réplicas. Configure retenção de dados e cópias de segurança antes do uso público. Teste QR, HTTPS, reconexão e latência no ambiente escolhido.

## Desenvolvimento

Execute `npm test`. Os testes usam o executor do Node, salas simuladas e um servidor HTTP/WebSocket temporário. Veja [como contribuir](CONTRIBUTING.md). O servidor roteia conexões em `server.js`, a sala controla o estado em `lib/room.js`, as regras ficam em `games/` e os clientes em `public/`. A variável `TIME` acelera a simulação apenas para testes.

## Licença

[Apache License 2.0](LICENSE). O código usa `ws` e `qrcode`. As dependências conservam suas próprias licenças e são obtidas separadamente pelo npm.
