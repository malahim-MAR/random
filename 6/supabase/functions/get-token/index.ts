import { AccessToken } from "npm:livekit-server-sdk@2.20.2";
import { nanoid } from "npm:nanoid@6.0.2";
import { json, livekit, serve } from "../_shared/http.ts";

serve(async (req) => {
  const body = await req.json().catch(() => null);
  const room = body?.room;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (typeof room !== "string" || !/^[\w-]{12}$/.test(room) ||
      !name || name.length > 64 || /[\p{Cc}\p{Cs}]/u.test(name) || !/[^\p{Cf}\p{Z}]/u.test(name)) {
    return json({ error: "Invalid room or name" }, 400);
  }

  const { rooms, key, secretKey } = livekit();
  const matches = await rooms.listRooms([room]);
  if (!matches.some((item) => item.name === room)) {
    return json({ error: "Meeting has ended or link is invalid" }, 404);
  }

  const token = new AccessToken(key, secretKey, { identity: nanoid(), name, ttl: 120 });
  token.addGrant({ room, roomJoin: true, canPublishData: false });
  return json({ token: await token.toJwt() });
});
