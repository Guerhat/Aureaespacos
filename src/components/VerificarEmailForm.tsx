"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TAMANHO_CODIGO, codigoValido } from "@/lib/conta";

const ESPERA_REENVIO = 60;

export default function VerificarEmailForm({ email }: { email: string }) {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [espera, setEspera] = useState(ESPERA_REENVIO);
  const [reenviado, setReenviado] = useState(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!codigoValido(codigo)) {
      setErro(`O código tem ${TAMANHO_CODIGO} números.`);
      return;
    }
    // Placeholder: aqui entra supabase.auth.verifyOtp({ email, token: codigo, type: "email" }).
    router.push("/painel?status=aguardando_aprovacao");
  }

  function reenviar() {
    // Placeholder: aqui entra supabase.auth.resend({ type: "signup", email }).
    setReenviado(true);
    setEspera(ESPERA_REENVIO);
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
      <p className="text-sm text-slate-600">
        Enviamos um código de {TAMANHO_CODIGO} dígitos para{" "}
        <strong className="text-slate-900">{email || "o seu e-mail"}</strong>.
      </p>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Código</span>
        <input
          value={codigo}
          onChange={(e) => {
            setErro("");
            setCodigo(e.target.value.replace(/\D/g, "").slice(0, TAMANHO_CODIGO));
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000000"
          className={`mt-1 w-full rounded-lg border px-3 py-3 text-center font-mono text-2xl tracking-[0.35em] text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 ${erro ? "border-red-400" : "border-slate-300"}`}
        />
        {erro && <p className="mt-1 text-xs text-red-600">{erro}</p>}
      </label>
      <button type="submit" className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800">
        Confirmar e-mail
      </button>
      <p className="text-center text-sm text-slate-600">
        Não recebeu?{" "}
        {espera > 0 ? (
          <span>Reenviar em {espera}s</span>
        ) : (
          <button type="button" onClick={reenviar} className="font-medium text-teal-700 hover:underline">
            Reenviar código
          </button>
        )}
      </p>
      {reenviado && espera > 0 && (
        <p className="text-center text-xs text-teal-700">Novo código enviado.</p>
      )}
    </form>
  );
}
