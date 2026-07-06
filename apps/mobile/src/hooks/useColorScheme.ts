import { useColorScheme as _useColorScheme } from 'react-native';
import { Colors } from '@/constants/Colors';

export function useColorScheme() {
  const colorScheme = _useColorScheme();
  return colorScheme ?? 'light';
}

export function useTheme() {
  const colorScheme = useColorScheme();
  return Colors[colorScheme];
}