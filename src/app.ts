import express from 'express';
import routes from './routes';
import requestIdMiddleware from './middleware/requestId';
import errorHandler from './middleware/errorHandler';

export const createApp = () => {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use('/api', routes);

  app.get('/', (_req, res) => {
    res.json({
      message: 'M-Pesa Daraja Starter API',
      docs: '/api/health'
    });
  });

  app.use(errorHandler);

  return app;
};

export type AppInstance = ReturnType<typeof createApp>;
