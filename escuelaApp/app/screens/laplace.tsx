import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../src/components/ScreenHeader';
import LoadingSpinner from '../../src/components/LoadingSpinner';
import Chart from '../../src/components/Chart';
import colors from '../../src/theme/colors';
import { LaplacePrediccionResult, LaplaceEstimacionResult } from '../../src/services/api';
import { fetchEvaluaciones, predecirValoresFuturosByEvaluacionGQL, estimarComportamientoByEvaluacionGQL } from '../../src/api/escuela';

export default function LaplaceScreen() {
  const MAX_POINTS = 80; // límite para mostrar en la UI (mejora rendimiento)
  const [evaluaciones, setEvaluaciones] = useState<any[]>([]);
  const [selectedEvaluacionId, setSelectedEvaluacionId] = useState<number | null>(null);

  const [prediccionLoading, setPrediccionLoading] = useState(false);
  const [prediccionResult, setPrediccionResult] = useState<LaplacePrediccionResult | null>(null);
  const [prediccionError, setPrediccionError] = useState<string | null>(null);

  const [estimacionLoading, setEstimacionLoading] = useState(false);
  const [estimacionResult, setEstimacionResult] = useState<LaplaceEstimacionResult | null>(null);
  const [estimacionError, setEstimacionError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const data = await fetchEvaluaciones();
        setEvaluaciones(Array.isArray(data) ? data : []);
        if (Array.isArray(data) && data.length > 0) {
          const last = data[data.length - 1];
          const id = Number(last.id ?? last._id ?? last.id);
          setSelectedEvaluacionId(Number(id));
          // runAllForEvaluacion will be triggered by the effect that watches selectedEvaluacionId
        }
      } catch (err: any) {
        console.warn('Error fetching evaluaciones (GraphQL)', err?.message || err);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAllForEvaluacion = async (evaluacionId: number) => {
    // Ejecutar predicción y estimación en paralelo para mejorar rendimiento
    setPrediccionLoading(true);
    setEstimacionLoading(true);
    setPrediccionError(null);
    setEstimacionError(null);
    setPrediccionResult(null);
    setEstimacionResult(null);

    const pasos = 3;
    const pPred = predecirValoresFuturosByEvaluacionGQL(Number(evaluacionId), pasos);
    const pEst = estimarComportamientoByEvaluacionGQL(Number(evaluacionId));

    const [rPred, rEst] = await Promise.allSettled([pPred, pEst]);

    if (rPred.status === 'fulfilled') {
      setPrediccionResult(rPred.value as LaplacePrediccionResult);
    } else {
      console.warn('Prediccion error', rPred.reason);
      setPrediccionError(rPred.reason?.message || String(rPred.reason));
    }

    if (rEst.status === 'fulfilled') {
      setEstimacionResult(rEst.value as LaplaceEstimacionResult);
    } else {
      console.warn('Estimacion error', rEst.reason);
      setEstimacionError(rEst.reason?.message || String(rEst.reason));
    }

    setPrediccionLoading(false);
    setEstimacionLoading(false);
  };

  useEffect(() => {
    if (selectedEvaluacionId) runAllForEvaluacion(selectedEvaluacionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEvaluacionId]);

  return (
    <SafeAreaView style={styles.container} edges={[ 'top' ]}>
      <ScreenHeader title="Transformada Laplace" />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          {prediccionLoading ? (
            <LoadingSpinner message="Cargando predicción..." />
          ) : prediccionResult ? (
            (() => {
              const serie = Array.isArray(prediccionResult.serie_original) ? prediccionResult.serie_original.map((n: any) => Number(n)) : [];
              const preds = Array.isArray(prediccionResult.predicciones) ? prediccionResult.predicciones.map((n: any) => Number(n)) : [];
              const combinado = [...serie, ...preds];
              const labels = combinado.map((_, i) => (i < serie.length ? String(i + 1) : `+${i - serie.length + 1}`));

              return (
                <View style={{ paddingVertical: 12 }}>
                  <Text style={styles.chartTitle}>Serie Histórica + Predicción</Text>
                  <Chart
                    type="line"
                    data={{ labels, datasets: [{ data: combinado }] }}
                    height={280}
                    smooth={false}
                    chartConfig={{ color: (opacity = 1) => colors.primary, propsForDots: { r: '2' } }}
                    maxPoints={MAX_POINTS}
                  />
                  <Text style={styles.hint}>{combinado.length > MAX_POINTS ? `Mostrando ${MAX_POINTS} de ${combinado.length} puntos (muestreo)` : `Mostrando ${combinado.length} puntos`}</Text>
                </View>
              );
            })()
          ) : (
            <View style={{ paddingVertical: 12 }}>
              <Text style={styles.chartTitle}>Serie Histórica + Predicción</Text>
              <Chart type="line" data={{ labels: ['-'], datasets: [{ data: [0] }] }} height={280} />
            </View>
          )}

          {estimacionLoading ? (
            <LoadingSpinner message="Cargando estimación..." />
          ) : estimacionResult ? (
            (() => {
              const muestras = Array.isArray(estimacionResult.muestras) ? estimacionResult.muestras.map((n: any) => Number(n)) : [];
              const estim = Array.isArray(estimacionResult.estimacion) ? estimacionResult.estimacion.map((n: any) => Number(n)) : [];
              const combined = [...muestras, ...estim];
              const labels = combined.map((_, i) => `${i + 1}`);

              return (
                <View style={{ paddingVertical: 12, marginTop: 12 }}>
                  <Text style={styles.chartTitle}>Muestras + Estimación</Text>
                  <Chart
                    type="line"
                    data={{ labels, datasets: [{ data: combined }] }}
                    height={280}
                    smooth={false}
                    chartConfig={{ color: (opacity = 1) => colors.accentIndigo, propsForDots: { r: '2' } }}
                    maxPoints={MAX_POINTS}
                  />
                  <Text style={styles.hint}>{combined.length > MAX_POINTS ? `Mostrando ${MAX_POINTS} de ${combined.length} puntos (muestreo)` : `Mostrando ${combined.length} puntos`}</Text>
                </View>
              );
            })()
          ) : (
            <View style={{ paddingVertical: 12, marginTop: 12 }}>
              <Text style={styles.chartTitle}>Muestras + Estimación</Text>
              <Chart type="line" data={{ labels: ['-'], datasets: [{ data: [0] }] }} height={280} />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  description: {
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  resultBox: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  resultRow: {
    marginBottom: 8,
  },
  resultLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  resultValue: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 8 },
});
