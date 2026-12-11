import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import CadastroForm from "@/components/CadastroForm";

export const metadata = { title: "Criar conta | Espaço de Salas" };

export default function CadastroPage() {
  return (
    <AuthCard title="Criar conta">
      <CadastroForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-teal-700 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthCard>
  );
}
