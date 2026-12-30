import { use } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { IconButton } from '@/components/IconButton';
import { SortableContext } from '@/components/sortable/sortable.context';
import { styles } from './BudgetMoveButtons.styles';

interface BudgetMoveButtonsProps {
  // Nombre de lo que se mueve (grupo o linea), para el lector de pantalla.
  label: string;
  testIDPrefix: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (delta: -1 | 1) => void;
  // Posicion actual (desde 0) y total: con ellos se anuncia la nueva posicion a los lectores de pantalla.
  position?: number;
  total?: number;
}

// Subir/bajar en la lista: la alternativa al arrastre (DragHandle) para teclado y lector de pantalla.
export const BudgetMoveButtons = ({
  label,
  testIDPrefix,
  canMoveUp,
  canMoveDown,
  onMove,
  position,
  total,
}: BudgetMoveButtonsProps) => {
  // La lista mas cercana: la de lineas en una fila, la de grupos en la cabecera de un grupo.
  const list = use(SortableContext);

  const move = (delta: -1 | 1) => {
    list?.slideNext();
    onMove(delta);
    // La fila cambia de sitio y el lector de pantalla no se entera: se anuncia donde ha quedado.
    if (position !== undefined && total !== undefined) {
      AccessibilityInfo.announceForAccessibility(`${label} movido a la posición ${position + delta + 1} de ${total}`);
    }
  };

  return (
    <View style={styles.container}>
      <IconButton
        icon="chevron-up"
        size={20}
        color="textSecondary"
        label={`Subir ${label}`}
        testID={`${testIDPrefix}-up`}
        disabled={!canMoveUp}
        style={!canMoveUp && styles.disabled}
        onPress={() => move(-1)}
      />
      <IconButton
        icon="chevron-down"
        size={20}
        color="textSecondary"
        label={`Bajar ${label}`}
        testID={`${testIDPrefix}-down`}
        disabled={!canMoveDown}
        style={!canMoveDown && styles.disabled}
        onPress={() => move(1)}
      />
    </View>
  );
};
