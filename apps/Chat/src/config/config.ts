import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
    PORT: z.coerce.number().default(1000),
    MONGODB_URI: z.string().min(1),
    REDIS_URL: z.string().min(1),
    SOCKET_JWT_SECRET: z.string().min(32),
    CORS_ORIGINS: z.string().default('http://localhost:3000'),
})

export const config = schema.parse(process.env)