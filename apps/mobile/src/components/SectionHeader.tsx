import { View } from 'react-native';

import { AnimatedPressable } from './AnimatedPressable';
import { styles } from './SectionHeader.styles';
import { ThemedText } from './themed-text';

interface SectionHeaderProps {
  title: string;
  link: { label: string; accessibilityLabel: string; onPress: () => void };
}

// Titulo de un bloque con un enlace a verlo entero.
export const SectionHeader = ({ title, link }: SectionHeaderProps) => (
  <View style={styles.header}>
    <ThemedText type="smallBold" accessibilityRole="header">
      {title}
    </ThemedText>
    <AnimatedPressable
      accessibilityRole="link"
      accessibilityLabel={link.accessibilityLabel}
      onPress={link.onPress}
      style={styles.link}>
      <ThemedText type="small" themeColor="textSecondary">
        {link.label}
      </ThemedText>
    </AnimatedPressable>
  </View>
);
