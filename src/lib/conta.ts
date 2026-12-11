// Etapas da conta do profissional.
// cadastro -> código de 9 dígitos por e-mail -> aguarda aprovação manual do admin -> aprovada

export type StatusConta =
  | "aguardando_email"     // cadastrou, ainda não digitou o código
  | "aguardando_aprovacao" // e-mail verificado; admin precisa conferir o registro no conselho
  | "aprovada"             // pode reservar e pagar
  | "recusada";            // admin não conseguiu validar o registro

export type Papel = "profissional" | "admin";

export const TAMANHO_CODIGO = 9;

export const STATUS_INFO: Record<StatusConta, { titulo: string; texto: string }> = {
  aguardando_email: {
    titulo: "Confirme seu e-mail",
    texto: "Digite o código de 9 dígitos que enviamos para o seu e-mail.",
  },
  aguardando_aprovacao: {
    titulo: "Conta em análise",
    texto:
      "Seu e-mail foi confirmado. Nossa equipe está conferindo seu registro profissional. Enquanto isso, você pode navegar pelo site em modo de visualização.",
  },
  aprovada: { titulo: "Conta aprovada", texto: "Você já pode reservar salas." },
  recusada: {
    titulo: "Não conseguimos validar seu registro",
    texto: "Entre em contato com a administração para revisar seus dados.",
  },
};

/** Só contas aprovadas podem reservar; as demais navegam em modo de visualização. */
export function podeReservar(status: StatusConta): boolean {
  return status === "aprovada";
}

export function codigoValido(codigo: string): boolean {
  return new RegExp(`^\\d{${TAMANHO_CODIGO}}$`).test(codigo);
}
