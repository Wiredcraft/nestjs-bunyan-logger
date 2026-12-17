# Description

A logger module for [Nestjs](https://github.com/nestjs/nest), built on top of [node-bunyan](https://github.com/trentm/node-bunyan).

# Features

- A global Bunyan logger provider can be used in controllers and services.
- Automatically log request/response with `request-id`, `timestamp`, `status-code`, etc.

# Usage

## Installation

| Logger | NestJS | Node.js | Optional `@nestjs/graphql` |
| --- | --- | --- | --- |
| 4.x | 11 | 20+ | 13.x |
| 4.x | 12 | 22.12+ | 14.x |
| 3.x | 10 | 18+ | Installed automatically |

Node.js 26 is supported with both NestJS 11 and 12. CI tests REST and GraphQL applications on both combinations.

### Migrating from 3.x

Upgrade your app's `@nestjs/common`, `@nestjs/core` and `@nestjs/platform-express`
to the same supported major before installing v4. Keep `reflect-metadata` 0.2.2+
and RxJS 7.8.1+ in the app. The logger shares these dependencies with your app.
`LoggerModule.forRoot()`, `forRootAsync()` and `@Logger()` keep their existing APIs.

REST-only apps need no GraphQL packages. For GraphQL, install the matching
`@nestjs/graphql` major from the table and a compatible driver. NestJS 12 is
ESM, so use a Node.js release that supports loading ESM from CommonJS.
If you see a `DynamicModule` type mismatch, run `npm ls @nestjs/common @nestjs/core`
and check for conflicting framework versions. NestJS 10 apps should stay on logger 3.x.

### Yarn

```
yarn add @wiredcraft/nestjs-bunyan-logger
```

### NPM

```
npm install @wiredcraft/nestjs-bunyan-logger --save
```

## Integration

1. Import `LoggerModule` in the root App module, this provides initialized bunyan logger instance that is available to other modules by injection.

```typescript
import { Module } from '@nestjs/common';
import { LoggerConfig, LoggerModule } from '@wiredcraft/nestjs-bunyan-logger';
import configuration from './src/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
    }),
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        return configService.get<LoggerConfig>('logger', { infer: true });
      },
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

A sample configuration file is as below,

```typescript
export default () => ({
  logger: {
    name: 'awesome-app',
    level: 'info', // default log level will be `info` if not specified
    streamType: 'FILE' | 'STDOUT',
    path: './logs/app.log', // only available for `FILE` streamType
    excludeReqPath: '/health', // the path that you want to skip logging
  },
});
```

2. Inject the logger instance to your service and use it as you want.

```typescript
import { Injectable } from '@nestjs/common';
import { Logger, Bunyan } from '@wiredcraf/nestjs-bunyan-logger';

@Injectable()
export class CatService {
  constructor(@Logger() private logger: Bunyan) {}
}
```

## Transformers Option

![image](./docs/images/transformers-workflow.png)

`transformers` is a config option that could allow the user to specify a list of customized transform rules to apply to each log entry. The current library supports three types of transformers: `constant`, `clone` and `map`.

### Constant

`constant` type allows the user to copy a **object type** constant directly to the log entry. An example is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [{ constant: { customField: '123' } }],
};

logger.info({ originalField: 'abc' });

// The above will generate the following log entry:
//  {
//    originalField: 'abc',
//    customField: '123'
//  }
```

### Clone

`clone` type allows the user to copy value from one fieldname to the specified fieldname with the following rules:

- The original field is not removed from the log entry
- Only one embed level is allowed in new Fieldname specification

An example is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [{ clone: { originalField: 'newField' } }],
};

logger.info({ originalField: 'abc' });

// The above will generate the following log entry:
//  {
//    originalField: 'abc',
//    newField: 'abc'
//  }
```

An one embed level example is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [{ clone: { originalField: 'newParent.newField' } }],
};

logger.info({ originalField: 'abc' });

// The above will generate the following log entry:
//  {
//    originalField: 'abc',
//    newParent: {
//      {
//        newField: 'abc'
//      }
//    }
//  }
```

### Map

`map` type allows the user to apply a map value or a map function to the target field and replace the field value with the mapped value with the following rules:

- only one embed level is allowed for original field name specification

An example of simple map value is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [{ map: { originalField: 'new-value' } }],
};

logger.info({ originalField: 'abc' });

// The above will generate the following log entry:
//  {
//    originalField: 'new-value',
//  }
```

An example of map function is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [
    { map: { originalField: (oldValue) => oldValue + 'transformed' } },
  ],
};

logger.info({ originalField: 'abc' });

// The above will generate the following log entry:
//  {
//    originalField: 'abctransformed',
//  }
```

An one embed level example is as follows:

```js
const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers: [
    { map: { ['originalParentField.originalField']: 'new-value' } },
  ],
};

logger.info({
  originalParentField: {
    originalField: 'abc',
  },
});

// The above will generate the following log entry:
// {
//   originalParentField: {
//    originalField: 'new-value',
//   },
// }
```

### Multiple transformers

Multiple transformers are applied in the order as they are specified in the `transformers` option. An example is as follows:

```js
const transformers = [
  {
    constant: { customField: 'custom-value' },
  },
  {
    clone: { originalField: 'backupField' },
  },
  {
    map: { originalField: (oldValue) => oldValue + 'transformed' },
  },
];

const options: LoggerConfig = {
  name: 'test-app',
  streamType: 'STDOUT',
  transformers,
};

logger.info({ originalField: 'original-value' });

// The above will generate the following log entry:
// {
//   originalField: 'original-value-transformed',
//   backupField: 'original-value',
//   customField: 'custom-value'
// }
```

# Development

## Installation

```bash
$ npm ci
$ npm run lint
$ npm test
$ npm run test:compat
```

`test:compat` builds and packs the library, then installs it in isolated REST
and GraphQL applications. Use `npm run test:compat -- 11` or `-- 12` to select
one NestJS major. These checks require Bash and npm registry access.

## Publish

```bash
$ npm version major|minor|patch
$ npm publish
```

## License

[MIT licensed](LICENSE).
