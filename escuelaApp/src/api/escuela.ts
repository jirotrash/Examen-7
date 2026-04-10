import axios from 'axios';
import { Platform } from 'react-native';

// Ajuste automático del host según la plataforma usada (emulador/dispositivo)
// - Android emulator (AVD) usa 10.0.2.2 para alcanzar la máquina host
// - iOS simulator puede usar localhost
// - Dispositivo físico debe usar la IP local del PC (ajusta LOCAL_IP abajo)
const LOCAL_IP = '10.224.234.19'; // <- actualiza si tu IP cambió
const ANDROID_EMULATOR_HOST = '10.0.2.2';
const IOS_SIMULATOR_HOST = 'localhost';

let host = LOCAL_IP;
if (Platform.OS === 'android') {
  host = ANDROID_EMULATOR_HOST;
} else if (Platform.OS === 'ios') {
  host = IOS_SIMULATOR_HOST;
} else if (Platform.OS === 'web') {
  // En web, conectar al host donde se sirve la página (normalmente localhost)
  // Esto evita apuntar a la IP del teléfono cuando estamos en modo web.
  host = typeof window !== 'undefined' && window.location?.hostname
    ? window.location.hostname
    : LOCAL_IP;
}

// Permitir override completo mediante la variable de entorno `EXPO_PUBLIC_BACKEND_URL`.
// Puede ser un hostname[:port] o una URL completa (con/sin /graphql).
const ENV_BACKEND = (typeof process !== 'undefined' && (process.env as any)?.EXPO_PUBLIC_BACKEND_URL) || undefined;

const BASE_URL = (() => {
  let url = '';
  if (ENV_BACKEND) {
    url = ENV_BACKEND.startsWith('http') ? ENV_BACKEND : `http://${ENV_BACKEND}`;
  } else {
    url = `http://${host}:3000/graphql`;
  }

  // Asegurar que termine en /graphql
  if (!url.endsWith('/graphql')) {
    url = url.replace(/\/$/, '') + '/graphql';
  }

  if (typeof window !== 'undefined') {
    // ayuda rápida de depuración en la consola del navegador
    // eslint-disable-next-line no-console
    console.info('[escuela] GraphQL BASE_URL ->', url);
  }

  return url;
})();

// Cliente axios configurado para GraphQL
// GraphQL siempre usa POST y siempre apunta al mismo endpoint
export const evaluacionesApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Evita que peticiones colgadas de red mantengan la app en estado 'loading' indefinidamente
  // Aumentamos temporalmente a 15s para diagnóstico de timeouts backend
  timeout: 15000, // 15s
});

// Función helper para hacer cualquier query o mutation
// query    → string con la query/mutation de GraphQL
// variables → objeto con los parámetros que necesita la query
export const graphqlRequest = async <T>(
  query: string,
  variables?: object
): Promise<T> => {
  try {
    const response = await evaluacionesApi.post('', {query, variables});
    console.log('[GraphQL Request]', JSON.stringify({ query: query.substring(0, 50), variables }, null, 2));

    if (response.data.errors) {
      throw new Error(response.data.errors[0].message);
    }

    return response.data.data as T;

  } catch (error: any) {
    console.error('GraphQL request failed', {
      message: error?.message,
      status: error?.response?.status,
      body: error?.response?.data,
      query,
      variables,
      baseURL: evaluacionesApi.defaults.baseURL,
    });

    const serverMessage =
      error?.response?.data?.errors?.[0]?.message ||
      error?.response?.data?.message ||
      error?.message ||
      'Error de red';

    throw new Error(serverMessage);
  }
};

// Tipos y helpers concretos para usar en la app
export type Estudiante = {
  id: number;
  nombre?: string;
  grupo?: string;
};

const GET_ESTUDIANTES_QUERY = `
  query GetEstudiantes($limit: Int, $offset: Int) {
    estudiantes(limit: $limit, offset: $offset) {
      id
      nombre
      grupo
    }
  }
`;

export const fetchEstudiantes = async (
  limit = 50,
  offset = 0
): Promise<Estudiante[]> => {
  const data = await graphqlRequest<{ estudiantes: Estudiante[] }>(
    GET_ESTUDIANTES_QUERY,
    { limit, offset }
  );

  return data.estudiantes;
};

const GET_ESTUDIANTES_COUNT_QUERY = `
  query EstudiantesCount {
    estudiantesCount
  }
`;

