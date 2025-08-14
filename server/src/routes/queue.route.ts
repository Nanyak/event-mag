import { Router } from 'express';
import {
  startWorker,
  stopWorker,
  updateWorkerSettings,
  getQueueStats,
  getQueueUsers,
  processQueueBatch,
  clearQueue
} from '../controllers/queue.controller';


const queueRouter = Router();

// Worker control routes
queueRouter.post('/events/:eventId/queue/worker/start', startWorker);
queueRouter.post('/events/:eventId/queue/worker/stop', stopWorker);
queueRouter.put('/events/:eventId/queue/worker/settings', updateWorkerSettings);

// Queue status routes
queueRouter.get('/events/:eventId/queue/stats', getQueueStats);
queueRouter.get('/events/:eventId/queue/users', getQueueUsers);

// Queue action routes
queueRouter.post('/events/:eventId/queue/process', processQueueBatch);
queueRouter.post('/events/:eventId/queue/clear', clearQueue);

export default queueRouter; 