import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`CampusLink API démarrée sur http://localhost:${env.PORT} (${env.NODE_ENV})`);
  if (!env.REQUIRE_EMAIL_VERIFICATION) {
    console.log('Note : REQUIRE_EMAIL_VERIFICATION=false (mode démo). Mets true en production.');
  }
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
