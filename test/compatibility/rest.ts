import assert from 'node:assert/strict';
import { check } from './app';

for (const pkg of ['@nestjs/graphql', 'graphql', '@apollo/server']) {
  assert.throws(() => require.resolve(pkg), { code: 'MODULE_NOT_FOUND' });
}
void check();
