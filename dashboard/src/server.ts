import express from 'express';
import path from 'path';
import { router } from './router';

const app = express();
const PORT = process.env.PORT ?? 3847;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(router);

// SPA fallback
app.get('/{*path}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\ndailyPing dashboard → http://localhost:${PORT}\n`);
});
