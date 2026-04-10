import axios from 'axios';

// CONFIGURACIÓN DE API - Cambia esta URL a tu backend
// Por defecto usamos el puerto 3000 (NestJS) en desarrollo
const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============ ESTUDIANTES ============
export interface Estudiante {
  id?: string;
  _id?: string;
  nombre: string;
  grupo: string;
}

export const estudiantesAPI = {
  getAll: () => api.get<Estudiante[]>('/estudiantes'),
  getById: (id: string) => api.get<Estudiante>(`/estudiantes/${id}`),
  create: (data: Omit<Estudiante, 'id' | '_id'>) => api.post<Estudiante>('/estudiantes', data),
  update: (id: string, data: Partial<Estudiante>) => api.put<Estudiante>(`/estudiantes/${id}`, data),
  delete: (id: string) => api.delete(`/estudiantes/${id}`),
};

// ============ EVALUACIONES ============
export interface Evaluacion {
  id?: string;
  _id?: string;
  titulo: string;
  fecha: string;
}

export const evaluacionesAPI = {
  getAll: () => api.get<Evaluacion[]>('/evaluaciones'),
  getById: (id: string) => api.get<Evaluacion>(`/evaluaciones/${id}`),
  create: (data: Omit<Evaluacion, 'id' | '_id'>) => api.post<Evaluacion>('/evaluaciones', data),
  update: (id: string, data: Partial<Evaluacion>) => api.put<Evaluacion>(`/evaluaciones/${id}`, data),
  delete: (id: string) => api.delete(`/evaluaciones/${id}`),
};

// ============ CALIFICACIONES ============
export interface Calificacion {
  id?: string;
  _id?: string;
  estudiante_id: string;
  evaluacion_id: string;
  calificacion: number;
  estudiante_nombre?: string;
  evaluacion_titulo?: string;
}

export const calificacionesAPI = {
  getAll: () => api.get<Calificacion[]>('/calificaciones'),
  getById: (id: string) => api.get<Calificacion>(`/calificaciones/${id}`),
  create: (data: Omit<Calificacion, 'id' | '_id'>) => api.post<Calificacion>('/calificaciones', data),
  update: (id: string, data: Partial<Calificacion>) => api.put<Calificacion>(`/calificaciones/${id}`, data),
  delete: (id: string) => api.delete(`/calificaciones/${id}`),
};

// ============ CONSULTAS ============
export interface PromedioResult {
  promedio_general: number;
  promedio_por_estudiante: Array<{ estudiante_id: string; nombre: string; promedio: number }>;
}

export interface MaxCalificacionResult {
  calificacion_maxima: number;
  estudiante_id: string;
  nombre: string;
  evaluacion_titulo: string;
}

export interface EvaluacionesPorFechaResult {
  fecha: string;
  cantidad: number;
}

export interface LaplacePrediccionResult {
  predicciones: number[];
  serie_original: number[];
}

export interface LaplaceEstimacionResult {
  estimacion: number[];
  muestras: number[];
}

export const consultasAPI = {
  // 1. Listar estudiantes (usa estudiantesAPI.getAll)
  listarEstudiantes: () => estudiantesAPI.getAll(),
  
  // 2. Mostrar evaluaciones (usa evaluacionesAPI.getAll)
  mostrarEvaluaciones: () => evaluacionesAPI.getAll(),
  
  // 3. Relacionar estudiantes con calificaciones
  relacionarEstudiantesCalificaciones: () => api.get('/consultas/estudiantes-calificaciones'),
  
  // 4. Calcular promedio
  calcularPromedio: () => api.get<PromedioResult>('/consultas/promedio'),
  
  // 5. Obtener calificación máxima
  obtenerCalificacionMaxima: () => api.get<MaxCalificacionResult>('/consultas/calificacion-maxima'),
  
  // 6. Contar evaluaciones por fecha
  contarEvaluacionesPorFecha: () => api.get<EvaluacionesPorFechaResult[]>('/consultas/evaluaciones-por-fecha'),
  
  // 7. Predecir valores futuros (Transformada de Laplace discreta)
  predecirValoresFuturos: (serie: number[], pasos: number) => 
    api.post<LaplacePrediccionResult>('/consultas/laplace-prediccion', { serie, pasos }),

  // predecir usando datos ya guardados en el backend
  predecirValoresFuturosByEvaluacion: (evaluacionId: number, pasos: number) =>
    api.post<LaplacePrediccionResult>('/consultas/laplace-prediccion', { evaluacion_id: evaluacionId, pasos }),
  predecirValoresFuturosByEstudiante: (estudianteId: number, pasos: number) =>
    api.post<LaplacePrediccionResult>('/consultas/laplace-prediccion', { estudiante_id: estudianteId, pasos }),
  
  // 8. Estimar comportamiento de señal (Transformada de Laplace)
  estimarComportamientoSenal: (muestras: number[]) => 
    api.post<LaplaceEstimacionResult>('/consultas/laplace-estimacion', { muestras }),

  // estimar usando datos ya guardados en el backend
  estimarComportamientoByEvaluacion: (evaluacionId: number) =>
    api.post<LaplaceEstimacionResult>('/consultas/laplace-estimacion', { evaluacion_id: evaluacionId }),
  estimarComportamientoByEstudiante: (estudianteId: number) =>
    api.post<LaplaceEstimacionResult>('/consultas/laplace-estimacion', { estudiante_id: estudianteId }),
};

export default api;
