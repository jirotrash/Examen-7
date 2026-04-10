import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../src/components/ScreenHeader';
import Card from '../../src/components/Card';
import LoadingSpinner from '../../src/components/LoadingSpinner';
import EmptyState from '../../src/components/EmptyState';
import FormModal from '../../src/components/FormModal';
import InputField from '../../src/components/InputField';
import SelectField from '../../src/components/SelectField';
import colors from '../../src/theme/colors';
import {
  fetchCalificacionesPage as gqlFetchCalificacionesPage,
  createCalificacion as gqlCreateCalificacion,
  updateCalificacion as gqlUpdateCalificacion,
  deleteCalificacion as gqlDeleteCalificacion,
  fetchEstudiantes as gqlFetchEstudiantes,
  fetchEvaluaciones as gqlFetchEvaluaciones,
  Calificacion as GqlCalificacion,
  Estudiante as GqlEstudiante,
  Evaluacion as GqlEvaluacion,
} from '../../src/api/escuela';

export default function CalificacionesScreen() {
  const [calificaciones, setCalificaciones] = useState<GqlCalificacion[]>([]);
  const [estudiantes, setEstudiantes] = useState<GqlEstudiante[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<GqlEvaluacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCalificacion, setEditingCalificacion] = useState<GqlCalificacion | null>(null);
  const [formData, setFormData] = useState({
    estudiante_id: '',
    evaluacion_id: '',
    calificacion: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCalificaciones = useCallback(
    async (pageToLoad = 0, replace = false) => {
      try {
        setError(null);
        if (pageToLoad === 0) setLoading(true);
        else setLoadingMore(true);

        const { calificaciones: lista } = await gqlFetchCalificacionesPage(PAGE_SIZE, pageToLoad * PAGE_SIZE);

        setHasMore(lista.length === PAGE_SIZE);

        if (replace || pageToLoad === 0) setCalificaciones(lista);
        else setCalificaciones((prev) => [...prev, ...lista]);

        setPage(pageToLoad);
      } catch (err: any) {
        setError(err.message || 'Error al cargar calificaciones');
        console.error('Error fetching calificaciones (GraphQL):', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  const loadLookupData = useCallback(async () => {
    try {
      const [estList, evalList] = await Promise.all([
        gqlFetchEstudiantes(),
        gqlFetchEvaluaciones(),
      ]);
      setEstudiantes(estList);
      setEvaluaciones(evalList);
    } catch (err: any) {
      console.error('Error fetching lookup data:', err);
    }
  }, []);

  useEffect(() => {
    // cargar lookups y primera página
    loadLookupData();
    loadCalificaciones(0, true);
  }, [loadLookupData, loadCalificaciones]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadCalificaciones(0, true);
  };

  const getEstudianteNombre = (id: number) => {
    const est = estudiantes.find((e) => e.id === id);
    return est?.nombre || 'Desconocido';
  };

  const getEvaluacionTitulo = (id: number) => {
    const ev = evaluaciones.find((e) => e.id === id);
    return ev?.titulo || 'Desconocida';
  };

  const openCreateModal = () => {
    setEditingCalificacion(null);
    setFormData({ estudiante_id: '', evaluacion_id: '', calificacion: '' });
    setModalVisible(true);
  };

  const openEditModal = (calificacion: GqlCalificacion) => {
    setEditingCalificacion(calificacion);
    setFormData({
      estudiante_id: String(calificacion.estudiante_id),
      evaluacion_id: String(calificacion.evaluacion_id),
      calificacion: String(calificacion.calificacion),
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!formData.estudiante_id || !formData.evaluacion_id || !formData.calificacion) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    const cal = parseInt(formData.calificacion, 10);
    if (isNaN(cal) || cal < 0 || cal > 100) {
      Alert.alert('Error', 'La calificación debe ser un número entre 0 y 100');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        estudiante_id: Number(formData.estudiante_id),
        evaluacion_id: Number(formData.evaluacion_id),
        calificacion: cal,
      };

      if (editingCalificacion) {
        // Convertir explícitamente a número
        const id = Number(editingCalificacion.id);
        await gqlUpdateCalificacion(id, payload);
      } else {
        await gqlCreateCalificacion(payload);
      }
      setModalVisible(false);
      // recargar primera página
      loadCalificaciones(0, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Error al guardar calificación');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (calificacion: GqlCalificacion) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de eliminar esta calificación?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const id = Number(calificacion.id);
              await gqlDeleteCalificacion(id);
              // recargar primera página
              loadCalificaciones(0, true);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Error al eliminar calificación');
            }
          },
        },
      ]
    );
  };

  const getCalificacionColor = (cal: number) => {
    if (cal >= 90) return colors.success;
    if (cal >= 70) return colors.info;
    if (cal >= 60) return colors.warning;
    return colors.error;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Calificaciones" />
        <LoadingSpinner message="Cargando calificaciones..." />
      </SafeAreaView>
    );
  }

  const estudianteOptions = estudiantes.map((e) => ({ value: String(e.id), label: e.nombre }));

  const evaluacionOptions = evaluaciones.map((e) => ({ value: String(e.id), label: e.titulo }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Calificaciones" showAddButton onAddPress={openCreateModal} />
      
      {error ? (
        <EmptyState
          icon="alert-circle"
          title="Error de conexión"
          message={error}
          actionLabel="Reintentar"
          onAction={() => loadCalificaciones(0, true)}
        />
      ) : calificaciones.length === 0 ? (
        <EmptyState
          icon="stats-chart"
          title="Sin calificaciones"
          message="Aún no hay calificaciones registradas"
          actionLabel="Agregar calificación"
          onAction={openCreateModal}
        />
      ) : (
        <FlatList
          data={calificaciones}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Card onEdit={() => openEditModal(item)} onDelete={() => handleDelete(item)}>
              <View style={styles.cardHeader}>
                <Text style={styles.estudianteNombre}>
                  {item.estudiante_nombre || getEstudianteNombre(item.estudiante_id)}
                </Text>
                <View
                  style={[
                    styles.calificacionBadge,
                    { backgroundColor: getCalificacionColor(item.calificacion) },
                  ]}
                >
                  <Text style={styles.calificacionText}>{item.calificacion}</Text>
                </View>
              </View>
              <Text style={styles.evaluacionTitulo}>
                {item.evaluacion_titulo || getEvaluacionTitulo(item.evaluacion_id)}
              </Text>
            </Card>
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (!loadingMore && !loading && hasMore) {
              loadCalificaciones(page + 1);
            }
          }}
          ListFooterComponent={() =>
            loadingMore ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ margin: 12 }} />
            ) : null
          }
        />
      )}

      <FormModal
        visible={modalVisible}
        title={editingCalificacion ? 'Editar Calificación' : 'Nueva Calificación'}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
        loading={saving}
      >
        <SelectField
          label="Estudiante"
          value={formData.estudiante_id}
          options={estudianteOptions}
          onChange={(value) => setFormData({ ...formData, estudiante_id: value })}
          placeholder="Seleccionar estudiante..."
        />
        <SelectField
          label="Evaluación"
          value={formData.evaluacion_id}
          options={evaluacionOptions}
          onChange={(value) => setFormData({ ...formData, evaluacion_id: value })}
          placeholder="Seleccionar evaluación..."
        />
        <InputField
          label="Calificación (0-100)"
          value={formData.calificacion}
          onChangeText={(text) => setFormData({ ...formData, calificacion: text })}
          placeholder="Ej: 95"
          keyboardType="numeric"
        />
      </FormModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    paddingVertical: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  estudianteNombre: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  calificacionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  calificacionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  evaluacionTitulo: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
