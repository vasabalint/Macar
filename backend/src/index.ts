import { createApp } from './app';

const { app } = createApp();

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`Macar Full-Stack API running on http://localhost:${PORT}/api/v1`);
  console.log(`HTML Greeting: http://localhost:${PORT}/api/v1/greeting`);
  console.log(`Health Check:  http://localhost:${PORT}/api/v1/health`);
  console.log('====================================================');
});
