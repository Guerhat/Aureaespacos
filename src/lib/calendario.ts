// Regras e contas de data do calendário de reservas.
// Tudo no fuso de São Paulo, igual ao banco (supabase/migrations/0002_reservas.sql).

export const FUSO = "America/Sao_Paulo";
export const DIAS_ANTECEDENCIA_MAX = 60;
export const HORAS_CANCELAMENTO = 24;
export const HORAS_MAX_POR_RESERVA = 12;

export type Sala = { id: string; nome: string; descricao: string; preco_hora_centavos: number };
export type Funcionamento = { dia_semana: number; abre: string; fecha: string };
export type Ocupado = { sala_id: string; inicio: string; fim: string; minha: boolean };

/** Data local "YYYY-MM-DD". */
export type Dia = string;

const NOMES_DIA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const formatoPartes = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Ano, mês, dia, hora e minuto de um instante, no horário de São Paulo. */
export function partesLocais(d: Date) {
  const p = Object.fromEntries(formatoPartes.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    dia: `${p.year}-${p.month}-${p.day}` as Dia,
    hora: Number(p.hour),
    minuto: Number(p.minute),
  };
}

/** Instante (UTC) de "dia às hora:00" no horário de São Paulo. */
export function instante(dia: Dia, hora: number): Date {
  const [a, m, d] = dia.split("-").map(Number);
  const palpite = Date.UTC(a, m - 1, d, hora);
  // Diferença entre o que São Paulo mostra para o palpite e o que queríamos.
  const p = partesLocais(new Date(palpite));
  const [pa, pm, pd] = p.dia.split("-").map(Number);
  const mostrado = Date.UTC(pa, pm - 1, pd, p.hora, p.minuto);
  return new Date(palpite + (palpite - mostrado));
}

export function somarDias(dia: Dia, n: number): Dia {
  const [a, m, d] = dia.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d + n));
  return x.toISOString().slice(0, 10);
}

/** 0 = domingo ... 6 = sábado. */
export function diaDaSemana(dia: Dia): number {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/** Segunda-feira da semana do dia. */
export function inicioDaSemana(dia: Dia): Dia {
  const dow = diaDaSemana(dia);
  return somarDias(dia, dow === 0 ? -6 : 1 - dow);
}

export function diaValido(s: unknown): s is Dia {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d));
  return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
}

export function hoje(agora = new Date()): Dia {
  return partesLocais(agora).dia;
}

export function rotuloDia(dia: Dia) {
  const [, m, d] = dia.split("-");
  return { semana: NOMES_DIA[diaDaSemana(dia)], data: `${d}/${m}` };
}

export function rotuloSemana(segunda: Dia): string {
  const fim = somarDias(segunda, 6);
  const f = (x: Dia) => x.split("-").reverse().slice(0, 2).join("/");
  return `${f(segunda)} a ${f(fim)}`;
}

export function horaTexto(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

export function dinheiro(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "07:00:00" -> 7 ; "21:30" -> 21.5 */
function horaDecimal(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h + (m || 0) / 60;
}

export type EstadoBloco = "livre" | "ocupado" | "minha" | "passado" | "fechado";

/**
 * Monta a grade de uma sala numa semana: colunas = dias abertos, linhas = horas.
 * Cada bloco tem 1 hora e começa em hora cheia.
 */
export function montarGrade({
  segunda,
  salaId,
  funcionamento,
  ocupados,
  agora = new Date(),
}: {
  segunda: Dia;
  salaId: string;
  funcionamento: Funcionamento[];
  ocupados: Ocupado[];
  agora?: Date;
}) {
  const porDia = new Map(funcionamento.map((f) => [f.dia_semana, f]));
  const dias: Dia[] = [];
  for (let i = 0; i < 7; i++) {
    const dia = somarDias(segunda, i);
    if (porDia.has(diaDaSemana(dia))) dias.push(dia);
  }

  const abre = Math.floor(Math.min(...funcionamento.map((f) => horaDecimal(f.abre))));
  const fecha = Math.ceil(Math.max(...funcionamento.map((f) => horaDecimal(f.fecha))));
  const horas: number[] = [];
  for (let h = abre; h < fecha; h++) horas.push(h);

  const limite = agora.getTime() + DIAS_ANTECEDENCIA_MAX * 86_400_000;
  const daSala = ocupados
    .filter((o) => o.sala_id === salaId)
    .map((o) => ({ inicio: Date.parse(o.inicio), fim: Date.parse(o.fim), minha: o.minha }));

  const estado = (dia: Dia, h: number): EstadoBloco => {
    const f = porDia.get(diaDaSemana(dia));
    if (!f || h < horaDecimal(f.abre) || h + 1 > horaDecimal(f.fecha)) return "fechado";
    const ini = instante(dia, h).getTime();
    const o = daSala.find((x) => x.inicio < ini + 3_600_000 && x.fim > ini);
    if (o) return o.minha ? "minha" : "ocupado";
    if (ini <= agora.getTime()) return "passado";
    if (ini > limite) return "fechado";
    return "livre";
  };

  return {
    dias,
    horas,
    blocos: Object.fromEntries(dias.map((d) => [d, horas.map((h) => estado(d, h))])) as Record<Dia, EstadoBloco[]>,
  };
}

export function podeCancelar(inicioIso: string, agora = new Date()): boolean {
  return Date.parse(inicioIso) - agora.getTime() >= HORAS_CANCELAMENTO * 3_600_000;
}
