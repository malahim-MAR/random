import { nanoid } from "npm:nanoid@6.0.2";
import { json, livekit, serve } from "../_shared/http.ts";

serve(async () => {
  const { rooms } = livekit();
  const room = await rooms.createRoom({
    name: nanoid(12),
    emptyTimeout: 600,
    departureTimeout: 30,
    maxParticipants: 10,
  });
  return json({ room: room.name }, 201);
});
