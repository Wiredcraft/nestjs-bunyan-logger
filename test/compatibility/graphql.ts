import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule, Query, Resolver } from '@nestjs/graphql';
import { Module } from '@nestjs/common';
import { check } from './app';

@Resolver()
class AppResolver {
  @Query(() => String)
  hello() {
    return 'hello';
  }
}

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
    }),
  ],
  providers: [AppResolver],
})
class ApiModule {}

void check({ module: ApiModule });
