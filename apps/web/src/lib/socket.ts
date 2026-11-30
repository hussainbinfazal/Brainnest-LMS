import { ClientToServerEvents, ServerToClientEvents } from "@/types/client";
import { io, Socket } from "socket.io-client";
import { logger } from "@repo/shared/server";

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export const connectSocket = (
  userId: string
): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socket) {
    socket = io({
      // path: "/api/socket",
      transports: ["websocket"],
      // we call connect() ourselves when a chat screen mounts
      autoConnect: false,
      // auth as a FUNCTION: runs 
      // auth: {
      //   userId, // ✅ This matches the server-side `handshake.auth.userId`
      // },
      auth: (cb) => {
        // ask our Next.js route for a new 5-minute token
        fetch("/api/chat/token", { method: "POST" })
          // parse the JSON body
          .then((r) => r.json())
          // hand the token to socket.io
          .then((d) => cb({ token: d.token }))
          // on failure send empty auth, server rejects it and "connect_error" fires (no silent hang)
          .catch(() => cb({}));
      },

      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    // Optional: listen to connection event
    socket.on("connect", () => {
      logger.info("Connected to socket", { socketId: socket?.id });
      socket?.emit("testEvent", { hello: "world" });
    });

    socket.on("connect_error", (err: any) => {
      logger.error("Socket connection error:", err.message);
    });
  }

  return socket;
};
export const getSocket = (): Socket<
  ServerToClientEvents,
  ClientToServerEvents
> | null => socket;

export default socket;
