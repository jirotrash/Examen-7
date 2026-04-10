import {Module} from '@nestjs/common';
import {AppController} from './app.controller';
import {ConsultasController} from './consultas.controller';
import {AppService} from './app.service';
import {GraphQLModule} from '@nestjs/graphql';
import {ApolloDriver, ApolloDriverConfig} from '@nestjs/apollo';
import {join} from 'path';
import {EvaluacionesModule} from './Evaluaciones/evaluaciones.module';
import { ConsultasResolver } from './consultas.resolver';
import {TypeOrmModule} from '@nestjs/typeorm';
import {GraphQLDate} from 'graphql-scalars';


@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      buildSchemaOptions: {
        scalarsMap: [
          {type: Date, scalar: GraphQLDate},
        ],
      },
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'chuchoivan',
      password: 'kfeputo123',
      database: 'evaluaciones',
      synchronize: true,
      autoLoadEntities: true,
      
    }),
    EvaluacionesModule,
  ],
  controllers: [AppController, ConsultasController],
  providers: [AppService, ConsultasResolver],
})
export class AppModule {}
