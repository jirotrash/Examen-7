import {Injectable, NotFoundException} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import {Repository} from 'typeorm';
import {Estudiante} from 'src/Evaluaciones/entities/estudiantes/estudiante.entity';
import {CreateEstudianteDto} from 'src/Evaluaciones/dtos/estudiantes/create-estudiante.dto';
import {UpdateEstudianteDto} from 'src/Evaluaciones/dtos/estudiantes/update-estudiante.dto';

@Injectable()
export class EstudiantesService {
  constructor(
    @InjectRepository(Estudiante)
    private repository: Repository<Estudiante>,
  ) {}

  async findAll(pagination?: { limit?: number; offset?: number }): Promise<Estudiante[]> {
    if (pagination && typeof pagination.limit === 'number') {
      const take = pagination.limit;
      const skip = pagination.offset ?? 0;
      return await this.repository.find({ skip, take, order: { id: 'ASC' } });
    }
    return await this.repository.find({ order: { id: 'ASC' } });
  }

  async count(): Promise<number> {
    return await this.repository.count();
  }

  async findOne(id: number): Promise<Estudiante | null> {
    return await this.repository.findOneBy({id});
  }

  async create(data: CreateEstudianteDto): Promise<Estudiante> {
    const register = this.repository.create(data);
    return await this.repository.save(register);
  }

  async update(id: number, data: UpdateEstudianteDto): Promise<Estudiante> {
    const register = await this.repository.preload({...data});
    if (!register) throw new NotFoundException(`Estudiante #${id} no encontrado`);
    return await this.repository.save(register);
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.repository.delete({id});
    return result.affected ? result.affected > 0 : false;
  }
}

