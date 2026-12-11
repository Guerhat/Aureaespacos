import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sair } from "@/app/acoes/auth";
import { STATUS_INFO, type StatusConta, podeReservar } from "@/lib/conta";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata = { title: "Painel | Espaço de Salas" };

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

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Calendário das salas</h2>
          <p className="mt-1 text-sm text-slate-600">
            {liberado
              ? "Veja os horários livres de cada sala e faça suas reservas."
              : "Veja os horários livres de cada sala. Reservas liberadas após a aprovação."}
          </p>
          <Link
            href="/calendario"
            className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {liberado ? "Ver calendário e reservar" : "Ver calendário"}
          </Link>
        </div>
      </div>
    </main>
  );
}
