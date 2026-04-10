import {InputType, PartialType} from '@nestjs/graphql';
import {CreateEvaluacionDto} from './create-evaluacion.dto';

@InputType()
export class UpdateEvaluacionDto extends PartialType(CreateEvaluacionDto) {}

