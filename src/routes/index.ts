import { Router } from 'express';
import mpesaRoutes from './mpesa';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'm-pesa-daraja-starter',
    timestamp: new Date().toISOString()
  });
});

router.use('/mpesa', mpesaRoutes);

export default router;
