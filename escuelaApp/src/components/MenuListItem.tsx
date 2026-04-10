import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme/colors';

type Props = {
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  highlighted?: boolean;
  right?: React.ReactNode;
};

export default function MenuListItem({
  title,
  description,
  icon = 'ellipse',
  onPress,
  highlighted = false,
  right,
}: Props) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.container, highlighted && styles.containerActive]}
    >
      <View style={[styles.iconWrap, highlighted && styles.iconWrapActive]}>
        <Ionicons name={icon as any} size={20} color={highlighted ? '#fff' : colors.primary} />
      </View>

      <View style={styles.textWrap}>
        <Text style={[styles.title, highlighted && styles.titleActive]} numberOfLines={1}>
          {title}
        </Text>
        {description ? <Text style={styles.description} numberOfLines={1}>{description}</Text> : null}
      </View>

      <View style={styles.rightWrap}>{right ?? <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />}</View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  containerActive: {
    backgroundColor: colors.surfaceVariant,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primary,
  },
  textWrap: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  titleActive: {
    color: '#fff',
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightWrap: {
    marginLeft: 12,
  },
});
