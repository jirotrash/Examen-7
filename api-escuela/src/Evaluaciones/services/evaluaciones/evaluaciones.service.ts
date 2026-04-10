import {Injectable, NotFoundException} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import {Repository} from 'typeorm';
import {Evaluacion} from 'src/Evaluaciones/entities/evaluaciones/evaluacion.entity';
import {CreateEvaluacionDto} from 'src/Evaluaciones/dtos/evaluaciones/create-evaluacion.dto';
import {UpdateEvaluacionDto} from 'src/Evaluaciones/dtos/evaluaciones/update-evaluacion.dto';

@Injectable()
export class EvaluacionesService {
  constructor(
    @InjectRepository(Evaluacion)
    private repository: Repository<Evaluacion>,
  ) {}

  async findAll(): Promise<Evaluacion[]> {
    return await this.repository.find();
  }

  async count(): Promise<number> {
    return await this.repository.count();
  }

  async findOne(id: number): Promise<Evaluacion | null> {
    return await this.repository.findOneBy({id});
  }

  async create(data: CreateEvaluacionDto): Promise<Evaluacion> {
    const register = this.repository.create(data);
    return await this.repository.save(register);
  }

  async update(id: number, data: UpdateEvaluacionDto): Promise<Evaluacion> {
    const register = await this.repository.preload({...data});
    if (!register) throw new NotFoundException(`Evaluacion #${id} no encontrada`);
    return await this.repository.save(register);
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.repository.delete({id});
    return result.affected ? result.affected > 0 : false;
  }
}

