require('dotenv').config();
const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const { globalRateLimiter } = require('./middleware/rateLimiter');
const { recorder, captureConsole, devRouter } = require('./middleware/activityLog');
captureConsole();

const listingsRouter      = require('./routes/listings');
const wtbRouter           = require('./routes/wtb');
const checkoutRouter      = require('./routes/checkout');
const offersRouter        = require('./routes/offers');
const adminRouter         = require('./routes/admin');
const profileRouter       = require('./routes/profile');
const ordersRouter        = require('./routes/orders');
const meRouter            = require('./routes/me');
const conversationsRouter = require('./routes/conversations');
const statsRouter         = require('./routes/stats');
const exploreRouter       = require('./routes/explore');
const { uploads: uploadsRouter, images: imagesRouter } = require('./routes/uploads');

const app = express();

app.set('trust proxy', 1); // correct client IPs for rate limiting behind a host's proxy
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '20kb' }));
app.use(recorder);
// development-only live activity page (http://localhost:4000/dev/activity), local requests only
app.use('/dev',               devRouter);
// public, read-only, cached images: served before the global rate limit (a page can show many photos)
app.use('/api/images',        imagesRouter);
app.use(globalRateLimiter);

app.use('/api/uploads',       uploadsRouter);
app.use('/api/listings',      listingsRouter);
app.use('/api/wtb',           wtbRouter);
app.use('/api/checkout',      checkoutRouter);
app.use('/api/offers',        offersRouter);
app.use('/api/admin',         adminRouter);
app.use('/api/profile',       profileRouter);
app.use('/api/orders',        ordersRouter);
app.use('/api/me',            meRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/stats',         statsRouter);
app.use('/api/explore',       exploreRouter);

app.get(['/health', '/api/health'], (_, res) => res.json({ status: 'ok', service: 'replay-api' }));
app.use((_, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error('[Error]', err);
  res.status(err.status || 500).json({ error: err.status && err.status < 500 ? err.message : 'Internal server error' });
});

// Vercel imports the app and handles requests itself; everywhere else it runs as a normal server.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`Re:Play API running on port ${PORT}`));
}

module.exports = app;
