import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env.js';
import { aiRouter } from './routes/aiRoutes.js';

const app = express();

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
  }),
);

app.use(express.json({ limit: '100kb' }));

app.use('/api', aiRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint tidak ditemukan.',
    },
  });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if ('type' in err && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Ukuran payload melebihi batas maksimum (100KB).',
      },
    });
    return;
  }

  console.error('Unhandled server error:', err.name);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Terjadi kesalahan internal pada server.',
    },
  });
});

app.listen(env.PORT, () => {
  console.log(
    `[StudyTrack Backend] Berjalan di http://localhost:${env.PORT} (${env.NODE_ENV}) | Gemini: ${
      env.isGeminiConfigured ? `Aktif (${env.GEMINI_MODEL})` : 'Belum dikonfigurasi'
    }`,
  );
});
