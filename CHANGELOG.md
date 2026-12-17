# Changelog

## 4.0.0 (unreleased)

- Support NestJS 11 and 12 with Express 5. NestJS 10 users should stay on 3.x.
- Add Node.js 26 compatibility coverage for NestJS 11 and 12.
- Require Node.js 20 or newer and use the application's NestJS, RxJS and reflect-metadata packages as peers.
- Load the optional `@nestjs/graphql` peer only for GraphQL requests.
- Test the packed library in TypeScript REST and GraphQL applications.
