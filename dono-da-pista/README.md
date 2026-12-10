# Dono da Pista — protótipo da Fase 0

Idle tycoon de equipe de corrida: contrate pilotos, dispute os campeonatos, melhore a empresa e suba de categoria.
Cada piloto tem a própria carreira: o próprio carro, a própria categoria e o próprio acesso. Todo piloto novo
começa no Kart do Bairro com um carro zerado. Cada temporada é um ano (janeiro a dezembro) e os 3 primeiros
de cada campeonato ganham acesso à categoria seguinte.
Entre as corridas acontecem notícias (um aviso rápido) e chegam propostas (o jogo pausa e abre uma cena).
O jogador pode pausar o calendário quando quiser. O jogo é dividido em telas: Hoje, Pilotos, Oficina,
Campeonatos e Sede.
Este é o protótipo do loop principal, com visual provisório.

## Rodar

```
npm install
npm run dev      # abre em http://localhost:5174
npm test         # testes do motor
npm run sim      # simulador de balanceamento: tempo até cada marco
npm run build
```

## Organização

| Pasta | O que tem |
| --- | --- |
| `src/engine/` | Motor puro em TypeScript, sem React: corrida, economia, pilotos, tempo, salvamento |
| `src/engine/season.ts` | Campeonato: calendário, rivais da temporada, pontos, prêmios do ano e acesso |
| `src/engine/events.ts` | Eventos do mês: notícias, propostas e seus efeitos |
| `src/engine/clock.ts` | Pausar e rodar o calendário |
| `src/engine/content.ts` | Todas as constantes de balanceamento e conteúdo (categorias, peças, nomes) |
| `src/sim/` | Jogador robô que mede o ritmo do jogo contra as metas do documento de design |
| `src/store.ts` | Liga o motor ao React; toda mudança é feita numa cópia do estado |
| `src/ui/` | Telas: sede, corrida, campeonato, pilotos; no celular viram abas embaixo |

Para ajustar o ritmo, mude `content.ts` e rode `npm run sim`.
