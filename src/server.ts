import { app } from './app.js';
import { env } from './env/index.js';

const PORT = Number(env.PORT);

try {
    await app.listen({ port: PORT });
    console.log(`http://localhost:${PORT}`);
} catch (error) {
    console.error(error);
    process.exit(1);
}
