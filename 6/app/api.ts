import { createClient, FunctionsHttpError } from "@supabase/supabase-js";

export const serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;
export const roomPattern = /^[\w-]{12}$/;

export async function invoke(fn: "create-room" | "get-token", body: Record<string,string>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !serverUrl?.startsWith("wss://")) {
    throw new Error("Meeting service is not configured. Check the Supabase and LiveKit settings.");
  }
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await client.functions.invoke(fn, { body, timeout: 15000 });
  if (error instanceof FunctionsHttpError && fn === "get-token" && error.context.status === 404) {
    const result = await error.context.json().catch(() => null);
    if (result?.error === "Meeting has ended or link is invalid") return null;
  }
  const value = fn === "create-room" ? data?.room : data?.token;
  if (error || typeof value !== "string" || !value || (fn === "create-room" && !roomPattern.test(value))) {
    throw new Error("Couldn’t reach the meeting service. Please try again.");
  }
  return value;
}
