import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;
export async function access(
  email: string,
  password: string,
  register: boolean,
) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url?.startsWith("https://") || !key)
    throw Error("Falta configurar Supabase en .env. Consulta README.md.");
  client ??= createClient(url, key, {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
    },
  });
  const credentials = { email, password };
  const { data, error } = register
    ? await client.auth.signUp(credentials)
    : await client.auth.signInWithPassword(credentials);
  if (error) {
    if (error.code === "email_not_confirmed")
      throw Error("Confirma tu correo antes de ingresar.");
    if (error.code === "invalid_credentials")
      throw Error("Correo o clave incorrectos.");
    if (error.status === 429)
      throw Error("Demasiados intentos. Espera unos minutos.");
    if (error.code === "weak_password")
      throw Error("Elige una clave más segura.");
    throw Error(
      "No se pudo completar la solicitud. Revisa los datos y la conexión.",
    );
  }
  if (!data.session) {
    if (register) return null;
    throw Error("No se pudo iniciar sesión.");
  }
  return { id: data.session.user.id, name: data.session.user.email ?? email };
}
export async function logout() {
  const previous = client;
  client = undefined;
  // Se descarta la sesión en memoria incluso cuando el dispositivo está sin conexión.
  try {
    await previous?.auth.signOut({ scope: "local" });
  } catch {
    console.warn("No se pudo revocar la sesión remota.");
  }
}
