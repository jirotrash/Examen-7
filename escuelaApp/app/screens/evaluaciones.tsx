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
import colors from '../../src/theme/colors';
import {
  fetchEvaluacionesPage as gqlFetchEvaluacionesPage,
  createEvaluacion as gqlCreateEvaluacion,
  updateEvaluacion as gqlUpdateEvaluacion,
  deleteEvaluacion as gqlDeleteEvaluacion,
  Evaluacion as GqlEvaluacion,
} from '../../src/api/escuela';

export default function EvaluacionesScreen() {
  const [evaluaciones, setEvaluaciones] = useState<GqlEvaluacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvaluacion, setEditingEvaluacion] = useState<GqlEvaluacion | null>(null);
  const [formData, setFormData] = useState({ titulo: '', fecha: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEvaluaciones = useCallback(
    async (pageToLoad = 0, replace = false) => {
      try {
        setError(null);
        if (pageToLoad === 0) setLoading(true);
        else setLoadingMore(true);

        const { evaluaciones: lista, total: totalCount } = await gqlFetchEvaluacionesPage(
          PAGE_SIZE,
          pageToLoad * PAGE_SIZE
        );

        setTotal(totalCount);
        setHasMore((pageToLoad + 1) * PAGE_SIZE < totalCount);

        if (replace || pageToLoad === 0) setEvaluaciones(lista);
        else setEvaluaciones((prev) => [...prev, ...lista]);

        setPage(pageToLoad);
      } catch (err: any) {
        setError(err.message || 'Error al cargar evaluaciones');
        console.error('Error fetching evaluaciones (GraphQL):', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    loadEvaluaciones();
  }, [loadEvaluaciones]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadEvaluaciones(0, true);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const openCreateModal = () => {
    setEditingEvaluacion(null);
    setFormData({ titulo: '', fecha: new Date().toISOString().split('T')[0] });
    setModalVisible(true);
  };

  const openEditModal = (evaluacion: GqlEvaluacion) => {
    setEditingEvaluacion(evaluacion);
    setFormData({
      titulo: evaluacion.titulo,
      fecha: evaluacion.fecha.split('T')[0],
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!formData.titulo.trim() || !formData.fecha.trim()) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    // Validar formato de fecha
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(formData.fecha)) {
      Alert.alert('Error', 'Formato de fecha inválido. Use YYYY-MM-DD');
      return;
    }

    setSaving(true);
    try {
        if (editingEvaluacion) {
          // Convertir explícitamente a número
          const id = Number(editingEvaluacion.id);
          await gqlUpdateEvaluacion(id, formData);
        } else {
          await gqlCreateEvaluacion(formData);
        }
        setModalVisible(false);
        // recargar primera página
        loadEvaluaciones(0, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Error al guardar evaluación');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (evaluacion: GqlEvaluacion) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Estás seguro de eliminar "${evaluacion.titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
            onPress: async () => {
            try {
              const id = Number(evaluacion.id);
              await gqlDeleteEvaluacion(id);
              // recargar primera página
              loadEvaluaciones(0, true);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Error al eliminar evaluación');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Evaluaciones" />
        <LoadingSpinner message="Cargando evaluaciones..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Evaluaciones" showAddButton onAddPress={openCreateModal} />
      
      {error ? (
        <EmptyState
          icon="alert-circle"
          title="Error de conexión"
          message={error}
          actionLabel="Reintentar"
          onAction={() => loadEvaluaciones(0, true)}
        />
      ) : evaluaciones.length === 0 ? (
        <EmptyState
          icon="document-text"
          title="Sin evaluaciones"
          message="Aún no hay evaluaciones registradas"
          actionLabel="Agregar evaluación"
          onAction={openCreateModal}
        />
      ) : (
        <FlatList
          data={evaluaciones}
          keyExtractor={(item, index) => (item.id ? String(item.id) : String(index))}
          renderItem={({ item }) => (
            <Card onEdit={() => openEditModal(item)} onDelete={() => handleDelete(item)}>
              <Text style={styles.titulo}>{item.titulo}</Text>
              <View style={styles.fechaContainer}>
                <Text style={styles.fechaLabel}>Fecha:</Text>
                <Text style={styles.fecha}>{formatDate(item.fecha || '')}</Text>
              </View>
            </Card>
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (!loadingMore && !loading && hasMore) {
              loadEvaluaciones(page + 1);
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
        title={editingEvaluacion ? 'Editar Evaluación' : 'Nueva Evaluación'}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
        loading={saving}
      >
        <InputField
          label="Título"
          value={formData.titulo}
          onChangeText={(text) => setFormData({ ...formData, titulo: text })}
          placeholder="Ej: Examen Parcial"
        />
        <InputField
          label="Fecha (YYYY-MM-DD)"
          value={formData.fecha}
          onChangeText={(text) => setFormData({ ...formData, fecha: text })}
          placeholder="Ej: 2025-03-10"
          keyboardType="default"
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
  titulo: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  fechaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fechaLabel: {
    fontSize: 13,
    color: colors.textTertiary,
    marginRight: 4,
  },
  fecha: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
