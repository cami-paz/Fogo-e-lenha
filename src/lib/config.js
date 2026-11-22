// Conexión a la nube (Supabase). La clave "anon/publishable" es pública por diseño.
// Se puede cambiar al compilar con VITE_SUPABASE_URL y VITE_SUPABASE_KEY.
export const CLOUD = {
  url: import.meta.env.VITE_SUPABASE_URL || "https://lblhwlpozcfbeqgdfrpj.supabase.co",
  key: import.meta.env.VITE_SUPABASE_KEY || "",
};
