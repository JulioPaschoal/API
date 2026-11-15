import cookie from '@fastify/cookie';
import fastify from 'fastify';

import { transactionsRoutes } from './routes/transactions.js';

export const app = fastify();

app.register(cookie);

// MIDDLEWARE GLOBAL \\
app.addHook('preHandler', async (request) => {
    console.log(`[${request.method}] ${request.url}`);
});
app.register(transactionsRoutes, { prefix: 'transactions' });