// Devuelve una página de estudiantes y el total para soportar paginación/infinite scroll
export const fetchEstudiantesPage = async (
  limit = 20,
  offset = 0
): Promise<{ estudiantes: Estudiante[]; total: number }> => {
  const [studentsRes, countRes] = await Promise.all([
    graphqlRequest<{ estudiantes: Estudiante[] }>(GET_ESTUDIANTES_QUERY, { limit, offset }),
    graphqlRequest<{ estudiantesCount: number }>(GET_ESTUDIANTES_COUNT_QUERY),
  ]);

  return { estudiantes: studentsRes.estudiantes, total: countRes.estudiantesCount };
};

const CREATE_ESTUDIANTE_MUTATION = `
  mutation CreateEstudiante($input: CreateEstudianteDto!) {
    createEstudiante(input: $input) {
      id
      nombre
      grupo
    }
  }
`;

export const createEstudiante = async (input: { nombre: string; grupo: string }): Promise<Estudiante> => {
  const data = await graphqlRequest<{ createEstudiante: Estudiante }>(
    CREATE_ESTUDIANTE_MUTATION,
    { input }
  );

  return data.createEstudiante;
};

const UPDATE_ESTUDIANTE_MUTATION = `
  mutation UpdateEstudiante($id: Int!, $input: UpdateEstudianteDto!) {
    updateEstudiante(id: $id, input: $input) {
      id
      nombre
      grupo
    }
  }
`;

export const updateEstudiante = async (
  id: number,
  input: { nombre?: string; grupo?: string }
): Promise<Estudiante> => {
  const data = await graphqlRequest<{ updateEstudiante: Estudiante }>(
    UPDATE_ESTUDIANTE_MUTATION,
    { id, input }
  );

  return data.updateEstudiante;
};

const DELETE_ESTUDIANTE_MUTATION = `
  mutation DeleteEstudiante($id: Int!) {
    deleteEstudiante(id: $id)
  }
`;

export const deleteEstudiante = async (id: number): Promise<boolean> => {
  const data = await graphqlRequest<{ deleteEstudiante: boolean }>(
    DELETE_ESTUDIANTE_MUTATION,
    { id }
  );

  return data.deleteEstudiante;
};

// --------------------- Evaluaciones (GraphQL helpers) ---------------------
export type Evaluacion = {
  id: number;
  titulo?: string;
  fecha?: string;
};

// Backend actual no acepta args en `evaluaciones`, por eso pedimos la lista completa
const GET_EVALUACIONES_ALL_QUERY = `
  query GetEvaluaciones {
    evaluaciones {
      id
      titulo
      fecha
    }
  }
`;

// Devuelve todas las evaluaciones (si necesitas paginar en servidor, modifica el resolver)
export const fetchEvaluaciones = async (): Promise<Evaluacion[]> => {
  const data = await graphqlRequest<{ evaluaciones: Evaluacion[] }>(GET_EVALUACIONES_ALL_QUERY);
  return data.evaluaciones;
};

// --------------------- Laplace (GraphQL) ---------------------
export const predecirValoresFuturosByEvaluacionGQL = async (
  evaluacionId: number,
  pasos = 3,
): Promise<{ predicciones: number[]; serie_original: number[]; summary: any }> => {
  const QUERY = `
    query LaplacePrediccionByEvaluacion($evaluacionId: Int!, $pasos: Int) {
      laplacePrediccionByEvaluacion(evaluacionId: $evaluacionId, pasos: $pasos) {
        predicciones
        serie_original
        summary { prediccion alpha confianza_pct promedio_ponderado tendencia }
      }
    }
  `;

  const data = await graphqlRequest<{ laplacePrediccionByEvaluacion: any }>(QUERY, { evaluacionId, pasos });
  return data.laplacePrediccionByEvaluacion;
};

export const estimarComportamientoByEvaluacionGQL = async (
  evaluacionId: number,
): Promise<{ estimacion: number[]; muestras: number[]; summary: any }> => {
  const QUERY = `
    query LaplaceEstimacionByEvaluacion($evaluacionId: Int!) {
      laplaceEstimacionByEvaluacion(evaluacionId: $evaluacionId) {
        estimacion
        muestras
        summary { prediccion alpha confianza_pct promedio_ponderado tendencia }
      }
    }
  `;

  const data = await graphqlRequest<{ laplaceEstimacionByEvaluacion: any }>(QUERY, { evaluacionId });
  return data.laplaceEstimacionByEvaluacion;
};

const GET_EVALUACIONES_COUNT_QUERY = `
  query EvaluacionesCount {
    evaluacionesCount
  }
`;

