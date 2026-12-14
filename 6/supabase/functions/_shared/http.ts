import { RoomServiceClient } from "npm:livekit-server-sdk@2.20.2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

export function json(body: object, status = 200) {
  return Response.json(body, { status, headers });
}

function secret(key: string) {
  const value = Deno.env.get(key);
  if (!value) throw new Error("Missing " + key);
  return value;
}

export function livekit() {
  const key = secret("LIVEKIT_API_KEY");
  const secretKey = secret("LIVEKIT_API_SECRET");
  const url = secret("LIVEKIT_URL").replace(/^wss:/, "https:");
  return { rooms: new RoomServiceClient(url, key, secretKey), key, secretKey };
}

export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST") return json({ error: "POST required" }, 405);
    try {
      return await handler(req);
    } catch (error) {
      console.error("Meeting service failure", error instanceof Error ? error.name : "unknown");
      return json({ error: "Meeting service unavailable" }, 502);
    }
  });
}
