import type { FastifyInstance } from 'fastify';
import { REALTIME_ROUTES } from '@bubies/shared';
import { getRealtimeHub, initRealtimeHub } from './hub.js';

export async function registerRealtime(app: FastifyInstance): Promise<void> {
  initRealtimeHub();

  app.get(
    REALTIME_ROUTES.stream,
    { logLevel: process.env.NODE_ENV === 'production' ? 'warn' : 'info' },
    async (request, reply) => {
      const hub = getRealtimeHub();
      if (!hub) {
        return reply.code(503).send({ error: 'realtime_unavailable' });
      }

      const origin = request.headers.origin;
      const allowOrigin =
        origin && origin !== 'null' ? origin : '*';

      reply.hijack();
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': allowOrigin,
        'X-Accel-Buffering': 'no',
      });
      reply.raw.write(': starcrew\n\n');

      const clientId = hub.addClient((chunk) => {
        reply.raw.write(chunk);
      });

      const ping = setInterval(() => {
        try {
          reply.raw.write(': ping\n\n');
        } catch {
          clearInterval(ping);
        }
      }, 25000);

      const cleanup = () => {
        clearInterval(ping);
        hub.removeClient(clientId);
      };

      request.raw.on('close', cleanup);
      request.raw.on('end', cleanup);
    },
  );
}
