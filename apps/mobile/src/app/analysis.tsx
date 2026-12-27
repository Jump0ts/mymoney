import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackTitle } from '@/components/BackTitle';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DESKTOP_COLUMNS, DESKTOP_CONTENT, DESKTOP_HEADER } from '@/constants/desktop';
import { baseLabel, parseMonthParam } from '@/features/analysis/analysis.utils';
import { RisingCategories } from '@/features/analysis/RisingCategories';
import { useAnalysis } from '@/features/analysis/useAnalysis';
import { WeekdayBars } from '@/features/analysis/WeekdayBars';
import { ExportCard } from '@/features/transactions/ExportCard';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { styles } from '@/screens/analysis.styles';

const AnalysisScreen = () => {
  const { month: monthParam } = useLocalSearchParams<{ month?: string }>();
  const [selected, setSelected] = useState(() => parseMonthParam(monthParam));
  const isDesktop = useIsDesktop();
  const { data: analysis, isLoading, isError, refetch } = useAnalysis(selected);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={[styles.content, isDesktop && DESKTOP_CONTENT]}>
          <View style={isDesktop ? DESKTOP_HEADER : styles.header}>
            <BackTitle title="Análisis" backLabel="Volver" fallback="/" />
            <MonthYearPicker
              year={selected.year}
              month={selected.month}
              onChange={(year, month) => setSelected({ year, month })}
            />
          </View>

          {isLoading && <Skeleton height={360} width="100%" />}

          {isError && (
            <>
              <ThemedText themeColor="danger" accessibilityRole="alert">
                No se pudo cargar el análisis.
              </ThemedText>
              <Button label="Reintentar" variant="secondary" onPress={() => void refetch()} />
            </>
          )}

          <View style={isDesktop ? DESKTOP_COLUMNS : styles.cards}>
            {analysis && (
              <>
                <Card style={styles.card}>
                  <View style={styles.heading}>
                    <ThemedText type="smallBold" accessibilityRole="header">
                      Lo que más sube
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {analysis.baseMonths === 0
                        ? 'Hace falta al menos un mes anterior con gastos para comparar.'
                        : analysis.rising.length === 0
                          ? `Ninguna categoría supera ${baseLabel(analysis.baseMonths)}.`
                          : `Frente a ${baseLabel(analysis.baseMonths)}.`}
                    </ThemedText>
                  </View>
                  {analysis.rising.length > 0 && <RisingCategories rising={analysis.rising} />}
                </Card>

                <Card style={styles.card}>
                  <View style={styles.heading}>
                    <ThemedText type="smallBold" accessibilityRole="header">
                      Gasto medio por día
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      En este mes y los dos anteriores.
                    </ThemedText>
                  </View>
                  <WeekdayBars weekdays={analysis.weekdays} />
                </Card>
              </>
            )}

            <ExportCard {...selected} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
};

export default AnalysisScreen;
