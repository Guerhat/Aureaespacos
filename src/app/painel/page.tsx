import { Suspense } from "react";
import Link from "next/link";
import { STATUS_INFO, type StatusConta, podeReservar } from "@/lib/conta";

export const metadata = { title: "Painel | Espaço de Salas" };

const STATUS_VALIDOS: StatusConta[] = ["aguardando_email", "aguardando_aprovacao", "aprovada", "recusada"];

// Salas de exemplo até o cadastro real de salas existir.
const SALAS = [
  { nome: "Sala 1", descricao: "Consultório com divã e poltronas" },
  { nome: "Sala 2", descricao: "Sala ampla para terapia em grupo" },
  { nome: "Sala 3", descricao: "Consultório infantil com brinquedoteca" },
];

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export default function PainelPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<main className="flex-1 bg-slate-50" />}>
      <Painel searchParams={searchParams} />
    </Suspense>
  );
}

async function Painel({ searchParams }: Props) {
  // Placeholder: o status virá da conta logada no Supabase. Por ora vem da URL (?status=...).
  const { status: s } = await searchParams;
  const status: StatusConta = STATUS_VALIDOS.includes(s as StatusConta)
    ? (s as StatusConta)
    : "aguardando_aprovacao";
  const info = STATUS_INFO[status];
  const liberado = podeReservar(status);

  return (
    <main className="flex-1 bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">Painel</h1>
          <Link href="/" className="text-sm text-teal-700 hover:underline">Sair</Link>
        </div>

        {!liberado && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-medium text-amber-900">{info.titulo} · Modo de visualização</p>
            <p className="mt-1 text-sm text-amber-800">{info.texto}</p>
          </div>
        )}

        <h2 className="mt-8 text-lg font-semibold text-slate-900">Salas</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {SALAS.map((sala) => (
            <div key={sala.nome} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="h-24 rounded-lg bg-slate-100" />
              <p className="mt-3 font-medium text-slate-900">{sala.nome}</p>
              <p className="text-sm text-slate-600">{sala.descricao}</p>
              <button
                disabled={!liberado}
                title={liberado ? undefined : "Disponível após a aprovação da conta"}
                className="mt-4 w-full rounded-lg bg-teal-700 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {liberado ? "Reservar" : "Reservar (após aprovação)"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
