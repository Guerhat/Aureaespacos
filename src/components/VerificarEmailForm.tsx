"use client";

import { useActionState, useEffect, useState } from "react";
import { reenviarCodigo, verificarEmail } from "@/app/acoes/auth";
import { TAMANHO_CODIGO } from "@/lib/conta";

const ESPERA_REENVIO = 60;

export default function VerificarEmailForm({ email }: { email: string }) {
  const [codigo, setCodigo] = useState("");
  const [espera, setEspera] = useState(ESPERA_REENVIO);
  const [resultado, acao, verificando] = useActionState(verificarEmail, undefined);
  const [reenvio, acaoReenviar, reenviando] = useActionState(
    async (anterior: Awaited<ReturnType<typeof reenviarCodigo>>, form: FormData) => {
      const r = await reenviarCodigo(anterior, form);
      if (r?.ok) setEspera(ESPERA_REENVIO);
      return r;
    },
    undefined,
  );

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  return (
    <div className="mt-6 space-y-4">
      <form className="space-y-4" action={acao} noValidate>
        <p className="text-sm text-slate-600">
          Enviamos um código de {TAMANHO_CODIGO} dígitos para{" "}
          <strong className="text-slate-900">{email || "o seu e-mail"}</strong>.
        </p>
        <input type="hidden" name="email" value={email} />
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Código</span>
          <input
            name="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, TAMANHO_CODIGO))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000000"
            className={`mt-1 w-full rounded-lg border px-3 py-3 text-center font-mono text-2xl tracking-[0.35em] text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 ${resultado?.erro ? "border-red-400" : "border-slate-300"}`}
          />
          {resultado?.erro && <p className="mt-1 text-xs text-red-600">{resultado.erro}</p>}
        </label>
        <button
          type="submit"
          disabled={verificando}
          className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {verificando ? "Confirmando…" : "Confirmar e-mail"}
        </button>
      </form>

      <form action={acaoReenviar} className="text-center text-sm text-slate-600">
        <input type="hidden" name="email" value={email} />
        Não recebeu?{" "}
        {espera > 0 ? (
          <span>Reenviar em {espera}s</span>
        ) : (
          <button type="submit" disabled={reenviando} className="font-medium text-teal-700 hover:underline">
            Reenviar código
          </button>
        )}
        {reenvio?.ok && espera > 0 && <p className="mt-2 text-xs text-teal-700">{reenvio.ok}</p>}
        {reenvio?.erro && <p className="mt-2 text-xs text-red-600">{reenvio.erro}</p>}
      </form>
    </div>
  );
}
