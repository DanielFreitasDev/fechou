# fechou.

**Decisões de grupo sem textão, sem briga, sem enrolação.**

O **Fechou** é uma ferramenta web para ajudar grupos de pessoas a tomarem decisões rápidas de forma simples, leve e compartilhável. Ele transforma aquelas discussões intermináveis no WhatsApp em votações objetivas que se resolvem em menos de 1 minuto.

---

## O problema

Todo grupo tem esse momento:

> "Onde a gente vai comer?"
>
> "Tanto faz."
>
> "Pode ser pizza?"
>
> "Ah, pizza de novo não..."
>
> *(30 mensagens depois, ninguém decidiu nada)*

O Fechou resolve isso. Uma pessoa cria a votação, manda o link no grupo, todo mundo vota em segundos e o sistema entrega a decisão final — justa, rápida e sem discussão.

---

## Como funciona

### 1. Crie a votação
Escolha a categoria (no MVP: "Onde vamos comer?"), defina filtros rápidos como faixa de preço, formato (delivery ou presencial) e região, e adicione de 2 a 8 opções.

### 2. Compartilhe o link
O sistema gera um link curto (ex: `fechou.app/sala/Ab3kX9`). Mande no WhatsApp, Telegram ou onde seu grupo estiver.

### 3. O grupo vota
Cada participante entra pelo link, sem cadastro, e vota em cada opção com um dos 4 níveis:

| Voto | Significado | Pontuação |
|------|-------------|-----------|
| 🔥 **Quero muito!** | Forte preferência | +2 pontos |
| 👍 **Topo** | Aceito sem problemas | +1 ponto |
| 👎 **Não quero** | Prefiro não, mas aceito | 0 pontos |
| 🚫 **Veto!** | De jeito nenhum | -5 pontos |

### 4. Resultado automático
Quando todos votam (ou o prazo expira), o sistema calcula:

- **Opção vencedora** — maior pontuação entre as não-vetadas
- **Plano B** — segunda melhor opção
- **Nível de consenso** — o quanto o grupo concordou
- **Label automático** — frases como *"Consenso raro detectado!"*, *"Foi por pouco!"* ou *"Unânime! Milagre!"*

O resultado vem num formato fácil de mandar no grupo:

```
🏆 Decisão oficial: Pizza do Beco
📊 80% do grupo aprovou
📋 Plano B: Burger King
💬 Consenso raro detectado!
```

---

## Diferenciais

- **Sem cadastro** — qualquer pessoa entra pelo link e vota em segundos
- **Decisão justa** — o algoritmo considera aprovação, rejeição, veto e consenso, não apenas "o mais votado"
- **Mobile-first** — pensado para ser usado direto do celular, no meio da conversa
- **Rápido** — da criação ao resultado em menos de 1 minuto
- **Compartilhável** — resultado pronto para mandar no grupo com visual e linguagem leves

---

## Stack técnica

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 16 (App Router) |
| Linguagem | TypeScript |
| Estilização | Tailwind CSS |
| Animações | Framer Motion |
| IDs | nanoid + uuid |
| Banco de dados | In-memory (MVP) — preparado para Supabase |
| Deploy | Vercel-ready |

---

## Estrutura do projeto

```
src/
├── app/
│   ├── page.tsx                          # Landing page
│   ├── criar/page.tsx                    # Fluxo de criação (3 etapas)
│   ├── sala/[codigo]/page.tsx            # Sala: entrar → votar → aguardar → resultado
│   └── api/
│       └── salas/
│           ├── route.ts                  # POST - criar sala
│           └── [codigo]/
│               ├── route.ts             # GET - dados da sala / POST - entrar
│               ├── votar/route.ts       # POST - registrar voto
│               └── encerrar/route.ts    # POST - encerrar votação
└── lib/
    ├── types.ts                          # Tipos e interfaces
    ├── db.ts                             # Banco de dados in-memory
    ├── algoritmo.ts                      # Algoritmo de decisão e ranking
    └── utils.ts                          # Utilitários (código, token, emojis)
```

---

## Algoritmo de decisão

O Fechou não usa votação simples. O algoritmo considera múltiplos fatores:

1. **Veto** — qualquer opção que receba veto é penalizada com -5 pontos por veto
2. **Pontuação total** — soma dos pontos de todos os votos
3. **Taxa de aprovação** — porcentagem de participantes que votaram "quero muito" ou "topo"
4. **Índice de consenso** — baseado na variância dos votos (quanto menor a discordância, maior o consenso)
5. **Desempate** — em caso de empate na pontuação, vence quem tem maior taxa de aprovação; persistindo, maior consenso

Isso significa que uma opção com poucos fãs apaixonados mas muita rejeição perde para uma opção que todo mundo aceita bem. A decisão é justa, não apenas popular.

---

## Rodando localmente

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## Roadmap

O MVP atual é focado no caso de uso **"Onde vamos comer?"**. A evolução planejada:

- [ ] **Banco de dados persistente** — migração para Supabase com realtime
- [ ] **Novas categorias** — rolês, filmes, presentes, datas
- [ ] **Open Graph dinâmico** — cards visuais para compartilhamento em redes
- [ ] **PWA** — instalável como app no celular
- [ ] **Histórico de decisões** — últimas votações do grupo (via localStorage)
- [ ] **Sugestão de opções** — integração com APIs de restaurantes/filmes
- [ ] **Motor de recomendação** — aprender com histórico do grupo para sugerir opções com mais chance de consenso

---

## Proposta de valor

O Fechou não é uma enquete. Não é uma rede social. É uma **ferramenta de decisão em grupo** — rápida, justa e com personalidade.

> *"Seu grupo decide em 1 minuto, sem briga e sem enrolação."*

---

## Licença

MIT
