import { getIORedisClient, logger } from '@repo/shared/server';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { verifySocketToken } from './helpers/AuthHelpers/authHelpers';
import { createAdapter } from "@socket.io/redis-streams-adapter";
import { config } from './config/config';
import { registerChatHandlers } from './handlers/socketIoChatHandlers';

/**
 * User data attached to authenticated socket connections.
 *
 * @interface SocketUser
 * @property {string} id - User's MongoDB ObjectId
 * @property {string} email - User's email address
 * @property {string} name - User's display name
 * @property {string} role - User's role (student, instructor, admin)
 */
export interface SocketUser {
  id: string;
  email: string;
  name: string;
  role: string;
  // phoneNumber: string;
  // profileImage: string;
}

/**
 * Extended Socket type with attached user data.
 *
 * After successful authentication, the socket's data property
 * contains the decoded SocketUser.
 *
 * @interface AuthenticatedSocket
 * @extends Socket
 * @property {SocketUser} [data.user] - Authenticated user data
 */
interface AuthenticatedSocket extends Socket {
  user?: SocketUser;
}

/**
 * Singleton Socket.io server instance.
 *
 * @type {Server | null}
 * @private
 */
let io: Server | null = null;

/**
 * Initializes the Socket.io server with HTTP server.
 *
 * This function:
 * - Creates a new Server instance attached to the HTTP server
 * - Configures CORS for the frontend origin
 * - Sets up Redis adapter for horizontal scaling (multi-server support)
 * - Registers authentication middleware for handshake
 * - Registers connection event handlers
 * - Registers chat event handlers (rooms, messages, typing)
 *
 * @param httpServer - The Node.js HTTP server from Express (createServer(app))
 *
 * @example
 * // In Chat app entry point
 * import { createServer } from 'http';
 * import { initSocket } from './socket';
 *
 * const httpServer = createServer(app);
 * initSocket(httpServer);
 *
 * httpServer.listen(PORT, () => console.log(`Server on ${PORT}`));
 *
 * @complexity O(1) - One-time initialization
 *
 * @note Uses Redis adapter for multi-server deployments.
 *       Messages published on one server are delivered to clients
 *       connected to other servers via Redis pub/sub.
 */
export const initSocket = (httpServer: any) => {
  io = new Server(httpServer, {
    cors: {
      origin: config.CORS_ORIGINS,
      credentials: true,
    },
    // Redis adapter enables horizontal scaling
    // All servers share the same Redis instance for message routing
    adapter: createAdapter(getIORedisClient(config.REDIS_URL))
  });

  /// Auth Middleware (for handshake)
  // Validates JWT token during WebSocket handshake
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      // Extract token from handshake auth (sent by client in auth function)
      const token = socket.handshake.auth.token;
      if (!token) {
        logger.error('Socket Authentication Error');
        return next(new Error('Authentication Token missing'));
      }

      // Verify token and attach user to socket.data
      socket.data.user = verifySocketToken(token);
      next();
    } catch (error: unknown) {
      logger.error('Socket Authentication Error', { error });
      next(new Error('Authentication Error'));
    }
  });

  // Connection Event (After Handshake)
  // Called when a client successfully connects and authenticates
  io.on('connection', (socket: AuthenticatedSocket) => {
    // Retrieve authenticated user from socket data
    const user: SocketUser = socket.data.user;
    const redis = getIORedisClient(config.REDIS_URL)
    logger.info('Socket Connected', { socketId: socket.id });

    // Register all chat event handlers (join, leave, message, typing, etc.)
    registerChatHandlers(io!, socket, redis)

    // Disconnect handler - cleanup and logging
    socket.on('disconnect', () => {
      logger.info('Socket disconnected', {
        socketId: socket.id,
        userId: user.id,
      });
    });

  });
}