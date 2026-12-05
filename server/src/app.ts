import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { issueCsrf, verifyCsrf } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { globalLimiter } from './middleware/rateLimit.js';
import aiRoutes from './routes/ai.routes.js';
import authRoutes from './routes/auth.routes.js';
import messagesRoutes from './routes/messages.routes.js';
import publicationsRoutes from './routes/publications.routes.js';
import usersRoutes from './routes/users.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet()); // en-têtes de sécurité (CSP, HSTS, nosniff, etc.)
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', globalLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/api/csrf', issueCsrf);
  app.use('/api', verifyCsrf); // toute requête qui modifie des données exige le jeton CSRF

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/publications', publicationsRoutes);
  app.use('/api/messages', messagesRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
