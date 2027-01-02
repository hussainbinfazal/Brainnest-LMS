/**
 * Main entry point for the Chat Express.js + Socket.io server.
 *
 * This file:
 * - Loads environment variables
 * - Configures Express middleware (CORS, JSON parsing, cookies)
 * - Sets up authentication and rate limiting
 * - Registers API routes
 * - Initializes MongoDB connection
 * - Initializes Socket.io for real-time chat
 * - Starts the HTTP server
 *
 * @module ChatServer
 */

import { configDotenv } from 'dotenv';
configDotenv({ path: './.env' });
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Request, Response } from 'express';
import { createServer } from 'http';

import { authMiddleware } from './middleware/chat-auth.middleware';
import {
  chatRateLimiter,
  globalRateLimiter,
  messageRateLimiter,
} from './middleware/rate.middleware';
import chatRoutes from './routes/chat/chat.public.route';
import messageRoutes from './routes/message/message.route';
import paymentRoutes from './routes/payment/payment.routes';
import { connectDB, getIORedisClient, loggerMiddleware } from '@repo/shared/server';
import { config } from './config/config';
import mongoose from 'mongoose';
import { initSocket } from './socket';
import chatInternalRoutes from './routes';
import chatRoomPublicRoutes from './routes/chat/chat.public.route';

/**
 * Express application instance with all middleware and routes configured.
 */
const app = express();

/**
 * CORS configuration allowing requests from configured origins.
 *
 * - origin: Uses config.CORS_ORIGINS (array of allowed origins from environment)
 * - methods: Allows GET, POST, PUT, DELETE
 * - allowedHeaders: Allows Content-Type and Authorization headers
 * - credentials: true - allows cookies/auth headers to be sent
 */
app.use(
  cors({
    // origin: process.env.CLIENT_URL,
    origin: config.CORS_ORIGINS,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);

/**
 * Middleware stack:
 * 1. express.json() - parses JSON request bodies
 * 2. cookieParser() - parses cookies from requests
 */
app.use(express.json());
app.use(cookieParser());

/**
 * API route registration with authentication and rate limiting.
 *
 * All routes require authentication via authMiddleware.
 * Additional rate limiting is applied per route type.
 */
app.use('/api/chat', authMiddleware, chatRateLimiter, chatRoutes);
app.use('/api/message', authMiddleware, messageRateLimiter, messageRoutes);
app.use('/api/chat/payemnt', authMiddleware, messageRateLimiter, paymentRoutes);

/**
 * Health check / root endpoint.
 * Returns a simple success message to verify the server is running.
 */
app.get('/', (res: Response) => {
  res.send('Chat Server is  running Successfully');
});

/**
 * Internal routes for inter-service communication.
 * Used by other services (web, worker) to call chat service endpoints.
 */
app.use('/internal', chatInternalRoutes);
app.use('/api', chatRoomPublicRoutes);

/**
 * Connect to MongoDB before starting the server.
 * Uses the MONGODB_URI from the config module.
 */
await connectDB(config.MONGODB_URI);

/**
 * Create HTTP server from Express app and initialize Socket.io.
 * The HTTP server is needed for Socket.io to attach to.
 */
const httpServer = createServer(app);
initSocket(httpServer);

/**
 * Start the HTTP server listening on the configured port.
 *
 * Note: The PORT should be set in environment variables.
 * Default development port is typically 3001 or 4000.
 */
httpServer.listen(process.env.PORT, () => {
  console.log('Chat Server is running on port', process.env.PORT);
});

/**
 * Graceful shutdown handlers (commented out).
 *
 * These would handle:
 * - Closing Socket.io connections
 * - Disconnecting from MongoDB
 * - Disconnecting Redis connections
 * - Exiting the process cleanly
 *
 * Uncomment and implement for production deployment.
 */
/*
const redis = getIORedisClient(config.REDIS_URL);
const shutdown = async () => {
  // Stop accepting sockets and disconnect current ones
  await io.close();
  // Close DB connection
  await mongoose.disconnect();
  // Close Redis connections
  redis.disconnect();
  pubClient.disconnect();
  subClient.disconnect();
  // Exit with success
  process.exit(0);
};
// Handle orchestrator stop signal
process.on("SIGTERM", shutdown);
// Handle Ctrl+C in dev
process.on("SIGINT", shutdown);
*/