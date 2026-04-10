import { ObjectType, Field, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class PromedioEstudianteDto {
  @Field(() => Int)
  estudianteId: number;

  @Field(() => String, { nullable: true })
  nombre?: string;

  @Field(() => String, { nullable: true })
  grupo?: string;

  @Field(() => Int)
  count: number;

  @Field(() => Float)
  promedio: number;
}
