import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import postsRouter from './routes/posts.js';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'database unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});

app.use('/api/posts', postsRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.', errors: [] });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({
      message: 'Request body contains invalid JSON.',
      errors: [{ field: 'body', message: 'Send a valid JSON object.' }],
    });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Please correct the invalid fields.',
      errors: Object.values(error.errors).map((item) => ({ field: item.path, message: item.message })),
    });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({
      message: 'A request value has an invalid format.',
      errors: [{ field: error.path, message: 'Value has an invalid format.' }],
    });
  }
  console.error('Request failed:', error.message);
  return res.status(500).json({ message: 'Something went wrong. Please try again.', errors: [] });
});

async function start() {
  if (!process.env.MONGO_URI) {
    console.error('MongoDB is not configured. Add your own MONGO_URI to server/.env, then restart the server.');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (error) {
    console.error('Could not connect to MongoDB. Check MONGO_URI, your database credentials, and network access in server/.env.');
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(`ContentCalendar API is running on port ${port}.`);
  });
}

start();
