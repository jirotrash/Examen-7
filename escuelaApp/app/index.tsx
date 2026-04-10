import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import colors from '../src/theme/colors';
import MenuListItem from '../src/components/MenuListItem';
import Chart from '../src/components/Chart';
import LoadingSpinner from '../src/components/LoadingSpinner';
import { consultasAPI } from '../src/services/api';
import { fetchEvaluaciones } from '../src/api/escuela';
import { Alert } from 'react-native';

const { width } = Dimensions.get('window');

// colors imported from src/theme/colors

type MenuItem = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
};

const menuItems: MenuItem[] = [
  {
    title: 'Inicio',
    description: 'Pantalla principal',
    icon: 'home',
    route: '/',
  },
  {
    title: 'Estudiantes',
    description: 'Gestionar estudiantes registrados',
    icon: 'people',
    route: '/screens/estudiantes',
  },
  {
    title: 'Evaluaciones',
    description: 'Administrar exámenes y evaluaciones',
    icon: 'document-text',
    route: '/screens/evaluaciones',
  },
  {
    title: 'Calificaciones',
    description: 'Registrar y consultar notas',
    icon: 'stats-chart',
    route: '/screens/calificaciones',
  },
  {
    title: 'Consultas',
    description: 'Promedios, máximos y estadísticas',
    icon: 'search',
    route: '/screens/consultas',
  },
  {
    title: 'Transformada Laplace',
    description: 'Predicción y estimación avanzada',
    icon: 'analytics',
    route: '/screens/laplace',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigateTo = (route: string) => {
    setDrawerOpen(false);
    setTimeout(() => {
      router.push(route as any);
    }, 150);
  };

  // Laplace preview modal state
  const [laplaceModalVisible, setLaplaceModalVisible] = useState(false);
  const [laplaceLoading, setLaplaceLoading] = useState(false);
  const [laplaceResult, setLaplaceResult] = useState<any>(null);
  const [laplaceError, setLaplaceError] = useState<string | null>(null);
  const [laplaceIndex, setLaplaceIndex] = useState(0);

  // Estimación modal state
  const [estimacionModalVisible, setEstimacionModalVisible] = useState(false);
  const [estimacionLoading, setEstimacionLoading] = useState(false);
  const [estimacionResult, setEstimacionResult] = useState<any>(null);
  const [estimacionError, setEstimacionError] = useState<string | null>(null);
  const [estimacionIndex, setEstimacionIndex] = useState(0);

  const runLaplacePreview = async (nextIndex?: number) => {
    setLaplaceLoading(true);
    setLaplaceResult(null);
    setLaplaceError(null);
    try {
      const evals = await fetchEvaluaciones();
      const pasos = 3;

      if (Array.isArray(evals) && evals.length > 0) {
        const sorted = evals.slice().sort((a: any, b: any) => {
          const ad = a.fecha ? new Date(a.fecha).getTime() : 0;
          const bd = b.fecha ? new Date(b.fecha).getTime() : 0;
          if (bd !== ad) return bd - ad;
          return Number(b.id || 0) - Number(a.id || 0);
        });
        
        // Rotar entre evaluaciones disponibles
        const currentIndex = nextIndex !== undefined ? nextIndex : laplaceIndex;
        const chosen = sorted[currentIndex % sorted.length];
        setLaplaceIndex(currentIndex);
        
        const response = await consultasAPI.predecirValoresFuturosByEvaluacion(Number(chosen.id), pasos);
        setLaplaceResult({ ...response.data, evaluacionLabel: chosen.titulo ?? `Evaluación ${chosen.id}` });
        return;
      }

      // Fallback con datos aleatorios cada vez
      const randomData = Array.from({ length: 7 }, () => Math.floor(Math.random() * 30) + 70);
      const fallbackResponse = await consultasAPI.predecirValoresFuturos(randomData, pasos);
      setLaplaceResult({ ...fallbackResponse.data, evaluacionLabel: 'Serie de ejemplo' });
    } catch (err: any) {
      console.warn('Laplace preview failed', err?.message || err);
      const status = err?.response?.status;
      if (status === 404) {
        setLaplaceError('El endpoint /api/consultas/laplace-prediccion no esta activo. Reinicia el backend de NestJS.');
      } else {
        setLaplaceError(err?.message || 'No se pudo ejecutar la prediccion con el backend.');
      }
    } finally {
      setLaplaceLoading(false);
    }
  };

  const openLaplacePreview = async () => {
    setLaplaceModalVisible(true);
    setLaplaceIndex(0);
    await runLaplacePreview(0);
  };

  const nextLaplace = async () => {
    const nextIdx = laplaceIndex + 1;
    await runLaplacePreview(nextIdx);
  };

  const runEstimacionPreview = async (nextIndex?: number) => {
    setEstimacionLoading(true);
    setEstimacionResult(null);
    setEstimacionError(null);
    try {
      const evals = await fetchEvaluaciones();

      if (Array.isArray(evals) && evals.length > 0) {
        const sorted = evals.slice().sort((a: any, b: any) => {
          const ad = a.fecha ? new Date(a.fecha).getTime() : 0;
          const bd = b.fecha ? new Date(b.fecha).getTime() : 0;
          if (bd !== ad) return bd - ad;
          return Number(b.id || 0) - Number(a.id || 0);
        });
        
        // Rotar entre evaluaciones disponibles
        const currentIndex = nextIndex !== undefined ? nextIndex : estimacionIndex;
        const chosen = sorted[currentIndex % sorted.length];
        setEstimacionIndex(currentIndex);
        
        const response = await consultasAPI.estimarComportamientoByEvaluacion(Number(chosen.id));
        setEstimacionResult({ ...response.data, evaluacionLabel: chosen.titulo ?? `Evaluación ${chosen.id}` });
        return;
      }

      // Fallback con datos aleatorios cada vez
      const randomData = Array.from({ length: 7 }, () => Math.floor(Math.random() * 30) + 70);
      const fallbackResponse = await consultasAPI.estimarComportamientoSenal(randomData);
      setEstimacionResult({ ...fallbackResponse.data, evaluacionLabel: 'Serie de ejemplo' });
    } catch (err: any) {
      console.warn('Estimación preview failed', err?.message || err);
      const status = err?.response?.status;
      if (status === 404) {
        setEstimacionError('El endpoint /api/consultas/laplace-estimacion no esta activo. Reinicia el backend de NestJS.');
      } else {
        setEstimacionError(err?.message || 'No se pudo ejecutar la estimación con el backend.');
      }
    } finally {
      setEstimacionLoading(false);
    }
  };

  const openEstimacionPreview = async () => {
    setEstimacionModalVisible(true);
    setEstimacionIndex(0);
    await runEstimacionPreview(0);
  };

  const nextEstimacion = async () => {
    const nextIdx = estimacionIndex + 1;
    await runEstimacionPreview(nextIdx);
  };

  // exclude Laplace from quick access to avoid duplication with 'Procesamiento Avanzado'
  const quickAccessItems = menuItems.slice(1).filter((it) => it.route !== '/screens/laplace');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.menuButton}>
          <Ionicons name="menu" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Inicio</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Main Content */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <View style={styles.iconContainer}>
            <Ionicons name="school" size={48} color={colors.primary} />
          </View>
          <Text style={styles.welcomeTitle}>Sistema de Evaluaciones</Text>
          <Text style={styles.welcomeSubtitle}>Gestión académica simplificada</Text>
        </View>

        {/* Laplace preview modal */}
        <Modal visible={laplaceModalVisible} animationType="slide" transparent onRequestClose={() => setLaplaceModalVisible(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setLaplaceModalVisible(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Predecir valores futuros (Laplace)</Text>
                <TouchableOpacity onPress={() => setLaplaceModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {laplaceLoading ? (
                  <View style={{ alignItems: 'center', padding: 20 }}>
                    <LoadingSpinner message="Calculando predicción..." />
                  </View>
                ) : laplaceError ? (
                  <View style={styles.modalErrorBox}>
                    <Text style={styles.modalErrorText}>{laplaceError}</Text>
                    <TouchableOpacity onPress={runLaplacePreview}>
                      <Text style={styles.modalRetryText}>Reintentar</Text>
                    </TouchableOpacity>
                  </View>
                ) : laplaceResult ? (
                  <>
                    <Text style={styles.modalSubtitle}>{laplaceResult.evaluacionLabel ?? 'Serie local'}</Text>
                    <View style={{ marginTop: 12 }}>
                      {Array.isArray(laplaceResult.serie_original) && Array.isArray(laplaceResult.predicciones) && (() => {
                        const historico = laplaceResult.serie_original;
                        const futuro = laplaceResult.predicciones;
                        const combinado = [...historico, ...futuro];
                        const labels = combinado.map((_, i) => {
                          if (i < historico.length) return i === 0 || i === historico.length - 1 ? `${i+1}` : '';
                          return `+${i - historico.length + 1}`;
                        });
                        
                        return (
                          <>
                            <Chart 
                              type="line" 
                              data={{ 
                                labels, 
                                datasets: [
                                  { 
                                    data: combinado,
                                    color: (opacity = 1) => `rgba(6, 182, 212, ${opacity})`,
                                    strokeWidth: 3
                                  }
                                ] 
                              }} 
                              height={240}
                              chartConfig={{
                                backgroundGradientFrom: colors.surface,
                                backgroundGradientTo: colors.surface,
                                color: (opacity = 1) => `rgba(6, 182, 212, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
                                strokeWidth: 3,
                                decimalPlaces: 1,
                                propsForDots: { 
                                  r: '5',
                                  strokeWidth: '2',
                                  stroke: colors.primary,
                                  fill: colors.surface
                                },
                                propsForBackgroundLines: {
                                  stroke: `rgba(148, 163, 184, 0.1)`,
                                  strokeWidth: 1
                                }
                              }}
                            />
                            <View style={styles.modalLegend}>
                              <View style={styles.modalLegendItem}>
                                <View style={[styles.modalLegendDot, { backgroundColor: colors.primary }]} />
                                <Text style={styles.modalLegendText}>Histórico ({historico.length})</Text>
                              </View>
                              <View style={styles.modalLegendItem}>
                                <View style={[styles.modalLegendDot, { backgroundColor: colors.accentMagenta }]} />
                                <Text style={styles.modalLegendText}>Predicción ({futuro.length})</Text>
                              </View>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                    {laplaceResult.summary && (
                      <View style={styles.modalSummary}>
                        <Text style={styles.modalSmallTitle}>Próximo valor predicho</Text>
                        <Text style={styles.modalPred}>{laplaceResult.summary.prediccion}</Text>
                        {laplaceResult.summary.confianza_pct !== undefined && (
                          <Text style={styles.modalConfidence}>Confianza: {laplaceResult.summary.confianza_pct}%</Text>
                        )}
                      </View>
                    )}
                    <TouchableOpacity 
                      style={styles.modalButton} 
                      onPress={nextLaplace}
                      disabled={laplaceLoading}
                    >
                      <Ionicons name="eye" size={20} color={colors.textPrimary} />
                      <Text style={styles.modalButtonText}>Mostrar Predicciones</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Text style={{ color: colors.textSecondary }}>No hay datos de predicción disponibles.</Text>
                )}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Estimación de Señal modal */}
        <Modal visible={estimacionModalVisible} animationType="slide" transparent onRequestClose={() => setEstimacionModalVisible(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEstimacionModalVisible(false)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Comportamiento de Señal (Laplace)</Text>
                <TouchableOpacity onPress={() => setEstimacionModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {estimacionLoading ? (
                  <View style={{ alignItems: 'center', padding: 20 }}>
                    <LoadingSpinner message="Estimando comportamiento..." />
                  </View>
                ) : estimacionError ? (
                  <View style={styles.modalErrorBox}>
                    <Text style={styles.modalErrorText}>{estimacionError}</Text>
                    <TouchableOpacity onPress={runEstimacionPreview}>
                      <Text style={styles.modalRetryText}>Reintentar</Text>
                    </TouchableOpacity>
                  </View>
                ) : estimacionResult ? (
                  <>
                    <Text style={styles.modalSubtitle}>{estimacionResult.evaluacionLabel ?? 'Muestras locales'}</Text>
                    <View style={{ marginTop: 12 }}>
                      {Array.isArray(estimacionResult.muestras) && Array.isArray(estimacionResult.estimacion) && (() => {
                        const muestras = estimacionResult.muestras;
                        const estimacion = estimacionResult.estimacion;
                        const combinado = [...muestras, ...estimacion];
                        const labels = combinado.map((_, i) => {
                          if (i < muestras.length) return i === 0 || i === muestras.length - 1 ? `M${i+1}` : '';
                          return `E${i - muestras.length + 1}`;
                        });
                        
                        return (
                          <>
                            <Chart 
                              type="line" 
                              data={{ 
                                labels, 
                                datasets: [
                                  { 
                                    data: combinado,
                                    color: (opacity = 1) => `rgba(255, 45, 149, ${opacity})`,
                                    strokeWidth: 3
                                  }
                                ] 
                              }} 
                              height={240}
                              chartConfig={{
                                backgroundGradientFrom: colors.surface,
                                backgroundGradientTo: colors.surface,
                                color: (opacity = 1) => `rgba(255, 45, 149, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
                                strokeWidth: 3,
                                decimalPlaces: 1,
                                propsForDots: { 
                                  r: '5',
                                  strokeWidth: '2',
                                  stroke: colors.accentMagenta,
                                  fill: colors.surface
                                },
                                propsForBackgroundLines: {
                                  stroke: `rgba(148, 163, 184, 0.1)`,
                                  strokeWidth: 1
                                }
                              }}
                            />
                            <View style={styles.modalLegend}>
                              <View style={styles.modalLegendItem}>
                                <View style={[styles.modalLegendDot, { backgroundColor: colors.accentMagenta }]} />
                                <Text style={styles.modalLegendText}>Muestras ({muestras.length})</Text>
                              </View>
                              <View style={styles.modalLegendItem}>
                                <View style={[styles.modalLegendDot, { backgroundColor: colors.accentIndigo }]} />
                                <Text style={styles.modalLegendText}>Estimación ({estimacion.length})</Text>
                              </View>
                            </View>
                          </>
                        );
                      })()}
                    </View>
                    {estimacionResult.summary && (
                      <View style={styles.modalSummary}>
                        <Text style={styles.modalSmallTitle}>Estimación promedio</Text>
                        <Text style={styles.modalPred}>{estimacionResult.summary.prediccion}</Text>
                        {estimacionResult.summary.confianza_pct !== undefined && (
                          <Text style={styles.modalConfidence}>Confianza: {estimacionResult.summary.confianza_pct}%</Text>
                        )}
                      </View>
                    )}
                    <TouchableOpacity 
                      style={styles.modalButton} 
                      onPress={nextEstimacion}
                      disabled={estimacionLoading}
                    >
                      <Ionicons name="eye" size={20} color={colors.textPrimary} />
                      <Text style={styles.modalButtonText}>Mostrar Predicciones</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Text style={{ color: colors.textSecondary }}>No hay datos de estimación disponibles.</Text>
                )}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Quick Access */}
        <Text style={styles.sectionTitle}>Acceso Rápido</Text>
        <View style={styles.menuGrid}>
          {quickAccessItems.map((item, index) => (
            <MenuListItem
              key={index}
              title={item.title}
              description={item.description}
              icon={item.icon}
              onPress={() => navigateTo(item.route)}
              highlighted={item.route === '/screens/laplace'}
            />
          ))}
        </View>

        {/* Procesamiento avanzado */}
        <Text style={styles.sectionTitle}>Procesamiento Avanzado</Text>
        <View style={styles.advancedSection}>
          <MenuListItem
            title="Transformada Laplace"
            description="Predicción y estimación avanzada"
            icon="analytics"
            onPress={openLaplacePreview}
            highlighted
          />

          <MenuListItem
            title="Comportamiento de Señal"
            description="Estimación basada en muestras previas"
            icon="pulse"
            onPress={openEstimacionPreview}
          />
        </View>
      </ScrollView>

      {/* Drawer Modal */}
      <Modal
        visible={drawerOpen}
        animationType="none"
        transparent
        onRequestClose={() => setDrawerOpen(false)}
      >
        <Pressable style={styles.drawerOverlay} onPress={() => setDrawerOpen(false)}>
          <Pressable style={styles.drawer} onPress={(e) => e.stopPropagation()}>
            {/* Drawer Header */}
            <View style={styles.drawerHeader}>
              <View style={styles.drawerLogo}>
                <Ionicons name="school" size={36} color={colors.primary} />
              </View>
              <Text style={styles.drawerTitle}>Sistema de</Text>
              <Text style={styles.drawerSubtitle}>Evaluaciones</Text>
            </View>

            {/* Drawer Menu */}
            <ScrollView style={styles.drawerMenu}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.drawerItem}
                  onPress={() => navigateTo(item.route)}
                >
                  <Ionicons name={item.icon} size={22} color={colors.textSecondary} />
                  <Text style={styles.drawerItemText}>{item.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Drawer Footer */}
            <View style={styles.drawerFooter}>
              <Text style={styles.drawerFooterText}>Versión 1.0.0</Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  placeholder: {
    width: 36,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  welcomeSection: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: 24,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  menuGrid: {
    flexDirection: 'column',
    gap: 8,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    width: '48%',
    minHeight: 130,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  menuCardRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    width: '100%',
    minHeight: 72,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  menuIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 0,
  },
  menuText: { flex: 1, marginLeft: 12 },
  advancedSection: { marginTop: 12, marginBottom: 16 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
    maxHeight: '92%',
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalBody: { marginTop: 4 },
  modalSubtitle: { fontSize: 14, color: colors.textSecondary, marginBottom: 8 },
  modalSmallTitle: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
  modalPred: { fontSize: 32, fontWeight: '700', color: colors.primary },
  modalErrorBox: { paddingVertical: 12, alignItems: 'center' },
  modalErrorText: { color: colors.error, textAlign: 'center', marginBottom: 8 },
  modalRetryText: { color: colors.primary, fontWeight: '600' },
  modalLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalLegendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  modalLegendText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  modalSummary: {
    marginTop: 20,
    padding: 20,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalConfidence: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: colors.primary,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  menuCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  menuIconAccent: {
    backgroundColor: colors.primary,
  },
  cardBadge: {
    width: 40,
    height: 18,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.error,
    backgroundColor: 'transparent',
  },
  menuCardHighlight: {
    // subtle accent for highlighted card
    borderWidth: 0,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  menuDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  // infoBox and infoText removed
  // Drawer styles
  drawerOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    flexDirection: 'row',
  },
  drawer: {
    width: 280,
    backgroundColor: colors.drawerBackground,
    flex: 1,
  },
  drawerHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  drawerLogo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  drawerSubtitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  drawerMenu: {
    flex: 1,
    paddingTop: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  drawerItemText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
    marginLeft: 16,
  },
  drawerFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  drawerFooterText: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: 'center',
  },
});
