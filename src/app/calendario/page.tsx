import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import CalendarioGrade from "@/components/CalendarioGrade";
import CancelarReserva from "@/components/CancelarReserva";
import {
  type Dia,
  type Funcionamento,
  type Ocupado,
  type Sala,
  diaValido,
  dinheiro,
  hoje,
  horaTexto,
  inicioDaSemana,
  instante,
  montarGrade,
  partesLocais,
  podeCancelar,
  rotuloDia,
  rotuloSemana,
  somarDias,
} from "@/lib/calendario";
import { STATUS_INFO, type StatusConta, podeReservar } from "@/lib/conta";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata = { title: "Calendário | Áurea Espaços" };

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export default function CalendarioPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<main className="flex-1 bg-slate-50" />}>
      <Calendario searchParams={searchParams} />
    </Suspense>
  );
}

async function Calendario({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const hojeLocal = hoje();
  const semanaAtual = inicioDaSemana(hojeLocal);
  const segunda = diaValido(params.semana) ? inicioDaSemana(params.semana) : semanaAtual;
  const deInst = instante(segunda, 0);
  const ateInst = instante(somarDias(segunda, 7), 0);

  const [perfilR, salasR, funcR, ocupR, minhasR] = await Promise.all([
    supabase.from("perfis").select("status").eq("id", auth.claims.sub).maybeSingle(),
    supabase.from("salas").select("id, nome, descricao, preco_hora_centavos").eq("ativa", true).order("ordem"),
    supabase.from("funcionamento").select("dia_semana, abre, fecha"),
    supabase.rpc("horarios_ocupados", { de: deInst.toISOString(), ate: ateInst.toISOString() }),
    supabase
      .from("reservas")
      .select("id, sala_id, inicio, fim, preco_centavos")
      .eq("profissional_id", auth.claims.sub)
      .eq("status", "confirmada")
      .gte("fim", new Date().toISOString())
      .order("inicio"),
  ]);

  const status: StatusConta = perfilR.data?.status ?? "aguardando_email";
  const liberado = podeReservar(status);
  const salas = (salasR.data ?? []) as Sala[];
  const funcionamento = (funcR.data ?? []) as Funcionamento[];
  const ocupados = (ocupR.data ?? []) as Ocupado[];
  const minhas = minhasR.data ?? [];

  const salaParam = typeof params.sala === "string" ? params.sala : "";
  const sala = salas.find((s) => s.id === salaParam) ?? salas[0];
  const erroCarregar = salasR.error || funcR.error || ocupR.error;

  const link = (q: { sala?: string; semana?: Dia }) => {
    const u = new URLSearchParams();
    u.set("sala", q.sala ?? sala?.id ?? "");
    u.set("semana", q.semana ?? segunda);
    return `/calendario?${u}`;
  };

  return (
    <main className="flex-1 bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">Calendário das salas</h1>
          <Link href="/painel" className="text-sm text-teal-700 hover:underline">
            ← Painel
          </Link>
        </div>

        {!liberado && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-medium text-amber-900">{STATUS_INFO[status].titulo} · Modo de visualização</p>
            <p className="mt-1 text-sm text-amber-800">
              Você pode ver os horários livres. As reservas ficam disponíveis depois da aprovação da conta.
            </p>
          </div>
        )}

        {erroCarregar && (
          <p className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            Não foi possível carregar o calendário. Atualize a página.
          </p>
        )}

        {sala && funcionamento.length > 0 ? (
          <>
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="Salas">
              {salas.map((s) => (
                <Link
                  key={s.id}
                  href={link({ sala: s.id })}
                  aria-current={s.id === sala.id ? "page" : undefined}
                  className={`rounded-full px-4 py-1.5 text-sm ${
                    s.id === sala.id
                      ? "bg-teal-700 text-white"
                      : "border border-slate-300 bg-white text-slate-700 hover:border-teal-600"
                  }`}
                >
                  {s.nome}
                </Link>
              ))}
            </nav>
            <p className="mt-3 text-sm text-slate-600">
              {sala.descricao} · {dinheiro(sala.preco_hora_centavos)} por hora
            </p>

            <div className="mt-6 flex items-center justify-between">
              <Link
                href={link({ semana: somarDias(segunda, -7) })}
                className={`rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-teal-600 ${
                  segunda <= semanaAtual ? "pointer-events-none opacity-40" : ""
                }`}
                aria-disabled={segunda <= semanaAtual}
              >
                ← Semana anterior
              </Link>
              <div className="text-center">
                <p className="font-medium text-slate-900">{rotuloSemana(segunda)}</p>
                {segunda !== semanaAtual && (
                  <Link href={link({ semana: semanaAtual })} className="text-xs text-teal-700 hover:underline">
                    Voltar para esta semana
                  </Link>
                )}
              </div>
              <Link
                href={link({ semana: somarDias(segunda, 7) })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-teal-600"
              >
                Próxima semana →
              </Link>
            </div>

            <div className="mt-4">
              <CalendarioGrade
                key={`${sala.id}-${segunda}`}
                salaId={sala.id}
                salaNome={sala.nome}
                precoHora={sala.preco_hora_centavos}
                liberado={liberado}
                {...montarGrade({ segunda, salaId: sala.id, funcionamento, ocupados })}
              />
            </div>
          </>
        ) : (
          !erroCarregar && <p className="mt-6 text-sm text-slate-600">Nenhuma sala disponível no momento.</p>
        )}

        {liberado && (
          <section className="mt-10">
            <h2 className="text-lg font-semibold text-slate-900">Minhas próximas reservas</h2>
            {minhas.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">Você ainda não tem reservas.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {minhas.map((r) => {
                  const ini = partesLocais(new Date(r.inicio));
                  const fim = partesLocais(new Date(r.fim));
                  const d = rotuloDia(ini.dia);
                  const nomeSala = salas.find((s) => s.id === r.sala_id)?.nome ?? "Sala";
                  return (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                      <div>
                        <p className="font-medium text-slate-900">
                          {nomeSala} · {d.semana} {d.data}
                        </p>
                        <p className="text-sm text-slate-600">
                          {horaTexto(ini.hora)} às {horaTexto(fim.hora)} · {dinheiro(r.preco_centavos)}
                        </p>
                      </div>
                      <CancelarReserva reservaId={r.id} permitido={podeCancelar(r.inicio)} />
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 text-xs text-slate-500">Cancelamento grátis pelo site até 24 horas antes do horário.</p>
          </section>
        )}

        <p className="mt-8 text-xs text-slate-400">Horários de Brasília. Hoje: {rotuloDia(hojeLocal).data}.</p>
      </div>
    </main>
  );
}
