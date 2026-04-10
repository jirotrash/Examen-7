import {InputType, Field, Int} from '@nestjs/graphql';

@InputType()
export class CreateCalificacionDto {
  @Field(() => Int)
  estudiante_id: number;

  @Field(() => Int)
  evaluacion_id: number;

  @Field(() => Int)
  calificacion: number;
}

