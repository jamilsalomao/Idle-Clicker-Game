# Stack de tecnologia

Decidido em 11/12/2026.

## Respostas que guiaram a escolha

| Pergunta | Resposta |
| --- | --- |
| Onde o jogo roda? | Site **e** lojas (Google Play e App Store) |
| Tem parte online? | Agora só **save na nuvem**. No futuro, modo **online** entre jogadores |
| Como ganha dinheiro? | **Nada por enquanto**. Decidir depois do lançamento |

## As escolhas

| Parte | Escolha | Por quê |
| --- | --- | --- |
| Jogo | React 18 + Vite + TypeScript (o que já existe) | O motor (`src/engine`) é TypeScript puro, sem tela nem navegador. Não precisa reescrever nada |
| Site | Vercel, como site estático e PWA (instalável pelo navegador) | Publica sozinho a cada merge na `main`. Plano grátis serve enquanto o jogo não ganha dinheiro |
| Lojas | Capacitor (Android e iOS) | Empacota o mesmo build do site como app. Um código só para site, Android e iPhone |
| Contas | Supabase Auth | Começa com conta anônima (o jogador nem percebe) e depois liga Google e Apple para não perder o progresso |
| Banco e save na nuvem | Supabase (Postgres) | Uma tabela de saves, e cada jogador só lê e grava o próprio save (regras de acesso do banco, RLS) |
| Online no futuro | Supabase Realtime + Edge Functions | Dá para fazer ranking, desafios e corridas entre jogadores sem trocar de serviço |
| Dinheiro no futuro | Plugins do Capacitor (anúncios e compras) | Não entra agora. A stack não impede nenhuma das opções |

## Como o save vai funcionar

- O jogo continua **offline primeiro**: o save principal fica no aparelho, como hoje (`localStorage`, em `src/store.ts`).
- Quando tem internet, o jogo envia o save para a nuvem de tempos em tempos e ao fechar.
- Ao abrir em outro aparelho, baixa o save da conta.
- **Conflito** (jogou em dois aparelhos sem internet): mostrar os dois saves (ano, dinheiro, troféus) e o jogador escolhe qual fica.
- O save já tem número de versão e migração (`src/engine/save.ts`), então o formato pode mudar sem perder o progresso de ninguém.

## Pensando no online desde já

- O motor é **determinístico**: com a mesma semente, a mesma corrida dá o mesmo resultado. No futuro, o servidor pode rodar o mesmo código do motor para conferir resultados e evitar trapaça.
- Enquanto for só save na nuvem, o servidor confia no aparelho. Se o ranking for criado, essa conferência passa a ser obrigatória.

## Custos (conferir os valores na hora de contratar)

| Item | Custo |
| --- | --- |
| Vercel (plano Hobby) | Grátis, mas só para projeto sem fins comerciais. Com anúncios ou compras, passa para o plano pago |
| Supabase (plano Free) | Grátis para começar. O projeto pausa depois de uma semana sem uso |
| Google Play | Taxa única de cadastro de desenvolvedor |
| App Store | Assinatura anual de desenvolvedor |

## Cuidados

- **iPhone:** gerar o app de iOS exige um Mac com Xcode, ou um serviço de build na nuvem.
- **Login com Apple:** se o app de iPhone tiver login com Google, a Apple exige oferecer também o login com Apple.
- **Privacidade (LGPD):** com conta de jogador, o jogo precisa de política de privacidade e de um jeito de apagar a conta. As duas lojas pedem isso.

## Ordem de trabalho

1. **Site no ar:** PWA + Vercel. É o mais rápido e já dá para mostrar o jogo a amigos.
2. **Contas e save na nuvem:** Supabase, com conta anônima, depois Google e Apple.
3. **Android:** Capacitor + Google Play (teste fechado primeiro).
4. **iPhone:** Capacitor + App Store.
5. **Online:** ranking e o que mais for planejado, com o servidor conferindo resultados.
