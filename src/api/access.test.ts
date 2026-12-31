import express from 'express';
import { describe, expect, it } from 'vitest';
import { mountApi, PluginRouter } from './router';

/**
 * Route access levels (§9): which routes the plugin opens to readonly logins
 * through SignalK's router.access(), and which stay on the plain (admin-only)
 * router.
 */

/** "GET /api/tasks" etc. for every route registered on an Express router. */
function routesOf(router: express.Router): string[] {
  return router.stack.flatMap((layer) => {
    const route = layer.route as
      { path: string; methods: Record<string, boolean> } | undefined;
    if (!route) return [];
    return Object.keys(route.methods).map(
      (m) => `${m.toUpperCase()} ${route.path}`,
    );
  });
}

describe('route access levels', () => {
  it('declares exactly the GET routes readonly, the rest stay admin-only', () => {
    const plain = express.Router();
    const readonly = express.Router();
    const levels: string[] = [];
    const router: PluginRouter = Object.assign(plain, {
      access: (level: 'readonly' | 'readwrite') => {
        levels.push(level);
        return readonly;
      },
    });

    mountApi(router, () => null);

    expect(new Set(levels)).toEqual(new Set(['readonly']));
    expect(routesOf(readonly).sort()).toEqual([
      'GET /api/health',
      'GET /api/logs',
      'GET /api/logs/:id/files',
      'GET /api/logs/:id/files/:fileId',
      'GET /api/stats',
      'GET /api/tags',
      'GET /api/tasks',
      'GET /api/tasks/:slug',
      'GET /api/tasks/:slug/files',
      'GET /api/tasks/:slug/files/:id',
      'GET /api/tasks/:slug/logs',
    ]);
    const adminOnly = routesOf(plain);
    expect(adminOnly).toHaveLength(11);
    expect(adminOnly.filter((r) => r.startsWith('GET'))).toEqual([]);
  });

  it('registers every route on the plain router when access() is missing', () => {
    const plain = express.Router();
    mountApi(plain, () => null);
    expect(routesOf(plain)).toHaveLength(22);
  });
});
