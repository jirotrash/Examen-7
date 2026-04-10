import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Dimensions } from 'react-native';
import colors from '../theme/colors';

type ChartProps = {
  type?: 'line' | 'bar';
  data: any;
  height?: number;
  chartConfig?: any;
  style?: any;
  smooth?: boolean;
  maxPoints?: number;
};

export default function Chart({ type = 'line', data, height = 220, chartConfig, style, smooth = false, maxPoints = 120 }: ChartProps) {
  const [ChartKit, setChartKit] = useState<any | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const mod = await import('react-native-chart-kit');
        if (mounted) setChartKit(mod);
      } catch (err) {
        if (mounted) setChartKit(null);
      } finally {
        if (mounted) setLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const screenWidth = Dimensions.get('window').width - 48; // account for paddings

  const defaultConfig = {
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    color: (opacity = 1) => colors.primary,
    labelColor: (opacity = 1) => colors.textSecondary,
    strokeWidth: 2,
    decimalPlaces: 2,
    propsForDots: { r: '3' },
  };

  if (!loaded) return <ActivityIndicator />;

  // If chart-kit is available, render requested chart (with adaptive options)
  if (ChartKit) {
    const ChartComp = type === 'line' ? ChartKit.LineChart : ChartKit.BarChart;
    if (ChartComp) {
      // original point count (assume datasets aligned)
      const originalPoints = Array.isArray(data?.datasets?.[0]?.data) ? data.datasets[0].data.length : 0;

      // Determine sample indices to reduce points to <= maxPoints while preserving first/last
      const getSampleIndices = (n: number, max: number) => {
        if (n <= max) return Array.from({ length: n }, (_, i) => i);
        const step = Math.ceil(n / max);
        const idxs: number[] = [];
        for (let i = 0; i < n; i += step) idxs.push(i);
        if (idxs[idxs.length - 1] !== n - 1) idxs.push(n - 1);
        return idxs;
      };

      const sampleIdx = getSampleIndices(originalPoints, Math.max(1, Math.floor(maxPoints)));

      // Build sampled labels and datasets
      const originalLabels: any[] = Array.isArray(data?.labels) ? data.labels : [];
      const sampledLabels = sampleIdx.map((i) => (originalLabels.length === originalPoints ? originalLabels[i] : String(i + 1)));
      const sampledDatasets = (data?.datasets || []).map((ds: any) => ({ ...ds, data: sampleIdx.map((i) => ds.data[i]) }));

      const points = sampledDatasets[0]?.data.length ?? 0;
      const showDots = points <= 40;
      const strokeWidthAdaptive = points > 120 ? 1 : points > 60 ? 1.2 : 2;
      const labelInterval = Math.max(1, Math.ceil(points / 6));

      // merge caller config with defaults without mutating the input
      const mergedChartConfig = { ...defaultConfig, ...(chartConfig || {}) } as any;
      if (!mergedChartConfig.color) mergedChartConfig.color = (opacity = 1) => colors.primary;
      mergedChartConfig.propsForDots = {
        ...(mergedChartConfig.propsForDots || {}),
        r: showDots ? (mergedChartConfig.propsForDots?.r ?? '3') : '0',
      };
      // prefer explicit strokeWidth if provided by caller
      mergedChartConfig.strokeWidth = mergedChartConfig.strokeWidth ?? strokeWidthAdaptive;

      const formatXLabel = (label: any, index: number) => {
        if (typeof label === 'undefined' || label === null) return '';
        return index % labelInterval === 0 ? String(label) : '';
      };

      const renderData = { labels: sampledLabels, datasets: sampledDatasets } as any;

      return (
        <ChartComp
          data={renderData}
          width={screenWidth}
          height={height}
          chartConfig={mergedChartConfig}
          style={[styles.chart, style]}
          bezier={!!smooth}
          fromZero
          withDots={showDots}
          withInnerLines={points <= 100}
          withOuterLines={true}
          segments={5}
          formatXLabel={formatXLabel}
        />
      );
    }
  }

  // Fallback: render a compact horizontal sparkline made of thin vertical bars
  const values: number[] = data?.datasets?.[0]?.data ?? [];
  if (!Array.isArray(values) || values.length === 0) {
    return (
      <View style={[styles.emptyFallback, style, { height: height }]}>
        <Text style={styles.emptyText}>Sin datos</Text>
      </View>
    );
  }

  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(1, max - min);
  const pointCount = values.length;
  const maxBars = Math.min(pointCount, 800);
  const effectiveCount = Math.max(1, Math.floor(pointCount / Math.ceil(pointCount / maxBars)));
  const w = Math.max(1, Math.floor(screenWidth / effectiveCount));
  const gap = Math.max(0, Math.floor(w * 0.12));
  const barW = Math.max(1, w - gap);

  // If too many bars, sample values to avoid rendering thousands of views
  const sampleStep = Math.max(1, Math.floor(pointCount / Math.min(pointCount, maxBars)));
  const sampled: number[] = [];
  for (let i = 0; i < pointCount; i += sampleStep) sampled.push(values[i]);

  return (
    <View style={[styles.sparkContainer, style, { height }]}> 
      <View style={styles.sparkInner}>
        {sampled.map((v: number, i: number) => {
          const h = Math.max(1, Math.round(((v - min) / range) * (height - 12)));
          return (
            <View
              key={i}
              style={{
                width: barW,
                height: h,
                marginRight: gap,
                backgroundColor: colors.primary,
                alignSelf: 'flex-end',
                borderRadius: 2,
                opacity: 0.95,
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { borderRadius: 8 },
  sparkContainer: { overflow: 'hidden', paddingHorizontal: 8 },
  sparkInner: { flexDirection: 'row', alignItems: 'flex-end' },
  emptyFallback: { justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: colors.textSecondary },
});
