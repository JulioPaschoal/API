import crypto from 'node:crypto';

import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { app } from '../src/app.js';
import { knex } from '../src/database.js';

async function createTransaction(
    body: { title: string; amount: number; type: 'credit' | 'debit' },
    cookies?: string[],
) {
    const req = request(app.server).post('/transactions');
    if (cookies) req.set('Cookie', cookies);
    return req.send(body);
}

describe('Transactions routes', () => {
    beforeAll(async () => {
        await app.ready();
    });

    afterAll(async () => {
        await app.close();
        await knex.destroy();
    });

    beforeEach(async () => {
        await knex.migrate.rollback(undefined, true);
        await knex.migrate.latest();
    });

    describe('POST /transactions', () => {
        it('should be able to create a new transaction', async () => {
            await request(app.server)
                .post('/transactions')
                .send({ title: 'New transaction', amount: 5000, type: 'credit' })
                .expect(201);
        });

        it('should set a sessionId cookie when none is sent', async () => {
            const response = await createTransaction({
                title: 'New transaction',
                amount: 5000,
                type: 'credit',
            });

            const cookies = response.get('Set-Cookie') ?? [];
            expect(cookies).toEqual([expect.stringContaining('sessionId=')]);
        });

        it('should reuse the existing sessionId cookie', async () => {
            const first = await createTransaction({
                title: 'First',
                amount: 100,
                type: 'credit',
            });
            const cookies = first.get('Set-Cookie') ?? [];

            const second = await createTransaction(
                { title: 'Second', amount: 50, type: 'credit' },
                cookies,
            );
            expect(second.get('Set-Cookie')).toBeUndefined();

            const list = await request(app.server)
                .get('/transactions')
                .set('Cookie', cookies)
                .expect(200);
            expect(list.body.transactions).toHaveLength(2);
        });

        it('should store debit transactions with a negative amount', async () => {
            const response = await createTransaction({
                title: 'Debit transaction',
                amount: 2000,
                type: 'debit',
            });
            const cookies = response.get('Set-Cookie') ?? [];

            const list = await request(app.server)
                .get('/transactions')
                .set('Cookie', cookies)
                .expect(200);

            expect(list.body.transactions).toEqual([
                expect.objectContaining({
                    title: 'Debit transaction',
                    amount: -2000,
                }),
            ]);
        });
    });

    describe('GET /transactions', () => {
        it('should be able to list all transactions', async () => {
            const createResponse = await createTransaction({
                title: 'New transaction',
                amount: 5000,
                type: 'credit',
            });
            const cookies = createResponse.get('Set-Cookie') ?? [];

            const listResponse = await request(app.server)
                .get('/transactions')
                .set('Cookie', cookies)
                .expect(200);

            expect(listResponse.body.transactions).toEqual([
                expect.objectContaining({
                    id: expect.any(String),
                    title: 'New transaction',
                    amount: 5000,
                }),
            ]);
        });

        it('should return 401 without a sessionId cookie', async () => {
            await request(app.server).get('/transactions').expect(401);
        });

        it('should only list transactions from the current session', async () => {
            const userA = await createTransaction({
                title: 'User A transaction',
                amount: 100,
                type: 'credit',
            });
            const userB = await createTransaction({
                title: 'User B transaction',
                amount: 200,
                type: 'credit',
            });

            const listA = await request(app.server)
                .get('/transactions')
                .set('Cookie', userA.get('Set-Cookie') ?? [])
                .expect(200);
            const listB = await request(app.server)
                .get('/transactions')
                .set('Cookie', userB.get('Set-Cookie') ?? [])
                .expect(200);

            expect(listA.body.transactions).toEqual([
                expect.objectContaining({ title: 'User A transaction' }),
            ]);
            expect(listB.body.transactions).toEqual([
                expect.objectContaining({ title: 'User B transaction' }),
            ]);
        });
    });

    describe('GET /transactions/:id', () => {
        it('should be able to get a specific transaction', async () => {
            const createResponse = await createTransaction({
                title: 'New transaction',
                amount: 5000,
                type: 'credit',
            });
            const cookies = createResponse.get('Set-Cookie') ?? [];

            const listResponse = await request(app.server)
                .get('/transactions')
                .set('Cookie', cookies)
                .expect(200);
            const transactionId = listResponse.body.transactions[0].id;

            const getResponse = await request(app.server)
                .get(`/transactions/${transactionId}`)
                .set('Cookie', cookies)
                .expect(200);

            expect(getResponse.body.transaction).toEqual(
                expect.objectContaining({
                    id: transactionId,
                    title: 'New transaction',
                    amount: 5000,
                }),
            );
        });

        it('should return 401 without a sessionId cookie', async () => {
            await request(app.server)
                .get(`/transactions/${crypto.randomUUID()}`)
                .expect(401);
        });

        it('should return 404 when the transaction does not exist', async () => {
            const createResponse = await createTransaction({
                title: 'New transaction',
                amount: 5000,
                type: 'credit',
            });
            const cookies = createResponse.get('Set-Cookie') ?? [];

            const response = await request(app.server)
                .get(`/transactions/${crypto.randomUUID()}`)
                .set('Cookie', cookies)
                .expect(404);

            expect(response.body).toEqual({ message: 'Transaction not found' });
        });

        it('should not get a transaction from another session', async () => {
            const owner = await createTransaction({
                title: 'Owner transaction',
                amount: 5000,
                type: 'credit',
            });
            const ownerCookies = owner.get('Set-Cookie') ?? [];

            const intruder = await createTransaction({
                title: 'Intruder transaction',
                amount: 10,
                type: 'credit',
            });
            const intruderCookies = intruder.get('Set-Cookie') ?? [];

            const listResponse = await request(app.server)
                .get('/transactions')
                .set('Cookie', ownerCookies)
                .expect(200);
            const ownerTransactionId = listResponse.body.transactions[0].id;

            await request(app.server)
                .get(`/transactions/${ownerTransactionId}`)
                .set('Cookie', intruderCookies)
                .expect(404);
        });
    });

    describe('GET /transactions/summary', () => {
        it('should be able to get the summary', async () => {
            const createResponse = await createTransaction({
                title: 'Credit transaction',
                amount: 5000,
                type: 'credit',
            });
            const cookies = createResponse.get('Set-Cookie') ?? [];

            await createTransaction(
                { title: 'Debit transaction', amount: 2000, type: 'debit' },
                cookies,
            );

            const summaryResponse = await request(app.server)
                .get('/transactions/summary')
                .set('Cookie', cookies)
                .expect(200);

            expect(summaryResponse.body.summary).toEqual({ amount: 3000 });
        });

        it('should return 401 without a sessionId cookie', async () => {
            await request(app.server).get('/transactions/summary').expect(401);
        });

        it('should only sum transactions from the current session', async () => {
            const userA = await createTransaction({
                title: 'User A transaction',
                amount: 1000,
                type: 'credit',
            });
            await createTransaction({
                title: 'User B transaction',
                amount: 9999,
                type: 'credit',
            });

            const summaryResponse = await request(app.server)
                .get('/transactions/summary')
                .set('Cookie', userA.get('Set-Cookie') ?? [])
                .expect(200);

            expect(summaryResponse.body.summary).toEqual({ amount: 1000 });
        });
    });
});
