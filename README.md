# Áurea Espaços

Site de reserva de salas para profissionais de saúde. Next.js 16 + Supabase (+ Asaas para pagamentos, depois).

## Rodar no computador

```bash
cp .env.example .env.local   # preencha a publishable key (Supabase → Project Settings → API Keys)
npm install
npm run dev
```

## Configurar o Supabase (uma vez)

1. **Banco:** SQL Editor → New query → cole `supabase/migrations/0001_perfis.sql` → Run.
   Cria a tabela `perfis` com RLS: cada profissional só lê o próprio perfil e não consegue
   mudar o próprio status nem virar admin. Só admin aprova/recusa.
2. **Código de 9 dígitos:** Authentication → Sign In / Providers → Email:
   deixe "Confirm email" ligado e mude **Email OTP Length** para `9`.
3. **Modelo do e-mail:** Authentication → Emails → "Confirm signup": troque o link pelo código, por exemplo:
   ```html
   <h2>Confirme seu e-mail</h2>
   <p>Seu código de confirmação da Áurea Espaços é:</p>
   <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
   <p>Se você não pediu este cadastro, ignore este e-mail.</p>
   ```
4. **URL do site:** Authentication → URL Configuration → Site URL = endereço do site (ex.: `http://localhost:3000` enquanto testa).
5. **Admin:** depois de cadastrar a conta admin pelo site, rode `supabase/tornar-admin.sql` (com o e-mail certo) no SQL Editor.

O envio de e-mail padrão do Supabase tem limite baixo por hora; para produção, configure SMTP próprio (Resend, `noreply@aureaespacos.com`).

## Fluxo da conta

cadastro → código de 9 dígitos por e-mail → `aguardando_aprovacao` (modo visualização) → admin aprova → `aprovada`.
