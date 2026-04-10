import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import {CalificacionesService} from 'src/Evaluaciones/services';

type PrediccionDto = {
  serie: number[];
  pasos?: number;
  s?: number;
};

type EstimacionDto = {
  muestras: number[];
  s?: number;
};

function laplace(serie: number[], s: number) {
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

@Controller('consultas')
export class ConsultasController {
  constructor(private readonly calificacionesService: CalificacionesService) {}

  @Post('laplace-prediccion')
  async laplacePrediccion(@Body() body: PrediccionDto) {
    console.log('[consultas] POST /api/consultas/laplace-prediccion', { body });

    let serie: number[] = [];
    // allow fetching series from backend by evaluacion_id or estudiante_id
    if (typeof (body as any).evaluacion_id === 'number') {
      const rows = await this.calificacionesService.findByEvaluacion((body as any).evaluacion_id);
      serie = rows.map((r) => Number(r.calificacion ?? 0));
    } else if (typeof (body as any).estudiante_id === 'number') {
      const rows = await this.calificacionesService.findByEstudiante((body as any).estudiante_id);
      serie = rows.map((r) => Number(r.calificacion ?? 0));
    } else if (Array.isArray(body.serie)) {
      serie = body.serie.map(Number);
    }

    if (serie.length === 0) throw new BadRequestException('No hay datos de serie disponibles');

    const pasos = typeof body.pasos === 'number' && body.pasos > 0 ? Math.floor(body.pasos) : 1;
    const s = typeof body.s === 'number' ? body.s : 1;

    const predicciones: number[] = [];
    let working = serie.slice();
    // summary based on original serie
    const summary = laplace(serie, s);
    for (let i = 0; i < pasos; i++) {
      const res = laplace(working, s);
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

  @Post('laplace-estimacion')
  async laplaceEstimacion(@Body() body: EstimacionDto) {
    console.log('[consultas] POST /api/consultas/laplace-estimacion', { body });

    let muestras: number[] = [];
    if (typeof (body as any).evaluacion_id === 'number') {
      const rows = await this.calificacionesService.findByEvaluacion((body as any).evaluacion_id);
      muestras = rows.map((r) => Number(r.calificacion ?? 0));
    } else if (typeof (body as any).estudiante_id === 'number') {
      const rows = await this.calificacionesService.findByEstudiante((body as any).estudiante_id);
      muestras = rows.map((r) => Number(r.calificacion ?? 0));
    } else if (Array.isArray(body.muestras)) {
      muestras = body.muestras.map(Number);
    }

    if (muestras.length === 0) throw new BadRequestException('No hay muestras disponibles');

    const s = typeof body.s === 'number' ? body.s : 1;

    const estimacion: number[] = [];
    let working = muestras.slice();
    const steps = muestras.length || 1;
    const summary = laplace(muestras, s);
    for (let i = 0; i < steps; i++) {
      const res = laplace(working, s);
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
