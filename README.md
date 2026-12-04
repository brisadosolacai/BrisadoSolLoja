# Brisa do Sol Açaí — Aplicativo Web (PWA) + Painel do Lojista + Nuvem Gratuita

Aplicativo web completo (SPA + PWA instalável) com **conta rápida por nome e telefone**, **histórico de pedidos**, **Painel do Lojista** e suporte pronto para **banco em nuvem gratuito (Supabase)** — funcionando inclusive hospedado gratuitamente no **GitHub Pages**.

## Como Ativar o Banco em Nuvem Gratuito (Supabase — 3 minutos)
Com o Supabase conectado, todos os clientes que fizerem pedidos pelo celular sincronizam automaticamente com o seu **Painel do Lojista** (`lojista.html`), mesmo usando hospedagem estática gratuita (GitHub Pages, Netlify ou Vercel):

1. **Crie um projeto grátis:** acesse [supabase.com](https://supabase.com), entre com sua conta (GitHub ou Google) e clique em **New Project** (plano **Free**, sem cartão de crédito).
2. **Crie as tabelas e funções seguras:** no menu lateral do projeto, abra **SQL Editor → New query**, copie todo o conteúdo de **`supabase/schema.sql`**, cole lá e clique em **Run**.
   - As tabelas `accounts`, `orders` e `store_settings` são criadas com **Row Level Security (RLS)** ativado e validação de PIN no servidor.
3. **Conecte o aplicativo:** vá em **Project Settings → API** (ou **Data API**), copie a **Project URL** e a chave pública (**`anon`** ou **`publishable`**) e cole em **`js/cloud-config.js`**:
   ```js
   window.BRISA_CLOUD_CONFIG = {
     supabaseUrl: "https://SEU-PROJETO.supabase.co",
     supabaseAnonKey: "SUA-CHAVE-PUBLICA-AQUI"
   };
   ```
4. Pronto! Ao abrir o site ou o **Painel do Lojista** (`lojista.html`, PIN inicial `1234`), o selo mudará automaticamente para **`● Nuvem Supabase (Online)`**.

---

## Outros Modos de Uso (automáticos quando a nuvem ainda não está preenchida)
- **Servidor Local (`node server.js`):** roda em `http://127.0.0.1:4180` (App) e `http://127.0.0.1:4180/lojista.html` (Painel), salvando tudo em `data/db.json`.
- **Modo Dispositivo (`localStorage`):** funciona abrindo `index.html` diretamente sem servidor, salvando no navegador local.

## Acesso ao Painel do Lojista
- Pelo rodapé do site (**Painel do Lojista**) ou direto pela URL `/lojista.html`.
- **PIN inicial:** `1234` (altere pelo botão **🔑 PIN** dentro do painel assim que conectar à nuvem!).
