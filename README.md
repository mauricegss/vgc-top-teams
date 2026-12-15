# VGC Top Teams

Os **Top 8 dos maiores eventos de Pokémon VGC** — composição completa, spreads de
Champions quando existem e a fonte de cada lista, sem inventar números.

Site estático (Vite + React 19 + Tailwind 4) com API serverless na Vercel e
armazenamento em Upstash Redis (ou arquivo local em desenvolvimento). Os dados
**se atualizam sozinhos**: cron horário na Vercel, sync ao abrir o site quando
os dados têm mais de 1h, reconsulta a cada 5 minutos com a aba aberta e botão
**Sync** na barra superior.

## O que tem

- **3 eventos recentes completos** (Temporada 2027, Regulation Set M-C):
  - Las Vegas Regional — 5–6 dez 2026
  - Stuttgart Regional — 28–29 nov 2026
  - Latin America International (LAIC) — 20–22 nov 2026
- **Singapore PBL e Hong Kong PBL** ficam em “Awaiting top cut” enquanto o
  Victory Road não publica a tabela *Top cut*; assim que a tabela aparece, o
  próximo sync promove o evento sozinho para a lista principal (com os 8 times).
- **Top 8 de cada evento**: 24 times, 144 Pokémon, com item, habilidade,
  natureza, golpes e tipos.
- **Spreads de stat points** (máx. 32 por atributo, 66 no total) quando publicados.
- **Proveniência explícita** por time:
  - 🟢 *Official list* — OTS publicado no evento (Victory Road/VRPastes).
  - 🟢 *Player paste / Screenshots / X post / Report* — spread publicado pelo
    próprio dono do time (Poképaste, prints das telas do jogo, código de
    réplica, post no X ou relato), sempre com link para a fonte. É a prioridade
    máxima e substitui a recriação. *Screenshots* indica spread transcrito dos
    prints do jogador quando ele não publicou Poképaste.
  - 🟡 *Recreation* — spread recriado pelo Marco Fiero (Patreon gratuito),
    sempre marcado como recriação, nunca como spread oficial do jogador.
  - Sem spread publicado? O time mostra a composição oficial e um aviso, em vez
    de números inventados.

Situação atual (15 dez 2026):

  | Evento | Times com spread | Publicados pelo jogador | Recriações |
  | --- | --- | --- | --- |
  | Las Vegas Regional | 0/8 | — (só OTS por enquanto) | — |
  | Stuttgart Regional | 8/8 | 4 (Koen, Frederik, Antoine, Luca) | 4 |
  | LAIC | 8/8 | 3 (Taoka, Samuel Pereira, Louis Markl) | 5 |

  Os spreads do Louis Markl no LAIC vêm do time que ele mesmo compartilhou
  para o Top 16 de Stuttgart (replica code `6YL39K7KT6`): os seis conjuntos
  (espécie, item, habilidade, natureza e golpes) batem com o OTS do LAIC, e a
  nota da fonte na UI explica isso.
- **Busca e filtro** por jogador, Pokémon, golpe ou país; filtro “com spreads”.
- **Layout de app em três colunas**: torneios à esquerda, Top 8 do evento na
  coluna seguinte e o time selecionado no painel principal (sets completos,
  barras de stat points, links das fontes e “Copy Showdown paste”).
- **Cabe em uma tela**: as 8 linhas do Top 8 e os 6 sets do time são
  dimensionados para caber na viewport, sem rolagem; em telas muito baixas o
  layout compacta (esconde legendas, rodapés e sprites auxiliares).
- **No mobile**, a lista de torneios vira uma gaveta e a lista de times alterna
  com o detalhe do time.
- **Rotas compartilháveis** via hash: `#/events/2027-stuttgart/1`.
- **Sprites** dos Pokémon (incluindo megas do Champions) via CDN do MetaVGC.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| API | Vercel Node Functions (`api/`) |
| Storage | Upstash Redis (produção) ou `.local-store.json` (local) |
| Dados / sync | `lib/sync.ts` (usado pelo cron, pelo `POST /api/sync` e por `npm run ingest`) |
| Agendamento | `vercel.json` — cron horário `GET /api/sync` |

## Rodando localmente

```bash
npm install
npm run dev
```

