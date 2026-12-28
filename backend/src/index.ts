import { createApp } from "./app.js";
import { env } from "./env.js";
import { startRecurringJob } from "./modules/recurring/recurring.service.js";
import { startReminderJob } from "./modules/reminders/reminders.service.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`[mymoney-api] escuchando en el puerto ${env.PORT} (entorno: ${env.NODE_ENV})`);
});

startRecurringJob();
startReminderJob();
