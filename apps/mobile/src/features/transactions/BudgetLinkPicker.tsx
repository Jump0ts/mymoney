import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { useBudgetMonth } from '@/features/budgets/useBudgets';
import { getEntryActual } from '@/features/budgets/budgets.utils';
import { useTheme } from '@/hooks/use-theme';
import type { YearMonth } from '@/utils/date';
import { formatMoney } from '@/utils/format';
import { styles } from './BudgetLinkPicker.styles';

interface LinkedLine {
  name: string;
  plannedAmount: string;
  // Sobre: lo previsto es para todos sus gastos, no para este.
  envelope: boolean;
}

interface BudgetLinkPickerProps {
  // Un gasto se enlaza con las lineas de gasto y un reembolso (lo que te devuelven por algo que pagas a medias), con
  // las de reembolso. Por defecto, un gasto.
  refund?: boolean;
  // Mes del gasto: solo se ofrecen las lineas de su presupuesto.
  month: YearMonth;
  value: string | null;
  // Segundo argumento: nombre e importe previsto de la linea elegida (para rellenar importe y descripcion vacios);
  // nada si se quita el enlace.
  onChange: (budgetEntryId: string | null, line?: LinkedLine) => void;
  // Gasto que se esta editando: su propia linea sigue disponible aunque ya este enlazada a el.
  ownTransactionId?: string;
  // Nombre de la linea ya enlazada ("Luz · Hogar"): se ve aunque el presupuesto aun no haya cargado.
  currentLabel?: string;
  // Grupo elegido para que el gasto cree su propia linea puntual (alternativa a enlazar una linea que ya existe).
  groupValue?: string | null;
  onGroupChange?: (groupId: string) => void;
  // Linea que nacio con este gasto y lo sigue (si cambia de mes se rehace en el nuevo): nunca se quita sola.
  ownLineId?: string;
  // La lista se abre o se cierra (el formulario esconde su teclado para dejarle sitio).
  onExpandedChange?: (expanded: boolean) => void;
}

interface LinkOptionProps {
  testID: string;
  name: string;
  // Lo que lee el lector de pantalla.
  label: string;
  amount?: string;
  selected: boolean;
  onPress: () => void;
}

export const LinkOption = ({ testID, name, label, amount, selected, onPress }: LinkOptionProps) => {
  const theme = useTheme();
  return (
    <AnimatedPressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      testID={testID}
      // Opciones apiladas de 44 pt: el hitSlop de 8 por defecto haria que se solaparan con las vecinas.
      hitSlop={0}
      onPress={onPress}
      style={[styles.option, selected && { backgroundColor: theme.backgroundSelected }]}>
      <ThemedText style={styles.optionName}>{name}</ThemedText>
      {amount && (
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.optionAmount}>
          {amount}
        </ThemedText>
      )}
      {selected && <Feather name="check" size={18} color={theme.primary} />}
    </AnimatedPressable>
  );
};

interface LinkToggleProps {
  summary: string;
  linked: boolean;
  expanded: boolean;
  onPress: () => void;
}

// La linea elegida; al tocarla se abre o se cierra la lista.
export const LinkToggle = ({ summary, linked, expanded, onPress }: LinkToggleProps) => {
  const theme = useTheme();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`Línea del presupuesto: ${summary}`}
      accessibilityState={{ expanded }}
      testID="budget-link-toggle"
      onPress={onPress}
      style={styles.toggle}>
      <Feather name="link" size={18} color={linked ? theme.primary : theme.textSecondary} />
      <ThemedText numberOfLines={1} themeColor={linked ? 'text' : 'textSecondary'} style={styles.toggleText}>
        {summary}
      </ThemedText>
      <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSecondary} />
    </AnimatedPressable>
  );
};

