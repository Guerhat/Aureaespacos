"use client";

import { useActionState, useState } from "react";
import { cadastrar } from "@/app/acoes/auth";
import { CADASTRO_VAZIO, type DadosCadastro, validarCadastro } from "@/lib/cadastro";
import { formatarDocumento, validarDocumento } from "@/lib/documento";
import { AREAS, PROFISSOES, UFS } from "@/lib/profissoes";
import { formatarTelefone } from "@/lib/telefone";

type Dados = DadosCadastro;

const inputCls =
  "mt-1 w-full rounded-lg border px-3 py-2 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

export default function CadastroForm() {
  const [dados, setDados] = useState<Dados>(CADASTRO_VAZIO);
  const [tocado, setTocado] = useState<Partial<Record<keyof Dados, boolean>>>({});
  const [enviado, setEnviado] = useState(false);
  const [resultado, acao, enviando] = useActionState(cadastrar, undefined);

  const erros = validarCadastro(dados);
  const profissao = PROFISSOES.find((p) => p.id === dados.profissao);
  const doc = validarDocumento(dados.documento);

  const set = (campo: keyof Dados, valor: string) => {
    setDados((d) => ({ ...d, [campo]: valor }));
  };
  const mostrar = (campo: keyof Dados) => (enviado || tocado[campo]) && erros[campo];
  const borda = (campo: keyof Dados) => (mostrar(campo) ? "border-red-400" : "border-slate-300");
  const blur = (campo: keyof Dados) => () => setTocado((t) => ({ ...t, [campo]: true }));

  const erro = (campo: keyof Dados) =>
    mostrar(campo) ? <p className="mt-1 text-xs text-red-600">{erros[campo]}</p> : null;

  function onSubmit(ev: React.FormEvent) {
    setEnviado(true);
    // Só manda ao servidor se o formulário estiver certo.
    if (Object.keys(validarCadastro(dados)).length > 0) ev.preventDefault();
  }

  return (
    <form className="mt-6 space-y-4" action={acao} onSubmit={onSubmit} noValidate>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Nome completo</span>
        <input className={`${inputCls} ${borda("nome")}`} name="nome" value={dados.nome}
          onChange={(e) => set("nome", e.target.value)} onBlur={blur("nome")} autoComplete="name" />
        {erro("nome")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Data de nascimento</span>
        <input type="date" className={`${inputCls} ${borda("nascimento")}`} name="nascimento" value={dados.nascimento}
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
        <input className={`${inputCls} ${borda("documento")}`} name="documento" value={dados.documento} inputMode="text"
          onChange={(e) => set("documento", formatarDocumento(e.target.value))} onBlur={blur("documento")} />
        {erro("documento")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Profissão</span>
        <select className={`${inputCls} ${borda("profissao")} bg-white`} name="profissao" value={dados.profissao}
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
            <input className={`${inputCls} ${borda("registro")}`} name="registro" value={dados.registro}
              onChange={(e) => set("registro", e.target.value)} onBlur={blur("registro")} />
            {erro("registro")}
          </label>
          <label className="block w-24">
            <span className="text-sm font-medium text-slate-700">UF</span>
            <select className={`${inputCls} ${borda("registroUf")} bg-white`} name="registroUf" value={dados.registroUf}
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
        <input type="email" className={`${inputCls} ${borda("email")}`} name="email" value={dados.email}
          onChange={(e) => set("email", e.target.value.trim())} onBlur={blur("email")} autoComplete="email" />
        {erro("email")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Telefone de contato</span>
        <input type="tel" className={`${inputCls} ${borda("telefone")}`} name="telefone" value={dados.telefone} placeholder="(11) 91234-5678"
          onChange={(e) => set("telefone", formatarTelefone(e.target.value))} onBlur={blur("telefone")} autoComplete="tel" />
        {erro("telefone")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Senha</span>
        <input type="password" className={`${inputCls} ${borda("senha")}`} name="senha" value={dados.senha}
          onChange={(e) => set("senha", e.target.value)} onBlur={blur("senha")} autoComplete="new-password" />
        {erro("senha")}
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Confirmar senha</span>
        <input type="password" className={`${inputCls} ${borda("confirmarSenha")}`} name="confirmarSenha" value={dados.confirmarSenha}
          onChange={(e) => set("confirmarSenha", e.target.value)} onBlur={blur("confirmarSenha")} autoComplete="new-password" />
        {erro("confirmarSenha")}
      </label>

      {resultado?.erros && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Confira os campos destacados.</p>
      )}
      {resultado?.erro && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{resultado.erro}</p>
      )}
      <button type="submit" disabled={enviando}
        className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60">
        {enviando ? "Criando conta…" : "Criar conta"}
      </button>
    </form>
  );
}
