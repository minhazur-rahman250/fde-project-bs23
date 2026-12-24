import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Router } from 'express';

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
}
type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

/** Every route the running API answers, except the logger's catch-all. */
export function routesOf(app: NestExpressApplication): { method: Method; path: string }[] {
  const { router } = app.getHttpAdapter().getInstance() as { router: Router };
  return (router.stack as Layer[])
    .flatMap(({ route }) =>
      route
        ? Object.keys(route.methods).map((method) => ({
            method: method as Method,
            path: route.path,
          }))
        : [],
    )
    .filter(({ path }) => !path.includes('{*splat}'));
}
