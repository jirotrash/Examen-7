import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../src/components/ScreenHeader';
import MenuListItem from '../../src/components/MenuListItem';
import LoadingSpinner from '../../src/components/LoadingSpinner';
import colors from '../../src/theme/colors';
import {
  calcularPromedio as gqlCalcularPromedio,
  obtenerCalificacionMaxima as gqlObtenerCalificacionMaxima,
  contarEvaluacionesPorFecha as gqlContarEvaluacionesPorFecha,
} from '../../src/api/escuela';
import Chart from '../../src/components/Chart';

interface ConsultaResult {
  title: string;
  data: any;
  loading: boolean;
  error: string | null;
}

export default function ConsultasScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('all');
  const [results, setResults] = useState<Record<string, ConsultaResult>>({
    promedio: { title: '4. Calcular Promedio', data: null, loading: false, error: null },
    maxima: { title: '5. Calificación Máxima', data: null, loading: false, error: null },
    porFecha: { title: '6. Evaluaciones por Fecha', data: null, loading: false, error: null },
  });

  const executeConsulta = async (key: string) => {
    setResults((prev) => ({
      ...prev,
      [key]: { ...prev[key], loading: true, error: null },
    }));

    try {
      let data: any = null;
      switch (key) {
        case 'promedio':
          data = await gqlCalcularPromedio();
          break;
        case 'maxima':
          data = await gqlObtenerCalificacionMaxima();
          break;
        case 'porFecha':
          data = await gqlContarEvaluacionesPorFecha();
          break;
      }
      setResults((prev) => ({
        ...prev,
        [key]: { ...prev[key], data, loading: false },
      }));
    } catch (err: any) {
      setResults((prev) => ({
        ...prev,
        [key]: { ...prev[key], error: err.message || 'Error en consulta', loading: false },
      }));
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    Promise.all([
      executeConsulta('promedio'),
      executeConsulta('maxima'),
      executeConsulta('porFecha'),
    ]).finally(() => setRefreshing(false));
  };

  const toggleSection = (key: string) => {
    if (expandedSection === key) {
      setExpandedSection(null);
    } else {
      setExpandedSection(key);
      if (!results[key].data && !results[key].loading) {
        executeConsulta(key);
      }
    }
  };

  useEffect(() => {
    // expand all sections and load data automatically on mount
    setExpandedSection('all');
    handleRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderPromedioContent = () => {
    const data = results.promedio.data;
    if (!data) return null;

    const byStudent = data.promedio_por_estudiante ?? [];
    const labels = byStudent.map((it: any) => it.nombre);
    const values = byStudent.map((it: any) => Number(it.promedio ?? 0));
    const maxPoints = 12;
    const sliceStart = Math.max(0, labels.length - maxPoints);

    return (
      <View style={styles.resultContent}>
        <View style={styles.highlightBox}>
          <Text style={styles.highlightLabel}>Promedio General</Text>
          <Text style={styles.highlightValue}>{data.promedio_general?.toFixed(2) || 'N/A'}</Text>
        </View>

        {byStudent.length > 0 && (
          <View style={{ marginTop: 12 }}>
            <Chart
              type="bar"
              data={{ labels: labels.slice(sliceStart), datasets: [{ data: values.slice(sliceStart) }] }}
              height={180}
            />

            <View style={styles.listSection}>
              <Text style={styles.listTitle}>Por Estudiante:</Text>
              {byStudent.map((item: any, index: number) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.listItemName}>{item.nombre}</Text>
                  <Text style={styles.listItemValue}>{item.promedio?.toFixed(2)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderMaximaContent = () => {
    const data = results.maxima.data;
    if (!data) return null;

    return (
      <View style={styles.resultContent}>
        <View style={styles.highlightBox}>
          <Text style={styles.highlightLabel}>Calificación Máxima</Text>
          <Text style={[styles.highlightValue, { color: colors.success }]}> 
            {data.calificacion_maxima ?? 'N/A'}
          </Text>
        </View>

        <View style={{ marginTop: 12 }}>
          <Chart type="bar" data={{ labels: ['Máx'], datasets: [{ data: [Number(data.calificacion_maxima ?? 0)] }] }} height={120} />
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="person" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>{data.nombre || 'Sin datos'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="document-text" size={16} color={colors.textSecondary} />
          <Text style={styles.detailText}>{data.evaluacion_titulo || 'Sin datos'}</Text>
        </View>
      </View>
    );
  };

  const renderPorFechaContent = () => {
    const data = results.porFecha.data;
    if (!data || !Array.isArray(data)) return null;

    return (
      <View style={styles.resultContent}>
        {data.length === 0 ? (
          <Text style={styles.noDataText}>No hay evaluaciones registradas</Text>
        ) : (
          <View>
            {/* chart: last N dates */}
            {(() => {
              const labels = data.map((d: any) => d.fecha);
              const values = data.map((d: any) => Number(d.cantidad ?? 0));
              const maxPoints = 12;
              const sliceStart = Math.max(0, labels.length - maxPoints);
              return (
                <Chart
                  type="bar"
                  data={{ labels: labels.slice(sliceStart), datasets: [{ data: values.slice(sliceStart) }] }}
                  height={200}
                />
              );
            })()}

            <View style={{ marginTop: 12 }}>
              {data.map((item: any, index: number) => (
                <View key={index} style={styles.dateItem}>
                  <Text style={styles.dateText}>{item.fecha}</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>{item.cantidad}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderSection = (key: string, icon: keyof typeof Ionicons.glyphMap, renderContent: () => React.ReactNode) => {
    const result = results[key];
    const isExpanded = expandedSection === 'all' || expandedSection === key;

    return (
      <View style={styles.section}>
        <MenuListItem
          title={result.title}
          icon={icon}
          onPress={() => toggleSection(key)}
          right={<Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={24} color={colors.textSecondary} />}
        />
        {isExpanded && (
          <View style={styles.sectionBody}>
            {result.loading ? (
              <LoadingSpinner message="Ejecutando consulta..." />
            ) : result.error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{result.error}</Text>
                <TouchableOpacity onPress={() => executeConsulta(key)}>
                  <Text style={styles.retryText}>Reintentar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              renderContent()
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Consultas" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <Text style={styles.info}>
          Selecciona una consulta para ver los resultados
        </Text>

        {renderSection('promedio', 'calculator', renderPromedioContent)}
        {renderSection('maxima', 'trophy', renderMaximaContent)}
        {renderSection('porFecha', 'calendar', renderPorFechaContent)}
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
  info: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginLeft: 12,
  },
  sectionBody: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: 16,
    minHeight: 100,
  },
  resultContent: {
    gap: 12,
  },
  highlightBox: {
    backgroundColor: colors.surfaceVariant,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  highlightLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  highlightValue: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
  },
  listSection: {
    marginTop: 8,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  listItemName: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  listItemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  detailText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  dateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dateText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  countBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },
  errorBox: {
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    fontSize: 14,
    color: colors.error,
    marginBottom: 8,
  },
  retryText: {
    fontSize: 14,
    color: colors.info,
    fontWeight: '600',
  },
  noDataText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
