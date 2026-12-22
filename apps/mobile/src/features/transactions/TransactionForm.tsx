import { yupResolver } from '@hookform/resolvers/yup';
import { Feather } from '@expo/vector-icons';
import { type ReactNode, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmountKeypad } from '@/components/AmountKeypad';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { CalendarGrid } from '@/components/CalendarGrid';
import { FieldError } from '@/components/FieldError';
import { Input } from '@/components/Input';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useCategories } from '@/features/categories/useCategories';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKey, type YearMonth } from '@/utils/date';
import { formatDate } from '@/utils/format';
import { BudgetLinkPicker } from './BudgetLinkPicker';
import { addTransactionSchema, type AddTransactionFormValues } from './transactions.schema';
import { pressAmountKey, shortlistCategories } from './transactions.utils';
import { AMOUNT_CHAR_WIDTH, styles } from './TransactionForm.styles';

type TransactionKind = 'EXPENSE' | 'INCOME' | 'REFUND';

const KIND_OPTIONS: SegmentOption<TransactionKind>[] = [
  { label: 'Gasto', value: 'EXPENSE', testID: 'transaction-type-EXPENSE' },
  { label: 'Ingreso', value: 'INCOME', testID: 'transaction-type-INCOME' },
  { label: 'Reembolso', value: 'REFUND', testID: 'transaction-type-REFUND' },
];

const KIND_NAMES: Record<TransactionKind, string> = { EXPENSE: 'gasto', INCOME: 'ingreso', REFUND: 'reembolso' };

// Categorias a la vista antes de "Mas": las que caben en dos filas de un movil.
const SHORTLIST_SIZE = 4;

const NO_RECENTS: string[] = [];

interface TransactionFormProps {
  defaultValues?: AddTransactionFormValues;
  // Sin el, "Guardar gasto", "Guardar ingreso"...
  submitLabel?: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: AddTransactionFormValues) => void;
  // Movimiento que se esta editando: su propia linea del presupuesto sigue disponible para elegirla.
  ownTransactionId?: string;
  // Nombre ("Luz · Hogar") de la linea a la que ya esta enlazado el movimiento que se edita.
  linkedBudgetLabel?: string;
  // Linea que nacio con el movimiento que se edita: lo sigue aunque cambie de mes, asi que no se desenlaza sola.
  ownBudgetLineId?: string;
  // Categorias usadas hace poco, de mas a menos reciente: salen las primeras.
  recentCategoryIds?: string[];
  // Guardar lo escrito como favorito (al crear). `isSaved` dice si ya lo es.
  favorite?: {
    isSaved: (values: Partial<AddTransactionFormValues>) => boolean;
    onSave: (values: AddTransactionFormValues) => void;
  };
  // Lo que va encima del formulario (la fila de favoritos).
  header?: ReactNode;
}

