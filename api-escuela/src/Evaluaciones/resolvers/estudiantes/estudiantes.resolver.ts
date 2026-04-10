import {Resolver, Query, Mutation, Args, Int} from '@nestjs/graphql';
import {Estudiante} from 'src/Evaluaciones/entities/estudiantes/estudiante.entity';
import {EstudiantesService} from 'src/Evaluaciones/services/estudiantes/estudiantes.service';
import {CreateEstudianteDto} from 'src/Evaluaciones/dtos/estudiantes/create-estudiante.dto';
import {UpdateEstudianteDto} from 'src/Evaluaciones/dtos/estudiantes/update-estudiante.dto';

@Resolver(() => Estudiante)
export class EstudiantesResolver {
  constructor(private readonly service: EstudiantesService) {}

  @Query(() => [Estudiante], {name: 'estudiantes'})
  findAll(
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
    @Args('offset', { type: () => Int, nullable: true }) offset?: number,
  ) {
    return this.service.findAll({ limit, offset });
  }

  @Query(() => Int, { name: 'estudiantesCount' })
  estudiantesCount() {
    return this.service.count();
  }

  @Query(() => Estudiante, {name: 'estudiante'})
  findOne(@Args('id', {type: () => Int}) id: number) {
    return this.service.findOne(id);
  }

  @Mutation(() => Estudiante, {name: 'createEstudiante'})
  create(@Args('input') input: CreateEstudianteDto) {
    return this.service.create(input);
  }

  @Mutation(() => Estudiante, {name: 'updateEstudiante'})
  update(@Args('id', {type: () => Int}) id: number, @Args('input') input: UpdateEstudianteDto) {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean, {name: 'deleteEstudiante'})
  remove(@Args('id', {type: () => Int}) id: number) {
    return this.service.remove(id);
  }
}

