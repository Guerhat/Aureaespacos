import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-slate-50 px-4 py-16 text-center">
      <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-medium text-teal-800">
        Em construção
      </span>
      <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-tight text-slate-900">
        Salas para profissionais de saúde
      </h1>
      <p className="mt-4 max-w-md text-slate-600">
        Reserve consultórios prontos para atender, por hora ou por período, e
        pague online com segurança.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-teal-700 px-5 py-2.5 font-medium text-white hover:bg-teal-800"
        >
          Entrar
        </Link>
        <Link
          href="/cadastro"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-800 hover:bg-slate-100"
        >
          Criar conta
        </Link>
      </div>
    </main>
  );
}
