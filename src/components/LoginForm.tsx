"use client";

import { useActionState } from "react";
import { entrar } from "@/app/acoes/auth";
import { Field } from "@/components/AuthCard";

export default function LoginForm() {
  const [resultado, acao, entrando] = useActionState(entrar, undefined);
  return (
    <form className="mt-6 space-y-4" action={acao}>
      {/* Mantém o e-mail digitado depois de um erro (o React limpa o formulário). */}
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={resultado?.email} />
      <Field label="Senha" name="senha" type="password" autoComplete="current-password" />
      {resultado?.erro && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{resultado.erro}</p>
      )}
      <button
        type="submit"
        disabled={entrando}
        className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {entrando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
