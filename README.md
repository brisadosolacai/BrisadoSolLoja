# Brisa do Sol Açaí — Aplicativo Web (PWA) com Conta e Histórico de Pedidos

Aplicativo web (Single Page Application + PWA instalável) criado em pasta separada (`app-brisa-do-sol-acai`), mantendo o visual limpo em fundo branco da **Brisa do Sol Açaí** (*Sabor que vem da Praia*) e adicionando **conta rápida por nome e telefone** com **registro completo de pedidos**.

## Principais Recursos
- **Cadastro & Login Rápido (Nome + Telefone):** sem senhas — o cliente cadastra nome, telefone/WhatsApp e endereço padrão opcional; ao entrar novamente com o telefone, recupera todo o perfil, favoritos e histórico de pedidos.
- **Registro de Pedidos (`#pedidos`):** cada pedido finalizado no carrinho gera um código único (`#BS-1001`, `#BS-1002`...), salva todos os itens personalizados, acréscimos (`R$ 2,00`), data/hora, modalidade (**Delivery** ou **Retirada**) e pagamento, permitindo:
  - **Pedir Novamente** em 1 clique;
  - **Abrir Comprovante / Reenviar no WhatsApp** `(84) 99452-7534`;
  - **Marcar como Recebido** e filtrar entre pedidos em andamento e concluídos.
- **Navegação de Aplicativo:** barra superior limpa no desktop e **barra de abas inferior fixa** no celular (`Início`, `Cardápio`, `Montar`, `Pedidos`, `Conta`), além de `manifest.json` e `sw.js` para instalar na tela inicial (PWA).
- **Cardápio Completo:** Açaí Tradicional (200/300/500 ml), Açaí Gourmet (200/300/500 ml), Açaí na Garrafa 400 ml, Milk Shake 400 ml e **Linha Premium — Copo Trufado 400 ml** (5 sabores).

## Como Usar
### 1. Modo Estático (GitHub Pages ou abrir direto)
Basta abrir `index.html` no navegador ou publicar a pasta `app-brisa-do-sol-acai` no GitHub Pages. Contas e pedidos ficam salvos automaticamente no navegador do usuário (`localStorage`), suportando múltiplas contas por telefone.

### 2. Modo Servidor Local (Banco JSON compartilhado em `data/db.json`)
Para salvar todas as contas e pedidos em arquivo real no servidor (`data/db.json`):
```bash
cd app-brisa-do-sol-acai
node server.js
```
Depois acesse `http://127.0.0.1:4180`. O aplicativo detecta o servidor automaticamente e sincroniza contas, favoritos e pedidos via API REST (`/api/accounts`, `/api/orders`).
