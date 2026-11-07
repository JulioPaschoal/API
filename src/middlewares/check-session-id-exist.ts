import { FastifyReply, FastifyRequest } from 'fastify';

export async function checkSessionIdExist(
    request: FastifyRequest,
    reply: FastifyReply,
) {
    // PEGANDO O ID DA SESSÃO DO COOKIE \\
    const sessionId = request.cookies.sessionId;
    if (!sessionId) {
        return reply.status(401).send({ error: 'Unauthorized' });
    }
}
