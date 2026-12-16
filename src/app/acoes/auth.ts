"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { CAMPOS, type DadosCadastro, type ErrosCadastro, metadadosPerfil, validarCadastro } from "@/lib/cadastro";
import { codigoValido, TAMANHO_CODIGO } from "@/lib/conta";

export type Resultado = { erro?: string; erros?: ErrosCadastro; ok?: string; email?: string } | undefined;

function texto(form: FormData, campo: string): string {
  const v = form.get(campo);
  return typeof v === "string" ? v : "";
}

function traduzir(codigo: string | undefined, padrao: string): string {
  switch (codigo) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "otp_expired":
      return "Código inválido ou expirado. Peça um novo código.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
    case "weak_password":
      return "Senha fraca. Use pelo menos 8 caracteres com letras e números.";
    case "user_already_exists":
    case "email_exists":
      return "Este e-mail já tem cadastro. Faça login.";
    case "unexpected_failure":
      // O banco recusou o perfil (CPF/CNPJ repetido ou dado inválido).
      return "Não foi possível criar a conta. Se este CPF/CNPJ já tem cadastro, faça login.";
    default:
      return padrao;
  }
}

export async function cadastrar(_anterior: Resultado, form: FormData): Promise<Resultado> {
  const dados = Object.fromEntries(CAMPOS.map((c) => [c, texto(form, c)])) as DadosCadastro;
  dados.email = dados.email.trim().toLowerCase();

  const erros = validarCadastro(dados);
  if (Object.keys(erros).length > 0) return { erros };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signUp({
    email: dados.email,
    password: dados.senha,
    options: { data: metadadosPerfil(dados) },
  });
  if (error) return { erro: traduzir(error.code, "Não foi possível criar a conta agora. Tente de novo.") };

  redirect(`/verificar-email?email=${encodeURIComponent(dados.email)}`);
}

export async function verificarEmail(_anterior: Resultado, form: FormData): Promise<Resultado> {
  const email = texto(form, "email").trim().toLowerCase();
  const codigo = texto(form, "codigo").replace(/\D/g, "");
  if (!email) return { erro: "Volte ao cadastro ou faça login para receber o código." };
  if (!codigoValido(codigo)) return { erro: `O código tem ${TAMANHO_CODIGO} números.` };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: "email" });
  if (error) return { erro: traduzir(error.code, "Código inválido ou expirado. Peça um novo código.") };

  redirect("/painel");
}

export async function reenviarCodigo(_anterior: Resultado, form: FormData): Promise<Resultado> {
  const email = texto(form, "email").trim().toLowerCase();
  if (!email) return { erro: "Informe o e-mail." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) return { erro: traduzir(error.code, "Não foi possível reenviar agora. Tente de novo.") };
  return { ok: "Novo código enviado." };
}

export async function entrar(_anterior: Resultado, form: FormData): Promise<Resultado> {
  const email = texto(form, "email").trim().toLowerCase();
  const senha = texto(form, "senha");
  if (!email || !senha) return { erro: "Informe e-mail e senha.", email };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error?.code === "email_not_confirmed") {
    await supabase.auth.resend({ type: "signup", email });
    redirect(`/verificar-email?email=${encodeURIComponent(email)}`);
  }
  if (error) return { erro: traduzir(error.code, "Não foi possível entrar agora. Tente de novo."), email };

  redirect("/painel");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}
