import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import 'dotenv/config';
import { authRoutes } from './routes/auth';
import { transactionRoutes } from './routes/transactions';
import { disconnectPrisma } from './utils/prisma';
import { deviceRoutes } from './routes/devices';
import { mpesaRoutes } from './routes/mpesa';
import { mpesaWebhookRoutes } from './routes/mpesaWebhook';
import { settingsRoutes } from './routes/settings';
import { issueRoutes } from './routes/issues';
import { notificationRoutes } from './routes/notifications';

const PORT = parseInt(process.env.PORT || '3000');
const HOST = '0.0.0.0';

async function start() {
  const server = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  // Security middleware
  await server.register(fastifyHelmet);

  // CORS
  await server.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  });

  // JWT
  await server.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'change-me-in-production',
    sign: {
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    },
  });

  // Routes
  await authRoutes(server);
  await transactionRoutes(server);
  await deviceRoutes(server);
  await notificationRoutes(server);
  await mpesaRoutes(server);
  await mpesaWebhookRoutes(server);
  await settingsRoutes(server);
  await issueRoutes(server);

  // Health check
  server.get('/health', async (request, reply) => {
    return { status: 'ok' };
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await server.close();
    await disconnectPrisma();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    await server.close();
    await disconnectPrisma();
    process.exit(0);
  });

  try {
    await server.listen({ port: PORT, host: HOST });
    console.log(`✅ Server running at http://${HOST}:${PORT}`);
    console.log(`🔍 Frontend should be configured to POST/GET to http://localhost:${PORT}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

start();
