import cookieParser from 'cookie-parser';
import cors from 'cors';
import { configDotenv } from 'dotenv';
import express, { Request, Response } from 'express';
import { createServer } from 'http';

import { loggerMiddleware } from './middleware/logger.middleware';
import { authMiddleware } from './middleware/middleware';
import {
  chatRateLimiter,
  globalRateLimiter,
  messageRateLimiter,
} from './middleware/rate.middleware';
import chatRoutes from './routes/chat/chat.route';
import paymentRoutes from './routes/payment/payment.routes';
import { connectDB, getIORedisClient } from '@repo/shared/server';
import { config } from './config/config';
import mongoose from 'mongoose';
import { initSocket } from './socket';

// Export

configDotenv({ path: './.env' });

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);
app.use(express.json());
app.use(loggerMiddleware);
app.use(cookieParser());
app.use(globalRateLimiter);
app.use('/api/chat', authMiddleware, chatRateLimiter, chatRoutes);
app.use('/api/message', authMiddleware, messageRateLimiter, chatRoutes);
app.use('/api/chat/payemnt', authMiddleware, messageRateLimiter, paymentRoutes);
app.get('/', (res: Response) => {
  res.send('Chat Server is  running Successfully');
});
app.get('/health', (res: Response) => {
  res.send('Chat server is healthy & running');
});
await connectDB(config.MONGODB_URI).catch((error) => {
  console.error(error);
  process.exit(1)
});

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.listen(process.env.PORT, () => {
  console.log('Chat Server is running on port', process.env.PORT);
});
// const redis = getIORedisClient(config.REDIS_URL)
// const shutdown = async () => {
//   // stop accepting sockets and disconnect current ones
//   await io.close();
//   // close db connection
//   await mongoose.disconnect();
//   // close redis connections
//   redis.disconnect();
//   pubClient.disconnect();
//   subClient.disconnect();
//   // exit with success
//   process.exit(0);
// };
// // handle orchestrator stop signal
// process.on("SIGTERM", shutdown);
// // handle Ctrl+C in dev
// process.on("SIGINT", shutdown);