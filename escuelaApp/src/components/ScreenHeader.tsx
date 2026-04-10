import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useNavigation } from '@react-navigation/native';

const colors = {
  surface: '#FFFFFF',
  textPrimary: '#1A1A1A',
  primary: '#424242',
  border: '#E0E0E0',
};

interface ScreenHeaderProps {
  title: string;
  showAddButton?: boolean;
  onAddPress?: () => void;
  showBack?: boolean;
}

const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, showAddButton, onAddPress, showBack = true }) => {
  const router = useRouter();
  const navigation = useNavigation() as any;

  return (
    <View style={styles.header}>
      {showBack ? (
        <TouchableOpacity
          onPress={() => {
            // Evitar dispatch de GO_BACK cuando no hay historial
            if (typeof navigation?.canGoBack === 'function' && navigation.canGoBack()) {
              navigation.goBack();
            } else {
              // Si no hay historial, ir a la ruta raíz para evitar la warning
              router.replace('/');
            }
          }}
          style={styles.menuButton}
        >
          <Ionicons name="arrow-back" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}
      <Text style={styles.title}>{title}</Text>
      {showAddButton ? (
        <TouchableOpacity onPress={onAddPress} style={styles.addButton}>
          <Ionicons name="add-circle" size={28} color={colors.primary} />
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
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
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  addButton: {
    padding: 4,
  },
  placeholder: {
    width: 36,
  },
});

export default ScreenHeader;
