import {Entity, PrimaryGeneratedColumn, Column, OneToMany} from 'typeorm';
import {ObjectType, Field, ID} from '@nestjs/graphql';
import {Calificacion} from '../calificaciones/calificacion.entity';

@ObjectType()
@Entity('estudiantes')
export class Estudiante {
  @Field(() => ID)
  @PrimaryGeneratedColumn()
  id: number;

  @Field(() => String, {nullable: true})
  @Column({ type: 'text', nullable: true })
  nombre: string;

  @Field(() => String, {nullable: true})
  @Column({ type: 'text', nullable: true })
  grupo: string;

  @Field(() => [Calificacion], {nullable: true})
  @OneToMany(() => Calificacion, (calificacion) => calificacion.estudiante)
  calificaciones: Calificacion[];
}

