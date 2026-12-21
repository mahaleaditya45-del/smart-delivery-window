import 'dotenv/config';
import app from './app.js';
import { ensureInitialized } from './services/dataStore.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    const { mode } = await ensureInitialized();
    app.listen(PORT, () => {
      console.log(`Smart Delivery Window API running at http://localhost:${PORT}`);
      console.log(`Database mode: ${mode === 'mongodb' ? 'MongoDB Atlas' : 'In-Memory Demo Store (set MONGODB_URI in .env for Atlas)'}`);
    });
  } catch (err) {
    console.error('Failed to start API server:', err);
    process.exit(1);
  }
}

start();
