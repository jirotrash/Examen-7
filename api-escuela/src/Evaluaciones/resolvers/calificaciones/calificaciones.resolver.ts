import {Resolver, Query, Mutation, Args, Int, Float} from '@nestjs/graphql';
import {Calificacion} from 'src/Evaluaciones/entities/calificaciones/calificacion.entity';
import {CalificacionesService} from 'src/Evaluaciones/services/calificaciones/calificaciones.service';
import {PromedioEstudianteDto} from 'src/Evaluaciones/dtos/calificaciones/promedio-estudiante.dto';
import {CreateCalificacionDto} from 'src/Evaluaciones/dtos/calificaciones/create-calificacion.dto';
import {UpdateCalificacionDto} from 'src/Evaluaciones/dtos/calificaciones/update-calificacion.dto';

@Resolver(() => Calificacion)
export class CalificacionesResolver {
  constructor(private readonly service: CalificacionesService) {}

  @Query(() => [Calificacion], {name: 'calificaciones'})
  findAll(
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
    @Args('offset', { type: () => Int, nullable: true }) offset?: number,
  ) {
    console.log('[CalificacionesResolver] findAll called', { limit, offset });
    return this.service.findAll({ limit, offset });
  }

  @Query(() => Float, { name: 'promedioCalificacion', nullable: true })
  promedioCalificacion() {
    return this.service.average();
  }

  @Query(() => [PromedioEstudianteDto], { name: 'promediosPorEstudiante' })
  promediosPorEstudiante() {
    return this.service.promedioPorEstudiante();
  }

  @Query(() => Calificacion, { name: 'maximaCalificacion', nullable: true })
  maximaCalificacion() {
    return this.service.getMax();
  }

  @Query(() => [Calificacion], { name: 'topCalificaciones' })
  topCalificaciones(@Args('limit', { type: () => Int, nullable: true }) limit?: number) {
    return this.service.topCalificaciones(limit ?? 5);
  }

  @Query(() => Calificacion, {name: 'calificacion'})
  findOne(@Args('id', {type: () => Int}) id: number) {
    return this.service.findOne(id);
  }

  @Mutation(() => Calificacion, {name: 'createCalificacion'})
  create(@Args('input') input: CreateCalificacionDto) {
    return this.service.create(input);
  }

  @Mutation(() => Calificacion, {name: 'updateCalificacion'})
  update(@Args('id', {type: () => Int}) id: number, @Args('input') input: UpdateCalificacionDto) {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean, {name: 'deleteCalificacion'})
  remove(@Args('id', {type: () => Int}) id: number) {
    return this.service.remove(id);
  }
}

