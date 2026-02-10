import { z } from 'zod';
import { insertUserSchema, users, sessions, vocabularies } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  users: {
    getByTelegramId: {
      method: 'GET' as const,
      path: '/api/users/:telegramId' as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    stats: {
      method: 'GET' as const,
      path: '/api/users/:telegramId/stats' as const,
      responses: {
        200: z.object({
          totalSessions: z.number(),
          totalMessages: z.number(),
          vocabularyCount: z.number(),
          lastSessionDate: z.string().nullable(),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
  sessions: {
    list: {
      method: 'GET' as const,
      path: '/api/users/:telegramId/sessions' as const,
      responses: {
        200: z.array(z.custom<typeof sessions.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/sessions/:id' as const,
      responses: {
        200: z.custom<typeof sessions.$inferSelect & { messages: any[] }>(),
        404: errorSchemas.notFound,
      },
    },
  },
  vocabularies: {
    list: {
      method: 'GET' as const,
      path: '/api/users/:telegramId/vocabularies' as const,
      responses: {
        200: z.array(z.custom<typeof vocabularies.$inferSelect>()),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
