import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import chargersRouter from './routes/chargers';
import calculateRouter from './routes/calculate';
import compareRouter from './routes/compare';
import availabilityRouter from './routes/availability';
import tripRouter from './routes/trip';
import authRouter from './routes/auth';
import carsRouter from './routes/cars';
import metaRouter from './routes/meta';
import reportsRouter from './routes/reports';
import playbooksRouter from './routes/playbooks';
import panicRouter from './routes/panic';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:8081';

app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST'],
  })
);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'voltly-api', version: '2.0' });
});

app.use('/api/chargers', chargersRouter);
app.use('/api/calculate', calculateRouter);
app.use('/api/compare', compareRouter);
app.use('/api/availability', availabilityRouter);
app.use('/api/trip', tripRouter);
app.use('/api/auth', authRouter);
app.use('/api/cars', carsRouter);
app.use('/api', metaRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/playbooks', playbooksRouter);
app.use('/api/panic', panicRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`EV Companion API running on http://localhost:${PORT}`);
});