export const TransactionForm = ({
  defaultValues,
  submitLabel,
  isSubmitting,
  submitError,
  onSubmit,
  ownTransactionId,
  linkedBudgetLabel,
  ownBudgetLineId,
  recentCategoryIds = NO_RECENTS,
  favorite,
  header,
}: TransactionFormProps) => {
  const theme = useTheme();
  const legible = useLegibleColor();
  const [showAllCategories, setShowAllCategories] = useState(false);
  // El teclado propio deja su sitio al del sistema (descripcion), al calendario y a la lista del presupuesto.
  const [showKeypad, setShowKeypad] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [viewedMonth, setViewedMonth] = useState<YearMonth>(() => {
    const initial = defaultValues?.occurredAt ?? new Date();
    return { year: initial.getFullYear(), month: initial.getMonth() + 1 };
  });
  const [amountText, setAmountText] = useState(
    defaultValues?.amount != null ? String(defaultValues.amount).replace('.', ',') : '',
  );

  const { data: categories } = useCategories();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
  } = useForm<AddTransactionFormValues>({
    resolver: yupResolver(addTransactionSchema),
    defaultValues: defaultValues ?? {
      type: 'EXPENSE',
      categoryId: '',
      amount: undefined,
      description: '',
      occurredAt: new Date(),
      budgetEntryId: null,
      budgetGroupId: null,
    },
  });

  const type = useWatch({ control, name: 'type' });
  const refund = Boolean(useWatch({ control, name: 'refund' }));
  // Gasto, ingreso o reembolso (un gasto de importe negativo: lo que te devuelven por un gasto).
  const kind: TransactionKind = type === 'INCOME' ? 'INCOME' : refund ? 'REFUND' : 'EXPENSE';
  const categoryId = useWatch({ control, name: 'categoryId' });
  const occurredAt = useWatch({ control, name: 'occurredAt' });
  const budgetEntryId = useWatch({ control, name: 'budgetEntryId' });
  const budgetGroupId = useWatch({ control, name: 'budgetGroupId' });

  const description = useWatch({ control, name: 'description' });
  const amount = useWatch({ control, name: 'amount' });

  const typeCategories = useMemo(() => categories?.filter((c) => c.type === type) ?? [], [categories, type]);
  const visibleCategories = showAllCategories
    ? typeCategories
    : shortlistCategories(typeCategories, recentCategoryIds, categoryId, SHORTLIST_SIZE);

  const changeAmount = (text: string) => {
    setAmountText(text);
    const normalized = text.replace(',', '.');
    // El tipo del schema exige un number (required), pero mientras el usuario
    // escribe el campo puede estar legitimamente vacio a nivel de runtime.
    setValue('amount', (normalized === '' ? undefined : Number(normalized)) as number, { shouldValidate: false });
    clearErrors('amount');
  };

  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12);
  const dateKey = formatDateKey(occurredAt);
  const isToday = dateKey === formatDateKey(today);
  const isYesterday = dateKey === formatDateKey(yesterday);
  const isOtherDate = !isToday && !isYesterday;
  const dateChipStyle = (selected: boolean) => [
    styles.dateChip,
    selected
      ? { backgroundColor: theme.primary, borderColor: theme.primary }
      : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
  ];
  const chooseDate = (date: Date) => {
    setValue('occurredAt', date);
    setShowDatePicker(false);
    setShowKeypad(true);
  };

  const isFavorite = favorite?.isSaved({ categoryId, amount, description }) ?? false;

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {header}
          <SegmentedControl
            accessibilityLabel="Tipo de movimiento"
            options={KIND_OPTIONS}
            value={kind}
            onChange={(option) => {
              if (option === kind) return;
              const nextType = option === 'INCOME' ? 'INCOME' : 'EXPENSE';
              // Las categorias de gasto sirven para un gasto y un reembolso; un ingreso tiene las suyas.
              if (nextType !== type) setValue('categoryId', '');
              setValue('type', nextType);
              setValue('refund', option === 'REFUND');
              // La linea elegida ya no encaja (un gasto con las de gasto, un reembolso con las de reembolso) y un
              // ingreso no cubre ninguna ni sale de un grupo. Un grupo vale para un gasto y para un reembolso.
              setValue('budgetEntryId', null);
              if (nextType === 'INCOME') setValue('budgetGroupId', null);
            }}
          />
          {kind === 'REFUND' && (
            <ThemedText type="small" themeColor="textSecondary">
              Lo que te devuelven por un gasto (la mitad de una cena): resta de su categoría en los resúmenes y no
              cuenta como ingreso. Elige la categoría del gasto.
            </ThemedText>
          )}

          <View style={styles.amountRow}>
            <Input
              testID="transaction-amount-input"
              accessibilityLabel="Importe en euros"
              placeholder="0,00"
              // Sin teclado del sistema: el importe se pulsa en el de abajo. Con un teclado fisico se escribe igual.
              inputMode="none"
              autoFocus={defaultValues?.amount == null}
              maxFontSizeMultiplier={1}
              value={amountText}
              onChangeText={changeAmount}
              onFocus={() => setShowKeypad(true)}
              onPressIn={() => setShowKeypad(true)}
              style={[styles.amountInput, { width: (amountText || '0,00').length * AMOUNT_CHAR_WIDTH }]}
            />
            <ThemedText
              maxFontSizeMultiplier={1}
              themeColor={amountText ? 'text' : 'textSecondary'}
              style={styles.currency}>
              €
            </ThemedText>
          </View>

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <Input
                placeholder="Descripción (opcional)"
                returnKeyType="done"
                style={styles.descriptionInput}
                value={field.value}
                onChangeText={field.onChange}
                onFocus={() => setShowKeypad(false)}
                onBlur={() => {
                  field.onBlur();
                  setShowKeypad(true);
                }}
              />
            )}
          />

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              Categoría
            </ThemedText>
            <View accessibilityRole="radiogroup" accessibilityLabel="Categoría" style={styles.chipWrap}>
              {visibleCategories.map((category) => {
                const selected = categoryId === category.id;
                return (
                  <AnimatedPressable
                    key={category.id}
                    accessibilityRole="radio"
                    accessibilityLabel={category.name}
                    accessibilityState={{ selected }}
                    testID={`category-chip-${category.id}`}
                    hitSlop={0}
                    onPress={() => {
                      setValue('categoryId', category.id);
                      clearErrors('categoryId');
                      setShowAllCategories(false);
                    }}
                    style={[
                      styles.chip,
                      selected
                        ? { backgroundColor: theme.primary, borderColor: theme.primary }
                        : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                    ]}>
                    <View
                      style={[styles.dot, { backgroundColor: selected ? theme.primaryText : legible(category.color) }]}
                    />
                    <ThemedText type="small" themeColor={selected ? 'primaryText' : 'text'}>
                      {category.name}
                    </ThemedText>
                  </AnimatedPressable>
                );
              })}
              {visibleCategories.length < typeCategories.length && (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel="Ver todas las categorías"
                  testID="category-more"
                  hitSlop={0}
                  onPress={() => setShowAllCategories(true)}
                  style={[styles.chip, { borderColor: 'transparent' }]}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Más…
                  </ThemedText>
                </AnimatedPressable>
              )}
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.dateRow}>
              {[
                { label: 'Hoy', date: today, selected: isToday },
                { label: 'Ayer', date: yesterday, selected: isYesterday },
              ].map((option) => (
                <AnimatedPressable
                  key={option.label}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected: option.selected }}
                  hitSlop={0}
                  onPress={() => chooseDate(option.date)}
                  style={dateChipStyle(option.selected)}>
                  <ThemedText type="small" themeColor={option.selected ? 'primaryText' : 'text'}>
                    {option.label}
                  </ThemedText>
                </AnimatedPressable>
              ))}
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={`Fecha: ${formatDate(occurredAt.toISOString())}. Elegir otra`}
                accessibilityState={{ expanded: showDatePicker, selected: isOtherDate }}
                testID="transaction-date-toggle"
                hitSlop={0}
                onPress={() => {
                  setViewedMonth({ year: occurredAt.getFullYear(), month: occurredAt.getMonth() + 1 });
                  setShowDatePicker(!showDatePicker);
                  setShowKeypad(showDatePicker);
                }}
                style={dateChipStyle(isOtherDate)}>
                <ThemedText type="small" themeColor={isOtherDate ? 'primaryText' : 'text'}>
                  {isOtherDate ? formatDate(occurredAt.toISOString()) : 'Otra fecha'}
                </ThemedText>
              </AnimatedPressable>
              {/* Un favorito es un gasto o un ingreso: un reembolso no se repite igual. */}
              {favorite && kind !== 'REFUND' && (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={isFavorite ? 'Ya está en favoritos' : 'Guardar como favorito'}
                  accessibilityState={{ selected: isFavorite, disabled: isFavorite }}
                  testID="transaction-favorite"
                  hitSlop={0}
                  disabled={isFavorite}
                  onPress={handleSubmit(favorite.onSave)}
                  style={[dateChipStyle(isFavorite), styles.favoriteButton]}>
                  <Feather name="star" size={18} color={isFavorite ? theme.primaryText : theme.text} />
                </AnimatedPressable>
              )}
            </View>
            {showDatePicker && (
              <View style={styles.datePickerPanel}>
                <MonthYearPicker
                  year={viewedMonth.year}
                  month={viewedMonth.month}
                  onChange={(year, month) => setViewedMonth({ year, month })}
                />
                <CalendarGrid
                  year={viewedMonth.year}
                  month={viewedMonth.month}
                  selectedDate={formatDateKey(occurredAt)}
                  maxDate={new Date()}
                  onSelectDate={(key) => {
                    const [year, month, day] = key.split('-').map(Number);
                    chooseDate(new Date(year, month - 1, day, 12, 0, 0));
                  }}
                />
              </View>
            )}
          </View>

          {type === 'EXPENSE' && (
            <View style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                Presupuesto
              </ThemedText>
              <BudgetLinkPicker
                refund={refund}
                month={{ year: occurredAt.getFullYear(), month: occurredAt.getMonth() + 1 }}
                value={budgetEntryId ?? null}
                groupValue={budgetGroupId ?? null}
                onGroupChange={(groupId) => {
                  // Un grupo crea una linea nueva: sustituye a enlazar una que ya existe.
                  setValue('budgetEntryId', null, { shouldDirty: true });
                  setValue('budgetGroupId', groupId, { shouldDirty: true });
                }}
                ownLineId={ownBudgetLineId}
                onChange={(id, line) => {
                  setValue('budgetEntryId', id, { shouldDirty: true });
                  setValue('budgetGroupId', null, { shouldDirty: true });
                  // Un sobre recibe muchos gastos: su importe es el de todos juntos y su nombre no describe esta compra.
                  if (!id || !line || line.envelope) return;
                  // Enlazar rellena lo que este vacio con lo de la linea del presupuesto (importe previsto y nombre
                  // como descripcion); lo que ya este escrito no se toca.
                  const planned = Number(line.plannedAmount);
                  if (amountText.trim() === '' && planned > 0) {
                    changeAmount(String(planned).replace('.', ','));
                  }
                  if ((getValues('description') ?? '').trim() === '') {
                    setValue('description', line.name, { shouldDirty: true });
                  }
                }}
                ownTransactionId={ownTransactionId}
                currentLabel={linkedBudgetLabel}
                onExpandedChange={(expanded) => setShowKeypad(!expanded)}
              />
            </View>
          )}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {/* Junto al boton y no en cada campo: en un movil pequeno los campos quedan fuera de la vista. */}
          <FieldError message={errors.amount?.message} />
          <FieldError message={errors.categoryId?.message} />
          <FieldError message={submitError} />
          {showKeypad && <AmountKeypad onKey={(key) => changeAmount(pressAmountKey(amountText, key))} />}
          <Button
            testID="transaction-submit"
            label={submitLabel ?? `Guardar ${KIND_NAMES[kind]}`}
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
};
