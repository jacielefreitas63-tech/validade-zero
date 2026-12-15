# ValidadeZero! 🏷️

**Nada vence sem avisar.** Sistema anti-desperdício para mercadinhos, padarias e feirantes: veja o que vence primeiro, aplique desconto progressivo na hora certa e transforme produto parado em dinheiro — antes que ele vire prejuízo.

![HTML5](https://img.shields.io/badge/HTML5-semântico-E34F26) ![CSS3](https://img.shields.io/badge/CSS3-responsivo-1572B6) ![JavaScript](https://img.shields.io/badge/JavaScript-puro-F7DF1E) ![localStorage](https://img.shields.io/badge/dados-localStorage-1C5A2E)

## O problema

Em mercadinhos e padarias, produto vencido é dinheiro jogado no lixo — e acontece todo dia, geralmente por falta de visibilidade: ninguém sabe, de cabeça, o que vence hoje, amanhã ou esta semana. Quando alguém percebe, já é tarde para vender.

O **ValidadeZero** resolve isso com uma prateleira digital ordenada por urgência: o que está no limite aparece primeiro, gritando em vermelho e laranja, já com o desconto sugerido e o preço promocional calculado — pronto para colar na etiqueta.

## Funcionalidades

- **Cadastro de produtos** — nome, categoria, quantidade, preço de custo, preço de venda e data de validade, com formulário validado (inclusive alerta se o preço de venda estiver abaixo do custo) e prévia ao vivo do desconto que o produto já nasceria tendo.
- **Prateleira ordenada por urgência** — alertas visuais claros: **vencido**, **vence hoje**, **vence amanhã**, **vence esta semana** e **tranquilo**, com contagem regressiva, selo de urgência e barrinha de proximidade do vencimento.
- **Desconto progressivo automático** — quanto mais perto do vencimento, maior o desconto, com o preço promocional calculado na etiqueta:

  | Situação | Desconto |
  | --- | --- |
  | Vence em 5–7 dias | −10% |
  | Vence em 2–4 dias | −25% |
  | Vence amanhã | −40% |
  | Vence hoje | −60% |
  | Vencido | fora da prateleira (descartar) |

- **Painel de impacto** — *dinheiro salvo* (valor recuperado vendendo com desconto antes de vencer), *valor em risco* (produtos que vencem nos próximos 7 dias), *itens críticos agora* (vencidos + hoje + amanhã) e *perda registrada* com descarte.
- **Ações por item** — marcar venda com desconto (baixa 1 unidade e soma ao dinheiro salvo), descartar o lote (registra a perda pelo preço de custo), editar e remover.
- **Filtros e busca** — por urgência (chips coloridos), por categoria e por texto.
- **Persistência em `localStorage`** — produtos e estatísticas ficam salvos no navegador; na primeira visita, dados de exemplo fictícios de mercadinho são pré-carregados com validades relativas a hoje, para todos os alertas aparecerem. Dá para restaurar a demonstração a qualquer momento.
- **Responsivo** — funciona bem no celular (para usar no balcão) e no desktop.

## Identidade visual

Estética de feira/mercado brasileiro contemporâneo: creme de papel kraft, verde-garrafa, verde-limão, laranja de etiqueta de promoção e vermelho de liquidação. Tipografia expressiva (Anton nos títulos, Caveat nos adesivos escritos à mão, JetBrains Mono nos preços e cupons), etiquetas de preço estilizadas com furo e recorte, selos de urgência como adesivos redondos girados, letreiro em movimento e sombras duras estilo cartaz. Nada de layout genérico: a cara é de banca de feira bem cuidada.

## Tecnologias

- **HTML5** semântico
- **CSS3** puro (Grid, Flexbox, `clip-path`, animações) — sem frameworks
- **JavaScript** puro (ES6+) — sem build e sem dependências
- **Google Fonts** (Anton, Archivo, Caveat, JetBrains Mono) — única dependência externa
- **`localStorage`** para persistência

## Como rodar

Não precisa instalar nada. Duas opções:

**1. Abrir direto no navegador**

Baixe/clone o projeto e abra o arquivo `index.html` com dois cliques.

**2. Servidor local** (recomendado)

```bash
cd validade-zero
python3 -m http.server 8000
```

Depois acesse <http://localhost:8000> no navegador.

> Os dados de exemplo são fictícios e ficam salvos apenas no seu navegador. Para recomeçar a demonstração, use o link "Restaurar dados de exemplo" abaixo do formulário.

## Estrutura

```
validade-zero/
├── index.html   # estrutura da página
├── styles.css   # identidade visual de feira (responsivo)
├── script.js    # regras de urgência, desconto, painel e localStorage
└── README.md
```

## Ideias futuras

- 📱 Leitura de código de barras pela câmera do celular para cadastrar produtos
- 🔔 Notificações (WhatsApp/e-mail) com o resumo do que vence hoje
- 📊 Relatório semanal: quanto foi salvo, quanto foi perdido e quais categorias mais desperdiçam
- 🏷️ Impressão de etiquetas promocionais com o preço já calculado
- 👥 Multiusuário para a equipe da loja, com sincronização em nuvem
- 🤝 Doação de itens próximos do vencimento para bancos de alimentos, com registro no painel de impacto
- 📈 Sugestão de compra baseada no histórico de perdas (comprar menos do que sempre vence)

---

Feito para quem não quer ver lucro virar lixo. **Validade zero, desperdício zero.** 🥦
