import {Injectable, NotFoundException} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import {Repository} from 'typeorm';
import {Calificacion} from 'src/Evaluaciones/entities/calificaciones/calificacion.entity';
import {CreateCalificacionDto} from 'src/Evaluaciones/dtos/calificaciones/create-calificacion.dto';
import {UpdateCalificacionDto} from 'src/Evaluaciones/dtos/calificaciones/update-calificacion.dto';

@Injectable()
export class CalificacionesService {
  constructor(
    @InjectRepository(Calificacion)
    private repository: Repository<Calificacion>,
  ) {}

  async findAll(pagination?: { limit?: number; offset?: number }): Promise<Calificacion[]> {
    if (pagination && typeof pagination.limit === 'number') {
      const take = pagination.limit;
      const skip = pagination.offset ?? 0;
      const rows = await this.repository.find({ skip, take, order: { id: 'ASC' } });
      console.log(`[CalificacionesService] findAll paginated -> found ${rows.length} rows (skip=${skip} take=${take})`);
      return rows;
    }

    const rows = await this.repository.find();
    console.log(`[CalificacionesService] findAll -> found ${rows.length} rows`);
    return rows;
  }

  async findOne(id: number): Promise<Calificacion | null> {
    return await this.repository.findOneBy({id});
  }

  async create(data: CreateCalificacionDto): Promise<Calificacion> {
    const register = this.repository.create(data);
    return await this.repository.save(register);
  }

  async update(id: number, data: UpdateCalificacionDto): Promise<Calificacion> {
    const register = await this.repository.preload({...data});
    if (!register) throw new NotFoundException(`Calificacion #${id} no encontrada`);
    return await this.repository.save(register);
  }

  async remove(id: number): Promise<boolean> {
    const result = await this.repository.delete({id});
    return result.affected ? result.affected > 0 : false;
  }

  async average(): Promise<number | null> {
    const qb = this.repository.createQueryBuilder('c').select('AVG(c.calificacion)', 'avg');
    const raw = await qb.getRawOne();
    const avg = raw?.avg ?? null;
    return avg !== null ? Number(avg) : null;
  }

  async findByEvaluacion(evaluacionId: number): Promise<Calificacion[]> {
    return await this.repository.find({ where: { evaluacion_id: evaluacionId }, order: { id: 'ASC' } });
  }

  async findByEstudiante(estudianteId: number): Promise<Calificacion[]> {
    return await this.repository.find({ where: { estudiante_id: estudianteId }, order: { id: 'ASC' } });
  }

  async promedioPorEstudiante(): Promise<{
    estudianteId: number;
    nombre?: string | null;
    grupo?: string | null;
    count: number;
    promedio: number;
  }[]> {
    const rows = await this.repository
      .createQueryBuilder('c')
      .select('c.estudiante_id', 'estudiante_id')
      .addSelect('COUNT(c.id)', 'count')
      .addSelect('AVG(c.calificacion)', 'promedio')
      .leftJoin('c.estudiante', 'e')
      .addSelect('e.nombre', 'nombre')
      .addSelect('e.grupo', 'grupo')
      .groupBy('c.estudiante_id')
      .addGroupBy('e.nombre')
      .addGroupBy('e.grupo')
      .orderBy('promedio', 'DESC')
      .getRawMany();

    return rows.map((r) => ({
      estudianteId: Number(r.estudiante_id),
      nombre: r.nombre ?? null,
      grupo: r.grupo ?? null,
      count: Number(r.count ?? 0),
      promedio: Number(r.promedio ?? 0),
    }));
  }

  async getMax(): Promise<Calificacion | null> {
    const top = await this.repository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.estudiante', 'estudiante')
      .leftJoinAndSelect('c.evaluacion', 'evaluacion')
      .orderBy('c.calificacion', 'DESC')
      .getOne();
    return top ?? null;
  }

  async topCalificaciones(limit = 5): Promise<Calificacion[]> {
    return await this.repository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.estudiante', 'estudiante')
      .leftJoinAndSelect('c.evaluacion', 'evaluacion')
      .orderBy('c.calificacion', 'DESC')
      .limit(limit)
      .getMany();
  }
}