export const fetchEvaluacionesPage = async (
  limit = 20,
  offset = 0
): Promise<{ evaluaciones: Evaluacion[]; total: number }> => {
  // pedimos todas y luego sliceamos en cliente (backend no soporta limit/offset todavía)
  const [evalRes, countRes] = await Promise.all([
    graphqlRequest<{ evaluaciones: Evaluacion[] }>(GET_EVALUACIONES_ALL_QUERY),
    graphqlRequest<{ evaluacionesCount: number }>(GET_EVALUACIONES_COUNT_QUERY),
  ]);

  const all = evalRes.evaluaciones || [];
  const total = countRes.evaluacionesCount ?? all.length;
  const pageItems = all.slice(offset, offset + limit);

  return { evaluaciones: pageItems, total };
};

const CREATE_EVALUACION_MUTATION = `
  mutation CreateEvaluacion($input: CreateEvaluacionDto!) {
    createEvaluacion(input: $input) {
      id
      titulo
      fecha
    }
  }
`;

export const createEvaluacion = async (input: { titulo: string; fecha: string }): Promise<Evaluacion> => {
  const data = await graphqlRequest<{ createEvaluacion: Evaluacion }>(
    CREATE_EVALUACION_MUTATION,
    { input }
  );

  return data.createEvaluacion;
};

const UPDATE_EVALUACION_MUTATION = `
  mutation UpdateEvaluacion($id: Int!, $input: UpdateEvaluacionDto!) {
    updateEvaluacion(id: $id, input: $input) {
      id
      titulo
      fecha
    }
  }
`;

export const updateEvaluacion = async (
  id: number,
  input: { titulo?: string; fecha?: string }
): Promise<Evaluacion> => {
  const data = await graphqlRequest<{ updateEvaluacion: Evaluacion }>(
    UPDATE_EVALUACION_MUTATION,
    { id, input }
  );

  return data.updateEvaluacion;
};

const DELETE_EVALUACION_MUTATION = `
  mutation DeleteEvaluacion($id: Int!) {
    deleteEvaluacion(id: $id)
  }
`;

export const deleteEvaluacion = async (id: number): Promise<boolean> => {
  const data = await graphqlRequest<{ deleteEvaluacion: boolean }>(
    DELETE_EVALUACION_MUTATION,
    { id }
  );

  return data.deleteEvaluacion;
};

// --------------------- Calificaciones (GraphQL helpers) ---------------------
export type Calificacion = {
  id: number;
  estudiante_id: number;
  evaluacion_id: number;
  calificacion: number;
  estudiante?: Estudiante | null;
  evaluacion?: Evaluacion | null;
  estudiante_nombre?: string;
  evaluacion_titulo?: string;
};

const GET_CALIFICACIONES_QUERY = `
  query GetCalificaciones($limit: Int, $offset: Int) {
    calificaciones(limit: $limit, offset: $offset) {
      id
      estudiante_id
      evaluacion_id
      calificacion
      estudiante { id nombre grupo }
      evaluacion { id titulo fecha }
    }
  }
`;

export const fetchCalificacionesPage = async (
  limit = 20,
  offset = 0
): Promise<{ calificaciones: Calificacion[] }> => {
  const data = await graphqlRequest<{ calificaciones: any[] }>(GET_CALIFICACIONES_QUERY, { limit, offset });

  const mapped: Calificacion[] = (data.calificaciones || []).map((c: any) => ({
    id: c.id,
    estudiante_id: c.estudiante_id,
    evaluacion_id: c.evaluacion_id,
    calificacion: c.calificacion,
    estudiante: c.estudiante ?? null,
    evaluacion: c.evaluacion ?? null,
    estudiante_nombre: c.estudiante?.nombre,
    evaluacion_titulo: c.evaluacion?.titulo,
  }));

  return { calificaciones: mapped };
};

const CREATE_CALIFICACION_MUTATION = `
  mutation CreateCalificacion($input: CreateCalificacionDto!) {
    createCalificacion(input: $input) {
      id
      estudiante_id
      evaluacion_id
      calificacion
      estudiante { id nombre grupo }
      evaluacion { id titulo fecha }
    }
  }
`;

export const createCalificacion = async (input: { estudiante_id: number; evaluacion_id: number; calificacion: number }): Promise<Calificacion> => {
  const data = await graphqlRequest<{ createCalificacion: any }>(CREATE_CALIFICACION_MUTATION, { input });
  const c = data.createCalificacion;
  return {
    id: c.id,
    estudiante_id: c.estudiante_id,
    evaluacion_id: c.evaluacion_id,
    calificacion: c.calificacion,
    estudiante: c.estudiante ?? null,
    evaluacion: c.evaluacion ?? null,
    estudiante_nombre: c.estudiante?.nombre,
    evaluacion_titulo: c.evaluacion?.titulo,
  };
};

