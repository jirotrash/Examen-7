import React from 'react';
import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="screens/estudiantes" />
      <Stack.Screen name="screens/evaluaciones" />
      <Stack.Screen name="screens/calificaciones" />
      <Stack.Screen name="screens/consultas" />
      <Stack.Screen name="screens/laplace" />
    </Stack>
  );
}
