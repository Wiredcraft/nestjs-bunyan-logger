import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Controller, DynamicModule, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Bunyan, Logger, LoggerModule } from '@wiredcraft/nestjs-bunyan-logger';

const fromLogger = createRequire(
  require.resolve('@wiredcraft/nestjs-bunyan-logger'),
);
for (const peer of ['@nestjs/common', '@nestjs/core']) {
  assert.equal(fromLogger.resolve(peer), require.resolve(peer));
}

@Controller()
class AppController {
  constructor(@Logger() private readonly logger: Bunyan) {}

  @Get('items/:id')
  hello() {
    return this.logger.fields.name;
  }
}

export async function check(graphql?: DynamicModule) {
  const logger: DynamicModule = graphql
    ? LoggerModule.forRoot({ name: 'sync' })
    : LoggerModule.forRootAsync({
        useFactory: async () => ({ name: 'async' }),
      });

  @Module({
    imports: graphql ? [logger, graphql] : [logger],
    controllers: [AppController],
  })
  class AppModule {}

  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    const response = graphql
      ? await fetch(`${url}/graphql`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: '{ hello }' }),
        })
      : await fetch(`${url}/items/123`);
    assert.equal(response.status, 200);
    if (graphql)
      assert.deepEqual(await response.json(), { data: { hello: 'hello' } });
    else assert.equal(await response.text(), 'async');
  } finally {
    await app.close();
  }
}
