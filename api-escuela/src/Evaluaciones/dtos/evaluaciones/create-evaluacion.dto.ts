import {InputType, Field} from '@nestjs/graphql';

@InputType()
export class CreateEvaluacionDto {
  @Field(() => String)
  titulo: string;

  @Field(() => String)
  fecha: string;
}

