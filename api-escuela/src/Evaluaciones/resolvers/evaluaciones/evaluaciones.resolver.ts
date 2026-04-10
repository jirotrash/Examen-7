import {Resolver, Query, Mutation, Args, Int} from '@nestjs/graphql';
import {Evaluacion} from 'src/Evaluaciones/entities/evaluaciones/evaluacion.entity';
import {EvaluacionesService} from 'src/Evaluaciones/services/evaluaciones/evaluaciones.service';
import {CreateEvaluacionDto} from 'src/Evaluaciones/dtos/evaluaciones/create-evaluacion.dto';
import {UpdateEvaluacionDto} from 'src/Evaluaciones/dtos/evaluaciones/update-evaluacion.dto';

@Resolver(() => Evaluacion)
export class EvaluacionesResolver {
  constructor(private readonly service: EvaluacionesService) {}

  @Query(() => [Evaluacion], {name: 'evaluaciones'})
  findAll() {
    return this.service.findAll();
  }

  @Query(() => Int, { name: 'evaluacionesCount' })
  evaluacionesCount() {
    return this.service.count();
  }

  @Query(() => Evaluacion, {name: 'evaluacion'})
  findOne(@Args('id', {type: () => Int}) id: number) {
    return this.service.findOne(id);
  }

  @Mutation(() => Evaluacion, {name: 'createEvaluacion'})
  create(@Args('input') input: CreateEvaluacionDto) {
    return this.service.create(input);
  }

  @Mutation(() => Evaluacion, {name: 'updateEvaluacion'})
  update(@Args('id', {type: () => Int}) id: number, @Args('input') input: UpdateEvaluacionDto) {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean, {name: 'deleteEvaluacion'})
  remove(@Args('id', {type: () => Int}) id: number) {
    return this.service.remove(id);
  }
}

