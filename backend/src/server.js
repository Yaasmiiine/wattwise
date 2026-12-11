import { createApp } from './app.js';
import { PORT } from './config.js';
import { load } from './store.js';

load();
const app = createApp();

app.listen(PORT, () => {
  console.log(`[wattwise] API démarrée sur http://localhost:${PORT} (données simulées)`);
});
