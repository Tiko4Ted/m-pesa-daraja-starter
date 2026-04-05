import { Router } from 'express';
import { initiateStkPush } from '../controllers/stkPushController';
import { handleCallback, listCallbacks } from '../controllers/callbackController';

const router = Router();

router.post('/stkpush', initiateStkPush);
router.post('/callback', handleCallback);
router.get('/callbacks', listCallbacks);

export default router;
