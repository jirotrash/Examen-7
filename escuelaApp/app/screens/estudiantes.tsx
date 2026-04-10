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
  fetchEstudiantes as gqlFetchEstudiantes,
  fetchEstudiantesPage as gqlFetchEstudiantesPage,
  createEstudiante as gqlCreateEstudiante,
  updateEstudiante as gqlUpdateEstudiante,
  deleteEstudiante as gqlDeleteEstudiante,
  Estudiante as GqlEstudiante,
} from '../../src/api/escuela';

export default function EstudiantesScreen() {
  const [estudiantes, setEstudiantes] = useState<GqlEstudiante[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEstudiante, setEditingEstudiante] = useState<GqlEstudiante | null>(null);
  const [formData, setFormData] = useState({ nombre: '', grupo: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEstudiantes = useCallback(
    async (pageToLoad = 0, replace = false) => {
      try {
        setError(null);
        if (pageToLoad === 0) setLoading(true);
        else setLoadingMore(true);

        const { estudiantes: lista, total: totalCount } = await gqlFetchEstudiantesPage(
          PAGE_SIZE,
          pageToLoad * PAGE_SIZE
        );

        setTotal(totalCount);
        setHasMore((pageToLoad + 1) * PAGE_SIZE < totalCount);

        if (replace || pageToLoad === 0) {
          setEstudiantes(lista);
        } else {
          setEstudiantes((prev) => [...prev, ...lista]);
        }

        setPage(pageToLoad);
      } catch (err: any) {
        setError(err.message || 'Error al cargar estudiantes');
        console.error('Error fetching estudiantes (GraphQL):', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    loadEstudiantes();
  }, [loadEstudiantes]);

  const handleRefresh = () => {
    setRefreshing(true);
    // reload first page
    loadEstudiantes(0, true);
  };

  const openCreateModal = () => {
    setEditingEstudiante(null);
    setFormData({ nombre: '', grupo: '' });
    setModalVisible(true);
  };

  const openEditModal = (estudiante: GqlEstudiante) => {
    setEditingEstudiante(estudiante);
    setFormData({ nombre: estudiante.nombre || '', grupo: estudiante.grupo || '' });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!formData.nombre.trim() || !formData.grupo.trim()) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    setSaving(true);
    try {
      if (editingEstudiante) {
        // Convertir explícitamente a número para asegurar que GraphQL reciba Int
        const id = Number(editingEstudiante.id);
        await gqlUpdateEstudiante(id, formData);
      } else {
        await gqlCreateEstudiante(formData);
      }
      setModalVisible(false);
      // recargar desde primera página para reflejar cambios
      loadEstudiantes(0, true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Error al guardar estudiante');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (estudiante: GqlEstudiante) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Estás seguro de eliminar a ${estudiante.nombre}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
              try {
              const id = Number(estudiante.id);
              await gqlDeleteEstudiante(id);
              // recargar desde primera página
              loadEstudiantes(0, true);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Error al eliminar estudiante');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Estudiantes" />
        <LoadingSpinner message="Cargando estudiantes..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Estudiantes" showAddButton onAddPress={openCreateModal} />
      
      {error ? (
        <EmptyState
          icon="alert-circle"
          title="Error de conexión"
          message={error}
          actionLabel="Reintentar"
          onAction={loadEstudiantes}
        />
      ) : estudiantes.length === 0 ? (
        <EmptyState
          icon="people"
          title="Sin estudiantes"
          message="Aún no hay estudiantes registrados"
          actionLabel="Agregar estudiante"
          onAction={openCreateModal}
        />
      ) : (
        <FlatList
          data={estudiantes}
          keyExtractor={(item, index) => (item.id ? String(item.id) : String(index))}
          renderItem={({ item }) => (
            <Card onEdit={() => openEditModal(item)} onDelete={() => handleDelete(item)}>
              <Text style={styles.nombre}>{item.nombre}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Grupo {item.grupo}</Text>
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
              loadEstudiantes(page + 1);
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
        title={editingEstudiante ? 'Editar Estudiante' : 'Nuevo Estudiante'}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
        loading={saving}
      >
        <InputField
          label="Nombre"
          value={formData.nombre}
          onChangeText={(text) => setFormData({ ...formData, nombre: text })}
          placeholder="Ej: Sofía Martínez"
        />
        <InputField
          label="Grupo"
          value={formData.grupo}
          onChangeText={(text) => setFormData({ ...formData, grupo: text })}
          placeholder="Ej: A, B, C"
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
  nombre: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  badge: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});
