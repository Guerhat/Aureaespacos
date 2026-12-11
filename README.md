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
5. **Calendário:** cole e rode `supabase/migrations/0002_reservas.sql` (depois do 0001).
   Cria salas, horário de funcionamento e reservas, já com 3 salas e horários de exemplo.
6. **Admin:** depois de cadastrar a conta admin pelo site, rode `supabase/tornar-admin.sql` (com o e-mail certo) no SQL Editor.

O envio de e-mail padrão do Supabase tem limite baixo por hora; para produção, configure SMTP próprio (Resend, `noreply@aureaespacos.com`).

## Fluxo da conta

cadastro → código de 9 dígitos por e-mail → `aguardando_aprovacao` (modo visualização) → admin aprova → `aprovada`.

## Calendário de reservas (`/calendario`)

- Qualquer conta logada vê os horários livres e ocupados de cada sala, por semana, sem ver quem reservou.
- Só conta `aprovada` reserva: blocos de 1 hora em hora cheia, vários seguidos (até 12), dentro do
  funcionamento, até 60 dias à frente. Cancelamento pelo site até 24 h antes (admin cancela sempre).
- O banco garante que duas reservas nunca se cruzam na mesma sala. Reservar e cancelar só pelas
  funções `reservar()` e `cancelar_reserva()`; ninguém grava direto na tabela.
- Salas, preços e horário de funcionamento ficam nas tabelas `salas` e `funcionamento`
  (por enquanto o admin muda pelo Table Editor do Supabase).
