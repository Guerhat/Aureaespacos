import { Suspense } from "react";
import AuthCard from "@/components/AuthCard";
import VerificarEmailForm from "@/components/VerificarEmailForm";

export const metadata = { title: "Confirmar e-mail | Espaço de Salas" };

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

async function Formulario({ searchParams }: Props) {
  const { email } = await searchParams;
  return <VerificarEmailForm email={typeof email === "string" ? email : ""} />;
}

export default function VerificarEmailPage({ searchParams }: Props) {
  return (
    <AuthCard title="Confirme seu e-mail">
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Carregando…</p>}>
        <Formulario searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
