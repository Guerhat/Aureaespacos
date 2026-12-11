import { Suspense } from "react";
import { redirect } from "next/navigation";
import { sair } from "@/app/acoes/auth";
import { STATUS_INFO, type StatusConta, podeReservar } from "@/lib/conta";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata = { title: "Painel | Espaço de Salas" };

// Salas de exemplo até o cadastro real de salas existir.
const SALAS = [
  { nome: "Sala 1", descricao: "Consultório com divã e poltronas" },
  { nome: "Sala 2", descricao: "Sala ampla para terapia em grupo" },
  { nome: "Sala 3", descricao: "Consultório infantil com brinquedoteca" },
];

export default function PainelPage() {
  return (
    <Suspense fallback={<main className="flex-1 bg-slate-50" />}>
      <Painel />
    </Suspense>
  );
}

async function Painel() {
  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // RLS garante que só o próprio perfil volta.
  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, status, papel")
    .eq("id", auth.claims.sub)
    .maybeSingle();

  const status: StatusConta = perfil?.status ?? "aguardando_email";
  const info = STATUS_INFO[status];
  const liberado = podeReservar(status);

  return (
    <main className="flex-1 bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Painel</h1>
            {perfil?.nome && <p className="text-sm text-slate-600">Olá, {perfil.nome.split(" ")[0]}</p>}
          </div>
          <form action={sair}>
            <button type="submit" className="text-sm text-teal-700 hover:underline">Sair</button>
          </form>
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
