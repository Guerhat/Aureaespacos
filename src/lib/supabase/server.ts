import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/** Cliente Supabase para Server Components e Server Actions (usa a sessão do cookie). */
export async function criarClienteServidor() {
  const cookieStore = await cookies();
  // Marca a página como "por requisição" antes de qualquer leitura do relógio
  // (o supabase-js e o calendário usam Date.now()); exigido pelo Cache Components do Next 16.
  await connection();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(lista) {
          try {
            lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Chamado de um Server Component: o proxy renova a sessão, pode ignorar.
          }
        },
      },
    },
  );
}