// Elige de donde sale este gasto en el presupuesto del mes: una linea que ya existe (solo salen lineas de gasto, no
// reembolsos; una linea normal solo si no tiene ya otro gasto, un sobre siempre) o un grupo, para que el gasto cree su
// propia linea puntual. Con un reembolso salen solo las lineas de reembolso que aun no tienen el suyo, y el grupo
// crea una linea de reembolso nueva.
export const BudgetLinkPicker = ({
  refund = false,
  month,
  value,
  onChange,
  ownTransactionId,
  currentLabel,
  groupValue = null,
  onGroupChange,
  ownLineId,
  onExpandedChange,
}: BudgetLinkPickerProps) => {
  // Una linea de reembolso se guarda con importe negativo; al enlazar un reembolso se ofrece y se rellena lo que te
  // devuelven, sin signo.
  const plannedOf = (amount: string) => (refund ? amount.replace(/^-/, '') : amount);
  const [expanded, setExpandedState] = useState(false);
  const setExpanded = (next: boolean) => {
    setExpandedState(next);
    onExpandedChange?.(next);
  };
  const { data, isLoading, isError, isFetching } = useBudgetMonth(month);

  // Un mes futuro sin guardar aun no tiene lineas reales: no se puede enlazar a ellas.
  const isPreview = data?.preview === true;

  const groups = useMemo(
    () =>
      (isPreview ? [] : (data?.groups ?? []))
        .map((group) => ({
          ...group,
          entries: group.entries.filter(
            (entry) =>
              !entry.isTransfer &&
              (refund ? Number(entry.amount) < 0 : Number(entry.amount) > 0) &&
              (entry.envelope || entry.transactions.every((expense) => expense.id === ownTransactionId)),
          ),
        }))
        .filter((group) => group.entries.length > 0),
    [data, isPreview, ownTransactionId, refund],
  );

  const selected = useMemo(
    () =>
      groups.flatMap((group) => group.entries.map((entry) => ({ entry, group }))).find(({ entry }) => entry.id === value),
    [groups, value],
  );

  const selectedGroup = useMemo(
    () => (groupValue ? data?.groups.find((group) => group.id === groupValue) : undefined),
    [data, groupValue],
  );

  // Si el gasto cambia de mes, la linea elegida deja de ser de este presupuesto y se quita el enlace. Solo se
  // decide con datos ya actualizados: un dato antiguo en cache podria no incluir una linea recien creada.
  // La linea que nacio con el gasto no se quita: el servidor la rehace en el mes nuevo.
  useEffect(() => {
    if (value && value !== ownLineId && data && !isFetching && !selected) onChange(null);
  }, [value, ownLineId, data, isFetching, selected, onChange]);

  const choose = (budgetEntryId: string | null, line?: LinkedLine) => {
    onChange(budgetEntryId, line);
    setExpanded(false);
  };

  const newInGroup = refund ? 'Nuevo reembolso' : 'Nuevo gasto';
  // Con una linea elegida que aun no se ha podido resolver (cargando o sin conexion) no se dice "Sin enlazar":
  // el enlace sigue ahi y se conserva al guardar.
  const summary = groupValue
    ? `${newInGroup} en ${selectedGroup?.name ?? 'un grupo'}`
    : selected
      ? `${selected.entry.name} · ${selected.group.name}`
      : value
        ? (currentLabel ?? 'Línea del presupuesto')
        : 'Sin enlazar';
  const linked = Boolean(groupValue || selected);

  return (
    <View style={styles.container}>
      <LinkToggle summary={summary} linked={linked} expanded={expanded} onPress={() => setExpanded(!expanded)} />

      {expanded && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Línea del presupuesto" style={styles.panel}>
          {isLoading && (
            <ThemedText type="small" themeColor="textSecondary">
              Cargando el presupuesto…
            </ThemedText>
          )}
          {isError && (
            <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
              No se pudo cargar el presupuesto.
            </ThemedText>
          )}
          {!isLoading && !isError && groups.length === 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              {isPreview
                ? 'Este mes aún no está preparado en Presupuesto: edítalo allí para poder enlazar.'
                : refund
                  ? 'No hay reembolsos libres en el presupuesto de este mes.'
                  : 'No hay líneas de gasto libres en el presupuesto de este mes.'}
            </ThemedText>
          )}

          <LinkOption
            testID="budget-link-none"
            name="Sin enlazar"
            label="Sin enlazar"
            selected={value === null && !groupValue}
            onPress={() => choose(null)}
          />

          {onGroupChange && (data?.groups.length ?? 0) > 0 && (
            <View>
              <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header" style={styles.groupTitle}>
                {refund ? 'Reembolso nuevo en un grupo' : 'Gasto nuevo en un grupo'}
              </ThemedText>
              {data?.groups.map((group) => (
                <LinkOption
                  key={group.id}
                  testID={`budget-group-option-${group.id}`}
                  name={group.name}
                  label={`${newInGroup} en ${group.name}`}
                  selected={group.id === groupValue}
                  onPress={() => {
                    onGroupChange(group.id);
                    setExpanded(false);
                  }}
                />
              ))}
            </View>
          )}

          {onGroupChange && groups.length > 0 && (
            <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header" style={styles.groupTitle}>
              Enlazar con una línea
            </ThemedText>
          )}

          {groups.map((group) => (
            <View key={group.id}>
              <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header" style={styles.groupTitle}>
                {group.name}
              </ThemedText>
              {group.entries.map((entry) => {
                const planned = formatMoney(plannedOf(entry.amount));
                const spent = formatMoney(getEntryActual(entry));
                return (
                  <LinkOption
                    key={entry.id}
                    testID={`budget-link-option-${entry.id}`}
                    name={entry.name}
                    label={
                      entry.envelope
                        ? `${entry.name}, variable, gastado ${spent} de ${planned}`
                        : `${entry.name}, ${refund ? 'reembolso previsto' : 'previsto'} ${planned}`
                    }
                    amount={entry.envelope ? `${spent} de ${planned}` : planned}
                    selected={entry.id === value}
                    onPress={() =>
                      choose(entry.id, {
                        name: entry.name,
                        plannedAmount: plannedOf(entry.amount),
                        envelope: entry.envelope,
                      })
                    }
                  />
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
