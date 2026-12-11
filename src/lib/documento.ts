// Validação de CPF e CNPJ pelos dígitos verificadores.
// Aceita o CNPJ alfanumérico (novo formato da Receita Federal a partir de julho/2026).

export type TipoDocumento = "CPF" | "CNPJ";

export function limparDocumento(valor: string): string {
  return valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

/** Identifica pelo tamanho: 11 caracteres = CPF, 14 = CNPJ. */
export function identificarDocumento(valor: string): TipoDocumento | null {
  const doc = limparDocumento(valor);
  if (doc.length === 11 && /^\d+$/.test(doc)) return "CPF";
  if (doc.length === 14) return "CNPJ";
  return null;
}

export function validarCPF(valor: string): boolean {
  const cpf = limparDocumento(valor);
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = digito(cpf.slice(0, 9), 10);
  const d2 = digito(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

export function validarCNPJ(valor: string): boolean {
  const cnpj = limparDocumento(valor);
  // 12 primeiros podem ser letras ou números; os 2 verificadores são sempre números.
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const valorChar = (c: string) => c.charCodeAt(0) - 48;
  const digito = (base: string) => {
    const pesos = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = base.split("").reduce((acc, c, i) => acc + valorChar(c) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito(cnpj.slice(0, 12));
  const d2 = digito(cnpj.slice(0, 13));
  return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

export function validarDocumento(valor: string): { tipo: TipoDocumento | null; valido: boolean } {
  const tipo = identificarDocumento(valor);
  if (tipo === "CPF") return { tipo, valido: validarCPF(valor) };
  if (tipo === "CNPJ") return { tipo, valido: validarCNPJ(valor) };
  return { tipo: null, valido: false };
}

/** Aplica a máscara conforme o usuário digita. */
export function formatarDocumento(valor: string): string {
  const doc = limparDocumento(valor).slice(0, 14);
  if (doc.length <= 11 && /^\d*$/.test(doc)) {
    return doc
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  }
  return doc
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\d{1,2})$/, "$1-$2");
}
