"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatarDocumento, validarDocumento } from "@/lib/documento";
import { AREAS, PROFISSOES, UFS } from "@/lib/profissoes";
import { formatarTelefone, validarTelefone } from "@/lib/telefone";

type Dados = {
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

const VAZIO: Dados = {
  nome: "", nascimento: "", documento: "", profissao: "", registro: "",
  registroUf: "", email: "", telefone: "", senha: "", confirmarSenha: "",
};

function idade(dataIso: string): number {
  const nasc = new Date(dataIso + "T00:00:00");
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) anos--;
  return anos;
}

function validar(d: Dados): Partial<Record<keyof Dados, string>> {
  const e: Partial<Record<keyof Dados, string>> = {};
  if (d.nome.trim().split(/\s+/).length < 2) e.nome = "Informe nome e sobrenome.";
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
    if (!d.registroUf) e.registroUf = "Selecione o estado.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = "E-mail inválido.";
  if (!validarTelefone(d.telefone)) e.telefone = "Telefone com DDD, 10 ou 11 dígitos.";
  if (d.senha.length < 8) e.senha = "A senha precisa ter pelo menos 8 caracteres.";
  else if (!/[A-Za-z]/.test(d.senha) || !/\d/.test(d.senha)) e.senha = "Use letras e números.";
  if (d.confirmarSenha !== d.senha) e.confirmarSenha = "As senhas não conferem.";
  return e;
}

const inputCls =
  "mt-1 w-full rounded-lg border px-3 py-2 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

export default function CadastroForm() {
  const router = useRouter();
  const [dados, setDados] = useState<Dados>(VAZIO);
  const [tocado, setTocado] = useState<Partial<Record<keyof Dados, boolean>>>({});
  const [enviado, setEnviado] = useState(false);
  const [sucesso, setSucesso] = useState(false);

  const erros = validar(dados);
  const profissao = PROFISSOES.find((p) => p.id === dados.profissao);
  const doc = validarDocumento(dados.documento);

  const set = (campo: keyof Dados, valor: string) => {
    setSucesso(false);
    setDados((d) => ({ ...d, [campo]: valor }));
  };
  const mostrar = (campo: keyof Dados) => (enviado || tocado[campo]) && erros[campo];
  const borda = (campo: keyof Dados) => (mostrar(campo) ? "border-red-400" : "border-slate-300");
  const blur = (campo: keyof Dados) => () => setTocado((t) => ({ ...t, [campo]: true }));

  const erro = (campo: keyof Dados) =>
    mostrar(campo) ? <p className="mt-1 text-xs text-red-600">{erros[campo]}</p> : null;

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setEnviado(true);
    if (Object.keys(erros).length > 0) return;
    // Placeholder: aqui entra supabase.auth.signUp(...), que envia o código de 9 dígitos.
    // A conta nasce com status "aguardando_email".
    setSucesso(true);
    router.push(`/verificar-email?email=${encodeURIComponent(dados.email)}`);
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Nome completo</span>
        <input className={`${inputCls} ${borda("nome")}`} value={dados.nome}
          onChange={(e) => set("nome", e.target.value)} onBlur={blur("nome")} autoComplete="name" />
        {erro("nome")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Data de nascimento</span>
        <input type="date" className={`${inputCls} ${borda("nascimento")}`} value={dados.nascimento}
          onChange={(e) => set("nascimento", e.target.value)} onBlur={blur("nascimento")} />
        {erro("nascimento")}
      </label>

      <label className="block">
        <span className="flex items-center justify-between text-sm font-medium text-slate-700">
          CPF ou CNPJ
          {doc.tipo && (
            <span className={`rounded-full px-2 py-0.5 text-xs ${doc.valido ? "bg-teal-100 text-teal-800" : "bg-amber-100 text-amber-800"}`}>
              {doc.tipo}{doc.valido ? " ✓" : ""}
            </span>
          )}
        </span>
        <input className={`${inputCls} ${borda("documento")}`} value={dados.documento} inputMode="text"
          onChange={(e) => set("documento", formatarDocumento(e.target.value))} onBlur={blur("documento")} />
        {erro("documento")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Profissão</span>
        <select className={`${inputCls} ${borda("profissao")} bg-white`} value={dados.profissao}
          onChange={(e) => set("profissao", e.target.value)} onBlur={blur("profissao")}>
          <option value="">Selecione…</option>
          {AREAS.map((area) => (
            <optgroup key={area} label={area}>
              {PROFISSOES.filter((p) => p.area === area).map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </optgroup>
          ))}
        </select>
        {erro("profissao")}
      </label>

      {profissao?.conselho && (
        <div className="flex gap-3">
          <label className="block flex-1">
            <span className="text-sm font-medium text-slate-700">Nº de registro no {profissao.conselho}</span>
            <input className={`${inputCls} ${borda("registro")}`} value={dados.registro}
              onChange={(e) => set("registro", e.target.value)} onBlur={blur("registro")} />
            {erro("registro")}
          </label>
          <label className="block w-24">
            <span className="text-sm font-medium text-slate-700">UF</span>
            <select className={`${inputCls} ${borda("registroUf")} bg-white`} value={dados.registroUf}
              onChange={(e) => set("registroUf", e.target.value)} onBlur={blur("registroUf")}>
              <option value="">–</option>
              {UFS.map((uf) => <option key={uf}>{uf}</option>)}
            </select>
            {erro("registroUf")}
          </label>
        </div>
      )}

      <label className="block">
        <span className="text-sm font-medium text-slate-700">E-mail</span>
        <input type="email" className={`${inputCls} ${borda("email")}`} value={dados.email}
          onChange={(e) => set("email", e.target.value.trim())} onBlur={blur("email")} autoComplete="email" />
        {erro("email")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Telefone de contato</span>
        <input type="tel" className={`${inputCls} ${borda("telefone")}`} value={dados.telefone} placeholder="(11) 91234-5678"
          onChange={(e) => set("telefone", formatarTelefone(e.target.value))} onBlur={blur("telefone")} autoComplete="tel" />
        {erro("telefone")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Senha</span>
        <input type="password" className={`${inputCls} ${borda("senha")}`} value={dados.senha}
          onChange={(e) => set("senha", e.target.value)} onBlur={blur("senha")} autoComplete="new-password" />
        {erro("senha")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Confirmar senha</span>
        <input type="password" className={`${inputCls} ${borda("confirmarSenha")}`} value={dados.confirmarSenha}
          onChange={(e) => set("confirmarSenha", e.target.value)} onBlur={blur("confirmarSenha")} autoComplete="new-password" />
        {erro("confirmarSenha")}
      </label>

      <button type="submit" className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800">
        Criar conta
      </button>
      {sucesso && (
        <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
          Dados válidos! Enviando o código de confirmação…
        </p>
      )}
    </form>
  );
}
