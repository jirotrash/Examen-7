import { Resolver, Query, Args, Int, Float, ObjectType, Field } from '@nestjs/graphql';
import { BadRequestException } from '@nestjs/common';
import { CalificacionesService } from 'src/Evaluaciones/services';

@ObjectType()
class LaplaceSummary {
  @Field(() => Float)
  prediccion: number;

  @Field(() => Float)
  alpha: number;

  @Field(() => Float)
  confianza_pct: number;

  @Field(() => Float)
  promedio_ponderado: number;

  @Field(() => Float)
  tendencia: number;
}

@ObjectType()
class LaplacePrediccionGQL {
  @Field(() => [Float])
  predicciones: number[];

  @Field(() => [Float])
  serie_original: number[];

  @Field(() => LaplaceSummary)
  summary: LaplaceSummary;
}

@ObjectType()
class LaplaceEstimacionGQL {
  @Field(() => [Float])
  estimacion: number[];

  @Field(() => [Float])
  muestras: number[];

  @Field(() => LaplaceSummary)
  summary: LaplaceSummary;
}

@Resolver()
export class ConsultasResolver {
  constructor(private readonly calificacionesService: CalificacionesService) {}

  private laplace(serie: number[], s: number) {
    const alpha = Math.exp(-s);
    let F = 0,
      W = 0;
    serie.forEach((valor, k) => {
      const peso = Math.pow(alpha, k);
      F += valor * peso;
      W += peso;
    });
    const prediccion = W > 0 ? F / W : 0;
    const tendencia =
      serie.length >= 2 ? (serie[0] - serie[serie.length - 1]) / (serie.length - 1) : 0;
    const media = serie.reduce((acc, val) => acc + val, 0) / (serie.length || 1);
    const varianza =
      serie.reduce((acc, val) => acc + (val - media) ** 2, 0) / (serie.length || 1);
    const cv = media > 0 ? (Math.sqrt(varianza) / media) * 100 : 100;
    const confianza_pct = parseFloat(Math.max(0, Math.min(100, 100 - cv)).toFixed(1));
    return {
      prediccion: parseFloat(prediccion.toFixed(2)),
      alpha: parseFloat(alpha.toFixed(4)),
      confianza_pct,
      promedio_ponderado: parseFloat(prediccion.toFixed(2)),
      tendencia: parseFloat(tendencia.toFixed(4)),
    };
  }

  @Query(() => LaplacePrediccionGQL, { name: 'laplacePrediccionByEvaluacion' })
  async laplacePrediccionByEvaluacion(
    @Args('evaluacionId', { type: () => Int }) evaluacionId: number,
    @Args('pasos', { type: () => Int, nullable: true }) pasos?: number,
    @Args('s', { type: () => Float, nullable: true }) s?: number,
  ) {
    const rows = await this.calificacionesService.findByEvaluacion(evaluacionId);
    const serie = (rows || []).map((r: any) => Number(r.calificacion ?? 0));
    if (serie.length === 0) throw new BadRequestException('No hay datos de serie disponibles');

    const p = typeof pasos === 'number' && pasos > 0 ? Math.floor(pasos) : 1;
    const sval = typeof s === 'number' ? s : 1;

    const predicciones: number[] = [];
    let working = serie.slice();
    const summary = this.laplace(serie, sval);
    for (let i = 0; i < p; i++) {
      const res = this.laplace(working, sval);
      const next = Number(res.prediccion);
      predicciones.push(next);
      working = [...working, next];
    }

    return {
      predicciones,
      serie_original: serie,
      summary,
    };
  }

  @Query(() => LaplaceEstimacionGQL, { name: 'laplaceEstimacionByEvaluacion' })
  async laplaceEstimacionByEvaluacion(
    @Args('evaluacionId', { type: () => Int }) evaluacionId: number,
    @Args('s', { type: () => Float, nullable: true }) s?: number,
  ) {
    const rows = await this.calificacionesService.findByEvaluacion(evaluacionId);
    const muestras = (rows || []).map((r: any) => Number(r.calificacion ?? 0));
    if (muestras.length === 0) throw new BadRequestException('No hay muestras disponibles');

    const sval = typeof s === 'number' ? s : 1;

    const estimacion: number[] = [];
    let working = muestras.slice();
    const steps = muestras.length || 1;
    const summary = this.laplace(muestras, sval);
    for (let i = 0; i < steps; i++) {
      const res = this.laplace(working, sval);
      const next = Number(res.prediccion);
      estimacion.push(next);
      working = [...working, next];
    }

    return {
      estimacion,
      muestras,
      summary,
    };
  }
}
