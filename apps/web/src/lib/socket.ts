import { ClientToServerEvents, ServerToClientEvents } from "@/types/client";
import { io, Socket } from "socket.io-client";
import { logger } from "@repo/shared/server";

/**
 * Singleton socket instance for the application.
 *
 * Uses a module-level variable to maintain a single connection across
 * the entire app lifecycle. Connection is established lazily when
 * first requested via connectSocket() or getSocket().
 *
 * @type {Socket<ServerToClientEvents, ClientToServerEvents> | null}
 * @private
 */
let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

/**
 * Creates and configures the Socket.io client connection.
 *
 * This function:
 * - Initializes the socket if not already created
 * - Configures transport, auth, and reconnection settings
 * - Sets up connection event listeners for logging
 * - Returns the socket instance
 *
 * Connection configuration:
 * - Transport: WebSocket only (no polling fallback)
 * - Auto-connect: false (manual connection when chat screen mounts)
 * - Auth: Function that fetches a fresh 5-minute token from /api/chat/token
 * - Reconnection: enabled with exponential backoff (1s initial, 10 attempts)
 *
 * @param userId - The user's ID to include in authentication
 * @returns The configured Socket.io client instance
 *
 * @example
 * // In a chat component
 * const socket = connectSocket(user.id);
 * socket.on('message:new', (msg) => { ... });
 *
 * @complexity O(1) - Creates socket instance once
 *
 * @note The auth function is called on every connection attempt (including reconnects),
 *       ensuring a fresh token is used each time.
 */
export const connectSocket = (
  userId: string
): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socket) {
    socket = io({
      // path: "/api/socket",
      transports: ["websocket"],
      // we call connect() ourselves when a chat screen mounts
      autoConnect: false,
      // auth as a FUNCTION: runs on every connection attempt
      // This fetches a fresh token from the Next.js API route
      auth: (cb) => {
        // ask our Next.js route for a new 5-minute token
        fetch("/api/chat/token", { method: "POST" })
          // parse the JSON body
          .then((r) => r.json())
          // hand the token to socket.io
          .then((d) => cb({ token: d.token }))
          // on failure send empty auth, server rejects it and
          // "connect_error" fires (no silent hang)
          .catch(() => cb({}));
      },

      // Reconnection settings
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    // Optional: listen to connection event
    socket.on("connect", () => {
      logger.info("Connected to socket", { socketId: socket?.id });
      // Test event - can be removed in production
      socket?.emit("testEvent", { hello: "world" });
    });

    socket.on("connect_error", (err: any) => {
      logger.error("Socket connection error:", err.message);
    });
  }

  return socket;
};

/**
 * Retrieves the existing socket instance without creating a new one.
 *
 * Use this when you need access to the socket but don't want to
 * trigger connection (e.g., in cleanup functions or other hooks).
 *
 * @returns The socket instance or null if not yet initialized
 *
 * @example
 * // In a cleanup effect
 * const socket = getSocket();
 * if (socket) socket.off('message:new', handler);
 */
export const getSocket = (): Socket<
  ServerToClientEvents,
  ClientToServerEvents
> | null => socket;

export default socket;