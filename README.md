# 🏁 Dono da Pista

**Idle tycoon de equipe de corrida.** Você é dono de uma equipe: contrata pilotos, melhora os carros, disputa campeonatos e leva a equipe do kart do bairro até a categoria mundial.

> Em desenvolvimento: protótipo jogável, com visual provisório.

## Como é o jogo

- **Carreira por piloto.** Cada piloto tem o próprio carro, a própria categoria e o próprio acesso. Todo piloto novo começa no kart, com um carro zerado.
- **Campeonatos de verdade.** Cada temporada é um ano, com calendário, rivais fixos e tabela de pontos. Os 3 primeiros sobem de categoria.
- **Corridas animadas.** Circuito 2D desenhado em SVG, com um veículo diferente para cada categoria.
- **Eventos do mês.** Notícias rápidas e propostas (entrevistas, patrocínios, ofertas de rivais) que pausam o jogo e abrem uma cena desenhada.
- **Pódio e taça.** Pódio depois de cada corrida e cerimônia com troféu no fim do ano.
- **Idle de verdade.** O tempo continua passando com o jogo fechado: ao voltar, você vê o que aconteceu enquanto esteve fora.
- **Cinco telas:** Hoje, Pilotos, Oficina, Campeonatos e Sede. No celular, o menu vira uma barra embaixo.

## Destaques técnicos

- **Motor separado da interface.** Toda a regra do jogo fica em `src/engine`, em TypeScript puro, sem React. A interface só mostra o estado e chama ações.
- **Simulação determinística.** O jogo usa um gerador de números aleatórios com semente (mulberry32): a mesma semente sempre gera a mesma corrida. Isso facilita os testes e, no futuro, deixa o servidor conferir resultados.
- **Save versionado.** O save tem número de versão e uma cadeia de migrações (v1 → v4), então o formato muda sem ninguém perder o progresso.
- **Balanceamento medido.** Um jogador robô joga sozinho e mede quanto tempo leva até cada marco (primeira vitória, primeiro gerente, cada categoria), comparando com as metas do design.
- **Testes:** 42 testes do motor e do replay das corridas (Vitest), mais o simulador de ritmo.

## Tecnologias

| Hoje | Planejado |
| --- | --- |
| React 18, TypeScript (strict), Vite, Vitest | Vercel (site e PWA), Supabase (contas e save na nuvem), Capacitor (Android e iOS) |

As escolhas e os motivos estão em [`dono-da-pista/docs/STACK.md`](dono-da-pista/docs/STACK.md).

## Rodar localmente

Precisa do Node.js 18 ou mais novo.

```bash
cd dono-da-pista
npm install
npm run dev      # abre o jogo em http://localhost:5174
npm test         # testes do motor e do replay
npm run sim      # simulador de ritmo: tempo até cada marco
npm run build    # build de produção
```

Como o código está organizado: [`dono-da-pista/README.md`](dono-da-pista/README.md).

## Próximos passos

1. Colocar o jogo no ar como site instalável (PWA).
2. Contas de jogador e save na nuvem.
3. App de Android e de iPhone.
4. Modo online entre jogadores.

## Origem

Este repositório começou como o Idle Clicker do minicurso "Começando no React com o jogo Idle Clicker", da Semana da Computação da UFJF. O Dono da Pista substituiu aquele jogo; o código antigo continua no histórico do Git.

## Autor

Feito por [Jamil Salomão](https://github.com/jamilsalomao).
