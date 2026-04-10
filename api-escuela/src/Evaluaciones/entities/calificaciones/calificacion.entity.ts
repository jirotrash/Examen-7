import {Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn} from 'typeorm';
import {ObjectType, Field, ID, Int} from '@nestjs/graphql';
import {Estudiante} from '../estudiantes/estudiante.entity';
import {Evaluacion} from '../evaluaciones/evaluacion.entity';

@ObjectType()
@Entity('calificaciones')
export class Calificacion {
  @Field(() => ID)
  @PrimaryGeneratedColumn()
  id: number;

  @Field(() => Int, {nullable: true})
  @Column({nullable: true})
  estudiante_id: number;

  @Field(() => Int, {nullable: true})
  @Column({nullable: true})
  evaluacion_id: number;

  @Field(() => Int, {nullable: true})
  @Column({nullable: true})
  calificacion: number;

  @Field(() => Estudiante, {nullable: true})
  @ManyToOne(() => Estudiante, (estudiante) => estudiante.calificaciones, {eager: true})
  @JoinColumn({name: 'estudiante_id'})
  estudiante: Estudiante;

  @Field(() => Evaluacion, {nullable: true})
  @ManyToOne(() => Evaluacion, (evaluacion) => evaluacion.calificaciones, {eager: true})
  @JoinColumn({name: 'evaluacion_id'})
  evaluacion: Evaluacion;
}

