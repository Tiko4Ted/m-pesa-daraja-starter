import env from './config/env';
import { createApp } from './app';
import logger from './logger';

const app = createApp();
const { port, nodeEnv } = env;

app.listen(port, () => {
  logger.info({ port, nodeEnv }, 'API server ready');
});
