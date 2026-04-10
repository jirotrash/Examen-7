import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {Estudiante, Evaluacion, Calificacion} from './entities';
import {EstudiantesService, EvaluacionesService, CalificacionesService} from './services';
import {EstudiantesResolver, EvaluacionesResolver, CalificacionesResolver} from './resolvers';

@Module({
  imports: [TypeOrmModule.forFeature([Estudiante, Evaluacion, Calificacion])],
  providers: [
    EstudiantesService,
    EvaluacionesService,
    CalificacionesService,
    EstudiantesResolver,
    EvaluacionesResolver,
    CalificacionesResolver,
  ],
  exports: [EstudiantesService, EvaluacionesService, CalificacionesService],
})
export class EvaluacionesModule {}

