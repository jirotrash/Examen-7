import {Entity, PrimaryGeneratedColumn, Column, OneToMany} from 'typeorm';
import {ObjectType, Field, ID} from '@nestjs/graphql';
import {Calificacion} from '../calificaciones/calificacion.entity';

@ObjectType()
@Entity('evaluaciones')
export class Evaluacion {
  @Field(() => ID)
  @PrimaryGeneratedColumn()
  id: number;

  @Field(() => String, {nullable: true})
  @Column({ type: 'text', nullable: true })
  titulo: string;

  @Field(() => String, {nullable: true})
  @Column({type: 'date', nullable: true})
  fecha: Date;

  @Field(() => [Calificacion], {nullable: true})
  @OneToMany(() => Calificacion, (calificacion) => calificacion.evaluacion)
  calificaciones: Calificacion[];
}

