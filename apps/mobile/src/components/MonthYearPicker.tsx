import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from 'react-native-reanimated';

import { AnimatedPressable } from './AnimatedPressable';
import { IconButton } from './IconButton';
import { ThemedText } from './themed-text';
import { EASE_OUT } from '@/constants/motion';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, compareYearMonth, getCurrentYearMonth, type YearMonth } from '@/utils/date';
import { formatMonthYearLabel } from '@/utils/format';
import { styles } from './MonthYearPicker.styles';

interface MonthYearPickerProps {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
  // Cuantos meses por delante del actual se puede avanzar (0 = hasta el mes actual).
  maxMonthsAhead?: number;
  // El mes actual, si no es el del calendario.
  current?: YearMonth;
  // Segunda linea, debajo del mes (sus fechas). Con onDetailPress, tocar la etiqueta la cambia.
  detail?: string;
  onDetailPress?: () => void;
}

const LABEL_DURATION = 200;
const LABEL_LINE_HEIGHT = 20;
// Las dos lineas caben en el alto de las flechas: poner o quitar la segunda no mueve la pantalla.
const DETAIL_LINE_HEIGHT = 16;
// Tope de escalado de la etiqueta: el contenedor tiene minWidth 170 entre dos
// flechas de 44px, y a 2x el texto ya no cabe en una pantalla de movil.
const LABEL_MAX_FONT_SCALE = 1.3;

export const MonthYearPicker = ({ year, month, onChange, maxMonthsAhead = 0, current = getCurrentYearMonth(), detail, onDetailPress }: MonthYearPickerProps) => {
  const theme = useTheme();
  // La etiqueta va en posicion absoluta, asi que el contenedor necesita una
  // altura explicita; si fuera fija (20) se quedaria corta con texto grande.
  const { fontScale } = useWindowDimensions();
  const labelHeight = Math.ceil((LABEL_LINE_HEIGHT + (detail ? DETAIL_LINE_HEIGHT : 0)) * Math.min(fontScale, LABEL_MAX_FONT_SCALE));

  // El mes puede cambiar por las flechas o pulsando una barra del grafico (Resumen),
  // asi que la direccion se deduce comparando con el ultimo valor visto, no con un
  // simple flag de "se pulso prev/next".
  // Se guarda en estado (no en una ref, que no se puede leer al pintar): al cambiar el mes se compara con el anterior en
  // el propio render y la direccion se queda hasta el siguiente cambio.
  const [seen, setSeen] = useState<YearMonth>({ year, month });
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  if (seen.year !== year || seen.month !== month) {
    setDirection(compareYearMonth({ year, month }, seen) < 0 ? 'backward' : 'forward');
    setSeen({ year, month });
  }

  const goTo = (deltaMonths: number) => {
    const target = addMonths({ year, month }, deltaMonths);
    onChange(target.year, target.month);
  };

  const next = addMonths({ year, month }, 1);
  const disableNext = compareYearMonth(next, addMonths(current, maxMonthsAhead)) > 0;

  const label = (
    <>
      <ThemedText type="smallBold" maxFontSizeMultiplier={LABEL_MAX_FONT_SCALE} style={styles.label}>
        {formatMonthYearLabel(year, month)}
      </ThemedText>
      {detail && (
        <View style={styles.detail}>
          <ThemedText type="caption" themeColor="textSecondary" maxFontSizeMultiplier={LABEL_MAX_FONT_SCALE} style={styles.detailText}>
            {detail}
          </ThemedText>
          {onDetailPress && <Feather name="edit-2" size={10} color={theme.textSecondary} />}
        </View>
      )}
    </>
  );

  const arrowStyle = [styles.arrow, { backgroundColor: theme.backgroundElement, borderColor: theme.border }];

  return (
    <View style={styles.container}>
      <IconButton
        icon="chevron-left"
        label="Mes anterior"
        testID="month-picker-prev"
        onPress={() => goTo(-1)}
        style={arrowStyle}
      />
      <View testID="month-year-label-wrap" style={[styles.labelWrap, { height: labelHeight }]}>
        <Animated.View
          key={`${year}-${month}`}
          testID="month-year-label"
          entering={(direction === 'forward' ? FadeInRight : FadeInLeft).duration(LABEL_DURATION).easing(EASE_OUT)}
          exiting={(direction === 'forward' ? FadeOutLeft : FadeOutRight).duration(LABEL_DURATION).easing(EASE_OUT)}
          style={styles.labelAnimated}>
          {onDetailPress ? (
            <AnimatedPressable
              testID="month-picker-detail"
              accessibilityRole="button"
              accessibilityLabel={`${formatMonthYearLabel(year, month)}, ${detail}. Cambiar el día en que empieza`}
              onPress={onDetailPress}
              style={styles.detailTouch}>
              {label}
            </AnimatedPressable>
          ) : (
            label
          )}
        </Animated.View>
      </View>
      <IconButton
        icon="chevron-right"
        label="Mes siguiente"
        testID="month-picker-next"
        disabled={disableNext}
        onPress={() => goTo(1)}
        style={arrowStyle}
      />
    </View>
  );
};
