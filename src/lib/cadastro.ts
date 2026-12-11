// Regras do formulário de cadastro, usadas no navegador e de novo no servidor.
import { limparDocumento, validarDocumento } from "@/lib/documento";
import { PROFISSOES, UFS } from "@/lib/profissoes";
import { validarTelefone } from "@/lib/telefone";

export type DadosCadastro = {
  nome: string;
  nascimento: string;
  documento: string;
  profissao: string;
  registro: string;
  registroUf: string;
  email: string;
  telefone: string;
  senha: string;
  confirmarSenha: string;
};

export type ErrosCadastro = Partial<Record<keyof DadosCadastro, string>>;

export const CAMPOS: (keyof DadosCadastro)[] = [
  "nome", "nascimento", "documento", "profissao", "registro",
  "registroUf", "email", "telefone", "senha", "confirmarSenha",
];

export const CADASTRO_VAZIO: DadosCadastro = {
  nome: "", nascimento: "", documento: "", profissao: "", registro: "",
  registroUf: "", email: "", telefone: "", senha: "", confirmarSenha: "",
};

function idade(dataIso: string): number {
  const nasc = new Date(dataIso + "T00:00:00");
  if (Number.isNaN(nasc.getTime())) return -1;
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) anos--;
  return anos;
}

export function validarCadastro(d: DadosCadastro): ErrosCadastro {
  const e: ErrosCadastro = {};
  if (d.nome.trim().split(/\s+/).length < 2) e.nome = "Informe nome e sobrenome.";
  else if (d.nome.trim().length > 150) e.nome = "Nome muito longo.";
  if (!d.nascimento) e.nascimento = "Informe a data de nascimento.";
  else if (idade(d.nascimento) < 18) e.nascimento = "É preciso ter 18 anos ou mais.";
  else if (idade(d.nascimento) > 110) e.nascimento = "Data de nascimento inválida.";
  const doc = validarDocumento(d.documento);
  if (!doc.tipo) e.documento = "Digite um CPF (11 dígitos) ou CNPJ (14 caracteres).";
  else if (!doc.valido) e.documento = `${doc.tipo} inválido. Confira os números.`;
  const prof = PROFISSOES.find((p) => p.id === d.profissao);
  if (!prof) e.profissao = "Selecione sua profissão.";
  else if (prof.conselho) {
    if (!d.registro.trim()) e.registro = `Informe seu número no ${prof.conselho}.`;
    else if (d.registro.trim().length > 30) e.registro = "Número muito longo.";
    if (!UFS.includes(d.registroUf)) e.registroUf = "Selecione o estado.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = "E-mail inválido.";
  if (!validarTelefone(d.telefone)) e.telefone = "Telefone com DDD, 10 ou 11 dígitos.";
  if (d.senha.length < 8) e.senha = "A senha precisa ter pelo menos 8 caracteres.";
  else if (!/[A-Za-z]/.test(d.senha) || !/\d/.test(d.senha)) e.senha = "Use letras e números.";
  if (d.confirmarSenha !== d.senha) e.confirmarSenha = "As senhas não conferem.";
  return e;
}

/** O que vai para o Supabase (vira o perfil pelo gatilho do banco). Senha não entra aqui. */
export function metadadosPerfil(d: DadosCadastro) {
  const prof = PROFISSOES.find((p) => p.id === d.profissao);
  return {
    nome: d.nome.trim().replace(/\s+/g, " "),
    nascimento: d.nascimento,
    documento: limparDocumento(d.documento),
    profissao: d.profissao,
    registro: prof?.conselho ? d.registro.trim() : null,
    registro_uf: prof?.conselho ? d.registroUf : null,
    telefone: d.telefone.replace(/\D/g, ""),
  };
}