- Frontend: <http://localhost:5173>
- API local: <http://localhost:3001>
- Sem Upstash, os dados ficam em `.local-store.json` na raiz.
- O frontend usa o seed versionado imediatamente e atualiza com a API quando ela
  responde. Se o payload da API tiver mais de 1h (`stale: true`), o próprio site
  dispara `POST /api/sync` em background ao abrir e reconsulta os dados.
- No modo local o lock de sync é em memória do processo; `GET /api/sync` (cron)
  só funciona com `Authorization: Bearer $CRON_SECRET`.

Scripts:

```bash
npm run dev        # API + frontend
npm run dev:web    # só frontend (usa o seed local)
npm run dev:api    # só API local
npm run build      # typecheck + build de produção
npm run ingest     # refaz o seed versionado a partir das fontes
npm run vercel     # ambiente completo via Vercel CLI
```

## Variáveis de ambiente

Copie `.env.example` para `.env` (o servidor local carrega o arquivo):

```env
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
CRON_SECRET=
SEED_SECRET=
```

- Sem `UPSTASH_*`, o modo local é usado automaticamente. Em produção (Vercel) o
  Upstash é obrigatório, porque funções serverless não têm disco persistente.
- `CRON_SECRET` protege o `GET /api/sync` usado pelo cron horário
  (`Authorization: Bearer $CRON_SECRET`). Na Vercel, o cron injeta esse header
  sozinho quando a variável está definida. Sem `CRON_SECRET`, o GET responde
  `401`.
- `POST /api/sync` é aberto (disparado pelo site ao abrir com dados velhos e
  pelo botão **Sync**), mas protegido por lock e por um intervalo mínimo de 15s
  entre sincronizações automáticas; `{ "force": true }` ignora o intervalo.
- `SEED_SECRET` habilita `POST /api/seed` (header `x-seed-secret`), que regrava o
  seed versionado no banco. Sem ele, a rota responde `503`.

## API

| Rota | Descrição |
| --- | --- |
| `GET /api/events` | Payload completo (eventos + Top 8 + pendentes) e `stale` |
| `GET /api/events/:slug` | Um evento específico |
| `GET /api/health` | Modo de storage, contagem e timestamps |
| `GET /api/sync` | Sync completo para o cron horário (protegido por `CRON_SECRET`) |
| `POST /api/sync` | Sync sob demanda (abertura do site / botão Sync); lock → `409` |
| `POST /api/seed` | Regrava o seed no banco (protegido por `SEED_SECRET`) |

O primeiro `GET /api/events` grava o seed no Upstash automaticamente. Se um seed
versionado mais novo for implantado (`generatedAt` maior que o salvo), ele
substitui o payload antigo na próxima leitura.

### Sincronização automática (sem manutenção)

O mesmo pipeline de `lib/sync.ts` roda em três gatilhos:

1. **Cron horário na Vercel** (`vercel.json`: `GET /api/sync` a cada hora, com
   `Authorization: Bearer $CRON_SECRET`). É o que mantém o banco atualizado
   mesmo sem ninguém abrindo o site (inclusive para promover eventos pendentes).
2. **Ao abrir o site**: `GET /api/events` devolve `stale: true` quando
   `syncedAt` (última sync concluída) tem mais de 1h; o frontend dispara
   `POST /api/sync` em background, sem bloquear a tela, e reconsulta os dados
   ao terminar. Se outra sync estiver rodando (cron ou outra aba), tenta de novo
   em alguns segundos; se falhar a rede, tenta de novo em 15s.
3. **Enquanto a aba está aberta**: o frontend reconsulta `/api/events` a cada
   5 minutos e ao voltar para a aba (`visibilitychange`), atualizando a tela se
   o `generatedAt` mudou. O botão **Sync** da barra superior força uma sync
   manual (`{ "force": true }`) e mostra o spinner até terminar.

Cada execução:

- adquire um lock (`SET NX PX` no Upstash; em memória no modo local) para não
  rodar duas syncs ao mesmo tempo — uma chamada concorrente recebe `409`;
- baixa Victory Road, OTS do VRPastes e as fontes dos jogadores/recriações em
  paralelo (com timeout de 20s e uma nova tentativa em erro de rede/5xx);
- se um evento falhar (ex.: página fora do ar), **mantém a última versão salva**
  daquele evento em vez de derrubá-lo do site; um evento já promovido também
  não volta para “pendente” por falha passageira;
