-- Transforma uma conta já cadastrada em administradora.
-- Troque o e-mail e rode no SQL Editor do Supabase (só quem tem acesso ao painel consegue).
update public.perfis
  set papel = 'admin', status = 'aprovada', aprovado_em = now()
  where email = 'admin@aureaespacos.com';