const UPDATE_CALIFICACION_MUTATION = `
  mutation UpdateCalificacion($id: Int!, $input: UpdateCalificacionDto!) {
    updateCalificacion(id: $id, input: $input) {
      id
      estudiante_id
      evaluacion_id
      calificacion
      estudiante { id nombre grupo }
      evaluacion { id titulo fecha }
    }
  }
`;

export const updateCalificacion = async (
  id: number,
  input: { estudiante_id?: number; evaluacion_id?: number; calificacion?: number }
): Promise<Calificacion> => {
  const data = await graphqlRequest<{ updateCalificacion: any }>(UPDATE_CALIFICACION_MUTATION, { id, input });
  const c = data.updateCalificacion;
  return {
    id: c.id,
    estudiante_id: c.estudiante_id,
    evaluacion_id: c.evaluacion_id,
    calificacion: c.calificacion,
    estudiante: c.estudiante ?? null,
    evaluacion: c.evaluacion ?? null,
    estudiante_nombre: c.estudiante?.nombre,
    evaluacion_titulo: c.evaluacion?.titulo,
  };
};

const DELETE_CALIFICACION_MUTATION = `
  mutation DeleteCalificacion($id: Int!) {
    deleteCalificacion(id: $id)
  }
`;

export const deleteCalificacion = async (id: number): Promise<boolean> => {
  const data = await graphqlRequest<{ deleteCalificacion: boolean }>(DELETE_CALIFICACION_MUTATION, { id });
  return data.deleteCalificacion;
};

// --------------------- Consultas (promedios, máximas, evaluaciones por fecha) ---------------------

export type PromedioPorEstudiante = {
  estudianteId: number;
  nombre?: string | null;
  grupo?: string | null;
  count: number;
  promedio: number;
};

const GET_PROMEDIOS_QUERY = `
  query GetPromedios {
    promedioCalificacion
    promediosPorEstudiante {
      estudianteId
      nombre
      grupo
      count
      promedio
    }
  }
`;

export const calcularPromedio = async (): Promise<{
  promedio_general: number | null;
  promedio_por_estudiante: Array<{ estudiante_id: number; nombre?: string | null; promedio: number; count: number }>;
}> => {
  const data = await graphqlRequest<{ promedioCalificacion: number | null; promediosPorEstudiante: PromedioPorEstudiante[] }>(GET_PROMEDIOS_QUERY);

  return {
    promedio_general: data.promedioCalificacion ?? null,
    promedio_por_estudiante: (data.promediosPorEstudiante || []).map((p) => ({
      estudiante_id: p.estudianteId,
      nombre: p.nombre ?? null,
      promedio: p.promedio,
      count: p.count,
    })),
  };
};

const GET_MAXIMA_CALIFICACION_QUERY = `
  query GetMaximaCalificacion {
    maximaCalificacion {
      id
      estudiante_id
      evaluacion_id
      calificacion
      estudiante { id nombre grupo }
      evaluacion { id titulo fecha }
    }
  }
`;

export const obtenerCalificacionMaxima = async (): Promise<{
  calificacion_maxima: number | null;
  estudiante_id?: number | null;
  nombre?: string | null;
  evaluacion_titulo?: string | null;
}> => {
  const data = await graphqlRequest<{ maximaCalificacion: any }>(GET_MAXIMA_CALIFICACION_QUERY);
  const c = data.maximaCalificacion;
  if (!c) return { calificacion_maxima: null };

  return {
    calificacion_maxima: c.calificacion ?? null,
    estudiante_id: c.estudiante?.id ?? c.estudiante_id ?? null,
    nombre: c.estudiante?.nombre ?? null,
    evaluacion_titulo: c.evaluacion?.titulo ?? null,
  };
};

export const contarEvaluacionesPorFecha = async (): Promise<Array<{ fecha: string; cantidad: number }>> => {
  // Usamos la query de evaluaciones para agrupar por fecha en cliente
  const data = await graphqlRequest<{ evaluaciones: Evaluacion[] }>(GET_EVALUACIONES_ALL_QUERY);
  const all = data.evaluaciones || [];
  const counts: Record<string, number> = {};
  for (const e of all) {
    const fecha = e.fecha ?? 'Sin fecha';
    counts[fecha] = (counts[fecha] || 0) + 1;
  }
  const result = Object.keys(counts)
    .map((fecha) => ({ fecha, cantidad: counts[fecha] }))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));

  return result;
};

