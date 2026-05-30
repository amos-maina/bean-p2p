
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';

export async function issueRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * POST /issues/report
   * Report a bug or issue
   */
  server.post<{ Body: { issueType: string; subject: string; description: string; email: string } }>(
    '/issues/report',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { issueType: string; subject: string; description: string; email: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { issueType, subject, description, email } = request.body;

        // Validate input
        if (!issueType || !subject || !description || !email) {
          return reply.code(400).send({ error: 'All fields are required' });
        }

        // In production, you might store this in a database
        // For now, just log it and send email
        console.log('[Issue Report]', {
          userId,
          issueType,
          subject,
          description,
          email,
          timestamp: new Date().toISOString(),
        });

        // TODO: Send email notification to support team
        // TODO: Store in database for tracking

        return reply.send({
          success: true,
          message: 'Issue reported successfully. Our team will investigate shortly.',
          ticketId: `BEAM-${Date.now()}`,
        });
      } catch (error) {
        console.error('Report issue error:', error);
        return reply.code(500).send({ error: 'Failed to report issue' });
      }
    }
  );

  /**
   * POST /feedback
   * Send general feedback
   */
  server.post<{ Body: { message: string; rating?: number } }>(
    '/feedback',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { message: string; rating?: number } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { message, rating } = request.body;

        if (!message) {
          return reply.code(400).send({ error: 'Message is required' });
        }

        console.log('[Feedback]', {
          userId,
          message,
          rating,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          message: 'Thank you for your feedback!',
        });
      } catch (error) {
        console.error('Send feedback error:', error);
        return reply.code(500).send({ error: 'Failed to send feedback' });
      }
    }
  );
}