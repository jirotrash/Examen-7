import {InputType, PartialType} from '@nestjs/graphql';
import {CreateCalificacionDto} from './create-calificacion.dto';

@InputType()
export class UpdateCalificacionDto extends PartialType(CreateCalificacionDto) {}

