import crypto from 'node:crypto';

import { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { knex } from '../database.js';

export async function transactionsRoutes(app: FastifyInstance) {
    // ROTA PARA LISTAR TODAS AS TRANSAÇÕES \\
    app.get('/', async () => {
        const transactions = await knex('transactions').select('*');
        return { transactions };
    });

    // ROTA PARA LISTAR UMA TRANSAÇÃO ESPECÍFICA \\
    app.get('/:id', async (request, reply) => {
        const getTransactionParamsSchema = z.object({
            id: z.string().uuid(),
        });
        const { id } = getTransactionParamsSchema.parse(request.params);
        const transaction = await knex('transactions').where({ id }).first();
        if (!transaction) {
            return reply.status(404).send({ message: 'Transaction not found' });
        }
        return { transaction };
    });

    // ROTA PARA LISTAR O RESUMO DAS TRANSAÇÕES \\
    app.get('/summary', async () => {
        const summary = await knex('transactions')
            .sum('amount', { as: 'amount' })
            .first();
        return { summary };
    });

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
        await knex('transactions').insert({
            id: crypto.randomUUID(),
            title,
            amount: type === 'credit' ? amount : amount * -1,
        });

        return reply.status(201).send();
    });
}
