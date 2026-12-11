import Link from "next/link";
import AuthCard, { Field } from "@/components/AuthCard";

export const metadata = { title: "Entrar | Espaço de Salas" };

export default function LoginPage() {
  return (
    <AuthCard title="Entrar">
      {/* Placeholder: a autenticação com Supabase será ligada depois */}
      <form className="mt-6 space-y-4">
        <Field label="E-mail" name="email" type="email" />
        <Field label="Senha" name="senha" type="password" />
        <button
          type="button"
          className="w-full rounded-lg bg-teal-700 py-2.5 font-medium text-white hover:bg-teal-800"
        >
          Entrar
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-teal-700 hover:underline">
          Cadastre-se
        </Link>
      </p>
    </AuthCard>
  );
}