- só avança `generatedAt` (o “Updated” da UI) quando o conteúdo muda de fato;
  `syncedAt` registra toda sync concluída, mesmo sem mudanças;
- confere as páginas de `PENDING_EVENTS` e promove automaticamente o evento
  quando a tabela *Top cut* aparece.

Limitação de plano: o plano Hobby da Vercel permite crons com pouca frequência
(uma vez por dia). Se o cron horário não estiver disponível no plano, o sync ao
abrir o site + a reconsulta a cada 5 minutos continuam atualizando tudo quando
alguém visita a página; para atualização por hora sem visitas, use um plano com
cron horário ou um agendador externo chamando `GET /api/sync` com o header.

## Deploy na Vercel

1. Importe o repositório na Vercel (framework: **Vite**).
2. Crie um banco Upstash Redis e configure `UPSTASH_REDIS_REST_URL` e
   `UPSTASH_REDIS_REST_TOKEN` em *Project Settings → Environment Variables*.
3. Configure `CRON_SECRET` (string aleatória longa) para habilitar o cron
   horário de `vercel.json`; opcionalmente `SEED_SECRET`.
4. Deploy. As funções em `api/` são detectadas automaticamente e o cron
   `0 * * * *` para `/api/sync` é registrado pelo `vercel.json`.
5. (Opcional) Rode `npm run ingest` de vez em quando para versionar um seed
   atualizado no repositório; ele é usado como fallback offline e ponto de
   partida do banco.

## Como os dados são obtidos

A configuração fica em `lib/config.ts` (`EVENTS`, `PENDING_EVENTS`, `SEASON`,
`FORMAT`) e o pipeline em `lib/sync.ts`:

1. Baixa a página do evento no **Victory Road** e lê a tabela *Top cut*
   (rank, cartel, país, jogador, sprites e links).
2. Para cada time, busca o **open team list** no VRPastes
   (`vrpaste-backend.vercel.app/api/paste/:id`) — item, habilidade, natureza e golpes.
3. **Fonte do jogador primeiro:** se o rank tem `playerTeams` no `EVENTS`
   (Poképaste do dono ou prints transcritos, código de réplica, post no X,
   relato), usa essa fonte e faz *overlay* dos spreads casando por espécie. A
   recriação daquele rank é ignorada e a UI mostra os pills do jogador.
4. **Recriação como fallback:** sem fonte do jogador, usa o Poképaste gratuito
   do **Marco Fiero** (quando existir), marcado como `recreation`.
5. Em ambos os casos a composição oficial (item, habilidade, natureza, golpes,
   tipos) vem do OTS; usa os dados do Showdown (`moves.json` / `pokedex.json`)
   só para o que faltar.
6. `npm run ingest` grava o seed versionado em `lib/seed/events.json`; o cron e o
   `POST /api/sync` gravam o payload direto no Upstash/arquivo local.

Para adicionar um evento: inclua uma entrada em `EVENTS` (slug, datas, cidade,
URL do Victory Road e, se houver, `playerTeams` e/ou `recreation`) em
`lib/config.ts` e rode `npm run ingest` (ou só faça deploy — o cron/sync já
preenche o banco). Para um evento futuro, cadastre em `PENDING_EVENTS`; ele vira
evento completo sozinho quando o Victory Road publicar o *Top cut*. Apague
`.local-store.json` para o servidor local regravar o seed atualizado na hora.

### Fontes do jogador: Poképaste ou só prints

Cada rank em `playerTeams` aceita:

- `pasteUrl` — Poképaste do jogador (prioridade máxima; se existir, os prints e a
  recriação são ignorados).
- `screenshotSpreads` — fallback para quando o jogador publicou **só os prints**
  das telas do jogo, sem Poképaste: uma lista `{ species, stats }` com os stat
  points de cada Pokémon lidos do print **Stats** (ex.:
  `{ species: 'Raichu Mega Y', stats: '32 HP / 4 Def / 7 SpD / 23 Spe' }`). O
  parser aceita `32 HP / 4 Def / ...` ou `HP 32 / Def 4 / ...`, exige total de
  66 stat points e no máximo 32 por atributo, e falha alto se alguma espécie não
  casar com o time do OTS (para não publicar spread faltando ou trocado).
