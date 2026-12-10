import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { apiApp } from './src/server/apiRouter';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 3001;

// Mount API routes (apiApp handles /api/* paths internally)
app.use(apiApp);

// Serve static assets from dist in production
const distPath = path.resolve(process.cwd(), 'dist');
app.use(
  express.static(distPath, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.mp4')) {
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Type', 'video/mp4');
      }
    },
  })
);

// Serve Bingaa PDF asset
app.get('/assets/Bing*.pdf', (_req, res) => {
  const distFile = path.resolve(distPath, 'assets/Bingaa.pdf');
  const pubFile = path.resolve(process.cwd(), 'public/assets/Bingaa.pdf');
  res.sendFile(fs.existsSync(distFile) ? distFile : pubFile);
});

// Serve Bingaa Cover asset
app.get('/assets/Bing*Cover*', (_req, res) => {
  const distFile = path.resolve(distPath, 'assets/BingaaCover.png');
  const pubFile = path.resolve(process.cwd(), 'public/assets/BingaaCover.png');
  res.sendFile(fs.existsSync(distFile) ? distFile : pubFile);
});

// Explicitly block direct public URL probes for protected vault archives
app.all(
  ['/private_vault/*', '/SillowTemplate.logicx.zip', '/Dont_Need_Vocals.zip', '/*.zip', '/*.logicx'],
  (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet, noai, noimageai');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      error: 'Protected Vault archives are not publicly accessible.',
    });
  }
);

// Fallback to index.html for SPA routing
app.get('*', (_req, res) => {
  res.sendFile(path.resolve(distPath, 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`[API Server] Running at http://localhost:${PORT}`);
});
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

export { app };
