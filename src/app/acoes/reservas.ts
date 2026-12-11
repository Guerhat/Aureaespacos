"use server";

import { refresh } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { HORAS_MAX_POR_RESERVA } from "@/lib/calendario";

export type ResultadoReserva = { erro?: string; ok?: string } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function texto(form: FormData, campo: string): string {
  const v = form.get(campo);
  return typeof v === "string" ? v : "";
}

/** As funções do banco já devolvem mensagens em português (código P0001). */
function mensagem(error: { code?: string; message: string }, padrao: string): string {
  return error.code === "P0001" ? error.message : padrao;
}

export async function reservar(_anterior: ResultadoReserva, form: FormData): Promise<ResultadoReserva> {
  const sala = texto(form, "sala");
  const inicio = texto(form, "inicio");
  const horas = Number(texto(form, "horas"));

  if (!UUID.test(sala) || Number.isNaN(Date.parse(inicio))) return { erro: "Escolha um horário no calendário." };
  if (!Number.isInteger(horas) || horas < 1 || horas > HORAS_MAX_POR_RESERVA) {
    return { erro: `Escolha de 1 a ${HORAS_MAX_POR_RESERVA} horas seguidas.` };
  }

  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { erro: "Sua sessão expirou. Entre de novo." };

  // Todas as regras (conta aprovada, horário, conflito) são checadas no banco.
  const { error } = await supabase.rpc("reservar", { p_sala: sala, p_inicio: inicio, p_horas: horas });
  if (error) return { erro: mensagem(error, "Não foi possível reservar agora. Tente de novo.") };

  refresh();
  return { ok: "Reserva confirmada!" };
}

export async function cancelarReserva(_anterior: ResultadoReserva, form: FormData): Promise<ResultadoReserva> {
  const id = texto(form, "reserva");
  if (!UUID.test(id)) return { erro: "Reserva não encontrada." };

  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { erro: "Sua sessão expirou. Entre de novo." };

  const { error } = await supabase.rpc("cancelar_reserva", { p_reserva: id });
  if (error) return { erro: mensagem(error, "Não foi possível cancelar agora. Tente de novo.") };

  refresh();
  return { ok: "Reserva cancelada." };
}
