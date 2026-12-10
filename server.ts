import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { apiApp } from './src/server/apiRouter';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 3001;

const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: data: https:; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://vitals.vercel-insights.com https://va.vercel-scripts.com; worker-src 'self' blob:; frame-src 'self' https://js.stripe.com https://checkout.stripe.com https://hooks.stripe.com; object-src 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'";

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  next();
});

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
