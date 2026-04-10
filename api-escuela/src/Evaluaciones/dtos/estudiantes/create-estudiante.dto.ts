import {InputType, Field} from '@nestjs/graphql';

@InputType()
export class CreateEstudianteDto {
  @Field(() => String)
  nombre: string;

  @Field(() => String)
  grupo: string;
}

