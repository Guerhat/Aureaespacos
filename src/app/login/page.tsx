import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Entrar | Espaço de Salas" };

export default function LoginPage() {
  return (
    <AuthCard title="Entrar">
      <LoginForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-teal-700 hover:underline">
          Cadastre-se
        </Link>
      </p>
    </AuthCard>
  );
}
