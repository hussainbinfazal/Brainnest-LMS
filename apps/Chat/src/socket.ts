import { getIORedisClient, logger } from '@repo/shared/server';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { verifySocketToken } from './helpers/AuthHelpers/authHelpers';
import { createAdapter } from "@socket.io/redis-streams-adapter";
import { config } from './config/config';
import { registerChatHandlers } from './handlers/socketIoChatHandlers';
export interface SocketUser {
  id: string;
  email: string;
  name: string;
  role: string;
  // phoneNumber: string;
  // profileImage: string;
}

interface AuthenticatedSocket extends Socket {
  user?: SocketUser;
}

let io: Server | null = null;

export const initSocket = (httpServer: any) => {
  io = new Server(httpServer, {
    cors: {
      origin: config.CORS_ORIGINS,
      credentials: true,
    },
    adapter: createAdapter(getIORedisClient(config.REDIS_URL))
  });
  ///Auth Middleware(for handshake)
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        logger.error('Socket Authentication Error');
        return next(new Error('Authentication Token missing'));
      }

      socket.data.user = verifySocketToken(token);
      next();
    } catch (error: unknown) {
      logger.error('Socket Authentication Error', { error });
      next(new Error('Authentication Error'));
    }
  });
  //Connection (After Handshake)
  io.on('connection', (socket: AuthenticatedSocket) => {
    const user: SocketUser = socket.data.user;
    const redis = getIORedisClient(config.REDIS_URL)
    logger.info('Socket Connected', { socketId: socket.id });
    registerChatHandlers(io!, socket, redis)

    // Disconnect
    socket.on('disconnect', () => {
      logger.info('Socket disconnected', {
        socketId: socket.id,
        userId: user.id,
      });
    });

  });
}