- `screenshotUrl` — link do post com os prints (normalmente o tweet do jogador);
  vira o link do pill **Screenshots**. Se omitido, usa o primeiro link de
  `links`. Um link de `links` com a mesma URL é ignorado para não duplicar o pill.
- `author`, `replicaCode` (opcional, inclusive quando o código só aparece dentro
  do print), `note`, `links` (fontes extras: relato, vídeo, X post) e,
  opcionalmente, `spreadPill`/`spreadLabel` para personalizar o pill.
- Sem `pasteUrl` e sem `screenshotSpreads`, o rank usa a recriação se ela existir.

Convenção das telas (a mesma do `vgc-channel-teams`): o jogador costuma postar
dois prints das abas **Moves & More** e **Stats** do Pokémon Champions; a aba
**ativa** fica verde. O print *Moves & More* serve para conferir composição e o
código de réplica (que pode estar só na imagem), e os stat points são lidos do
print *Stats*. Itens, habilidades, naturezas e golpes continuam vindo do OTS
oficial. Prints só são usados quando não existe Poképaste.

**Limitação importante:** o site não tem chaves de API do X/Twitter nem OCR
automático de imagens. Descobrir um post novo que tem só prints e transcrever os
stat points é um passo manual, feito uma vez ao configurar `playerTeams`. Depois
disso, tudo o que tem URL (Victory Road, OTS, Poképastes e os prints já
transcritos) é sincronizado sozinho para sempre; só é preciso mexer na
configuração quando surgir uma fonte nova (outro jogador publicando spread ou
outro evento).

### Por que alguns spreads são recriações

A lista oficial (OTS) publica item, habilidade, natureza e golpes — mas
normalmente **não** publica EVs. Quando o próprio jogador divulga o time
(Poképaste, prints, código de réplica, post no X, entrevista ou relato), esses
spreads têm prioridade e aparecem com os pills verdes e o link da fonte. Quando
não há publicação do dono, o Marco Fiero publica recriações gratuitas no Patreon;
esses spreads levam o selo amarelo *Recreation*, um aviso e o link do Poképaste
e do post. Las Vegas ainda não tem nem spreads de jogadores nem recriação
publicada, então os times aparecem somente com o OTS.

### Ética e créditos

- Dados de composição: [Victory Road](https://victoryroad.pro/) e
  [VRPastes](https://vrpastes.com/).
- Spreads publicados pelos jogadores: Poképastes, prints transcritos e
  posts/relatos linkados time a time na UI (cada time traz o autor, o código de
  réplica quando divulgado e a fonte). As páginas de times compartilhados do
  [Champions Dex](https://championsdex.app/teams) foram usadas como ponto de
  partida para localizar as publicações dos donos; links de terceiros ou
  conteúdo de posts bloqueados não são usados como fonte de spread.
- Recriações: [Marco Fiero](https://www.patreon.com/cw/marcofiero) (posts
  gratuitos). Todo time com recriação mostra o link do Poképaste e do post.
- Sprites: CDN do [MetaVGC](https://metavgc.com/) (apenas imagens; spreads do
  MetaVGC não são usados).
- Dados de golpes/tipos: [Pokémon Showdown](https://pokemonshowdown.com/).
- Projeto de fã, sem afiliação com The Pokémon Company, Nintendo ou Creatures.
  Não hospedamos rental codes pagos nem conteúdo de posts bloqueados.

## Estrutura

```
api/                  # funções serverless (Vercel)
  events/index.ts
  events/[slug].ts
  health.ts
  seed.ts
  sync.ts             # cron GET (CRON_SECRET) + POST sob demanda
lib/
  config.ts           # eventos, fontes dos jogadores (paste/prints), pendentes
  sync.ts             # pipeline: Victory Road + VRPastes + jogador + recriação + runSync
  types.ts            # modelo compartilhado
  http.ts             # tipos de request/response
  store.ts            # Upstash ou .local-store.json + lock de sync
  seed/events.json    # seed real gerado pelo ingest
scripts/
  ingest.ts           # gera o seed versionado usando lib/sync.ts
  local-server.ts     # API local para desenvolvimento
vercel.json           # cron horário /api/sync + maxDuration
src/
  App.tsx             # shell fixo + auto-refresh/polling/sync manual
  components/         # AppBar, TournamentSidebar, TeamIndex, TeamDetail...
  lib/                # router, format, cores de tipo, fetch/sync
```
