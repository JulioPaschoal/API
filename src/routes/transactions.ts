import crypto from 'node:crypto';

import { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { knex } from '../database.js';
import { checkSessionIdExist } from '../middlewares/check-session-id-exist.js';

export async function transactionsRoutes(app: FastifyInstance) {
    // ROTA PARA LISTAR TODAS AS TRANSAÇÕES \\
    app.get('/', { preHandler: [checkSessionIdExist] }, async (request) => {
        const { sessionId } = request.cookies;
        const transactions = await knex('transactions')
            .where({ session_id: sessionId })
            .select('*');
        return { transactions };
    });

    // ROTA PARA LISTAR UMA TRANSAÇÃO ESPECÍFICA \\
    app.get(
        '/:id',
        { preHandler: [checkSessionIdExist] },
        async (request, reply) => {
            const { sessionId } = request.cookies;
            const getTransactionParamsSchema = z.object({
                id: z.string().uuid(),
            });
            const { id } = getTransactionParamsSchema.parse(request.params);
            const transaction = await knex('transactions')
                .where({ id, session_id: sessionId })
                .first();
            if (!transaction) {
                return reply
                    .status(404)
                    .send({ message: 'Transaction not found' });
            }
            return { transaction };
        },
    );

    // ROTA PARA LISTAR O RESUMO DAS TRANSAÇÕES \\
    app.get(
        '/summary',
        { preHandler: [checkSessionIdExist] },
        async (request) => {
            const { sessionId } = request.cookies;
            const summary = await knex('transactions')
                .where({ session_id: sessionId })
                .sum('amount', { as: 'amount' })
                .first();
            return { summary };
        },
    );

    // ROTA PARA CRIAR UMA TRANSAÇÃO \\
    app.post('/', async (request, reply) => {
        const createTransactionBodySchema = z.object({
            title: z.string(),
            amount: z.number(),
            type: z.enum(['credit', 'debit']),
        });
        const { title, amount, type } = createTransactionBodySchema.parse(
            request.body,
        );

        // PEGANDO O ID DA SESSÃO DO COOKIE \\
        let sessionId = request.cookies.sessionId;
        if (!sessionId) {
            sessionId = crypto.randomUUID();
            reply.cookie('sessionId', sessionId, {
                path: '/',
                maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
            });
        }
        await knex('transactions').insert({
            id: crypto.randomUUID(),
            title,
            amount: type === 'credit' ? amount : amount * -1,
            session_id: sessionId,
        });

        return reply.status(201).send();
    });
}
