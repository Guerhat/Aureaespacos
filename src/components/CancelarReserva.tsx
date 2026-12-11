"use client";

import { useActionState } from "react";
import { cancelarReserva } from "@/app/acoes/reservas";

export default function CancelarReserva({ reservaId, permitido }: { reservaId: string; permitido: boolean }) {
  const [resultado, acao, enviando] = useActionState(cancelarReserva, undefined);

  if (!permitido) {
    return <span className="text-xs text-slate-500">Menos de 24 h: fale com a administração</span>;
  }

  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm("Cancelar esta reserva?")) e.preventDefault();
      }}
      className="text-right"
    >
      <input type="hidden" name="reserva" value={reservaId} />
      <button type="submit" disabled={enviando} className="text-sm text-red-700 hover:underline disabled:opacity-60">
        {enviando ? "Cancelando…" : "Cancelar"}
      </button>
      {resultado?.erro && <p className="mt-1 text-xs text-red-600">{resultado.erro}</p>}
    </form>
  );
}
