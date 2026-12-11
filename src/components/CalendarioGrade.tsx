"use client";

import { useActionState, useState } from "react";
import { reservar } from "@/app/acoes/reservas";
import {
  type Dia,
  type EstadoBloco,
  HORAS_MAX_POR_RESERVA,
  dinheiro,
  horaTexto,
  instante,
  rotuloDia,
} from "@/lib/calendario";

type Selecao = { dia: Dia; de: number; ate: number } | null; // ate = última hora incluída

const ESTILO: Record<EstadoBloco, string> = {
  livre: "bg-white hover:bg-teal-50 text-teal-700",
  ocupado: "bg-slate-200 text-slate-500",
  minha: "bg-teal-600 text-white",
  passado: "bg-slate-50 text-slate-300",
  fechado: "bg-slate-50 text-slate-300",
};

const TEXTO: Record<EstadoBloco, string> = {
  livre: "Livre",
  ocupado: "Ocupado",
  minha: "Sua reserva",
  passado: "",
  fechado: "",
};

export default function CalendarioGrade({
  salaId,
  salaNome,
  precoHora,
  dias,
  horas,
  blocos,
  liberado,
}: {
  salaId: string;
  salaNome: string;
  precoHora: number;
  dias: Dia[];
  horas: number[];
  blocos: Record<Dia, EstadoBloco[]>;
  liberado: boolean;
}) {
  const [sel, setSel] = useState<Selecao>(null);
  const [resultado, acao, enviando] = useActionState(
    async (anterior: Awaited<ReturnType<typeof reservar>>, form: FormData) => {
      const r = await reservar(anterior, form);
      if (r?.ok) setSel(null);
      return r;
    },
    undefined,
  );

  function clicar(dia: Dia, i: number) {
    if (!liberado || blocos[dia][i] !== "livre") return;
    const h = horas[i];
    setSel((s) => {
      if (s && s.dia === dia) {
        if (h >= s.de && h <= s.ate) return null; // clicou de novo: desmarca
        const de = Math.min(s.de, h);
        const ate = Math.max(s.ate, h);
        const tudoLivre = horas.every((x, j) => x < de || x > ate || blocos[dia][j] === "livre");
        if (tudoLivre && ate - de + 1 <= HORAS_MAX_POR_RESERVA) return { dia, de, ate };
      }
      return { dia, de: h, ate: h };
    });
  }

  const qtd = sel ? sel.ate - sel.de + 1 : 0;

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-16 border-b border-slate-200 p-2" />
              {dias.map((d) => {
                const r = rotuloDia(d);
                return (
                  <th key={d} className="border-b border-l border-slate-200 p-2 font-medium text-slate-700">
                    {r.semana} <span className="font-normal text-slate-500">{r.data}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {horas.map((h, i) => (
              <tr key={h}>
                <td className="border-t border-slate-100 p-2 text-right align-top text-xs text-slate-500">
                  {horaTexto(h)}
                </td>
                {dias.map((d) => {
                  const e = blocos[d][i];
                  const marcado = sel?.dia === d && h >= sel.de && h <= sel.ate;
                  const clicavel = liberado && e === "livre";
                  return (
                    <td key={d} className="border-l border-t border-slate-100 p-0.5">
                      <button
                        type="button"
                        disabled={!clicavel}
                        onClick={() => clicar(d, i)}
                        aria-pressed={marcado}
                        aria-label={`${rotuloDia(d).semana} ${rotuloDia(d).data} ${horaTexto(h)}: ${TEXTO[e] || "indisponível"}`}
                        className={`h-9 w-full rounded-md text-xs ${
                          marcado ? "bg-amber-400 font-medium text-amber-950" : ESTILO[e]
                        } ${clicavel ? "cursor-pointer" : "cursor-default"}`}
                      >
                        {marcado ? "Escolhido" : e === "livre" && !liberado ? "" : TEXTO[e]}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <Legenda cor="bg-white border border-slate-300" texto="Livre" />
        <Legenda cor="bg-slate-200" texto="Ocupado" />
        <Legenda cor="bg-teal-600" texto="Sua reserva" />
        <Legenda cor="bg-slate-50 border border-slate-200" texto="Fechado ou já passou" />
      </div>

      {resultado?.ok && !sel && (
        <p className="mt-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{resultado.ok}</p>
      )}
      {resultado?.erro && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{resultado.erro}</p>
      )}

      {sel && (
        <form
          action={acao}
          className="sticky bottom-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-white p-4 shadow-lg"
        >
          <input type="hidden" name="sala" value={salaId} />
          <input type="hidden" name="inicio" value={instante(sel.dia, sel.de).toISOString()} />
          <input type="hidden" name="horas" value={qtd} />
          <div className="text-sm text-slate-700">
            <p className="font-medium text-slate-900">
              {salaNome} · {rotuloDia(sel.dia).semana} {rotuloDia(sel.dia).data} · {horaTexto(sel.de)} às{" "}
              {horaTexto(sel.ate + 1)}
            </p>
            <p>
              {qtd} {qtd === 1 ? "hora" : "horas"} · {dinheiro(precoHora * qtd)}
              <span className="text-slate-500"> · clique em horários vizinhos para aumentar</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSel(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
              Limpar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {enviando ? "Reservando…" : "Confirmar reserva"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-3 w-3 rounded ${cor}`} />
      {texto}
    </span>
  );
}
