import cookie from '@fastify/cookie';
import fastify from 'fastify';

import { env } from './env/index.js';
import { transactionsRoutes } from './routes/transactions.js';

const app = fastify();

app.register(cookie);
app.register(transactionsRoutes, { prefix: 'transactions' });

const PORT = Number(env.PORT);

try {
    await app.listen({ port: PORT });
    console.log(`http://localhost:${PORT}`);
} catch (error) {
    console.error(error);
    process.exit(1);
}
