export const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
export const quantile = (values: number[], q: number) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] === undefined
    ? sorted[base]
    : sorted[base] + rest * (sorted[base + 1] - sorted[base]);
};
export const iqr = (values: number[]) => quantile(values, 0.75) - quantile(values, 0.25);
export const mad = (values: number[]) => {
  const center = median(values);
  return median(values.map((value) => Math.abs(value - center)));
};
export const coefficientOfVariation = (values: number[]) => {
  const center = median(values);
  if (!values.length || center === 0) return 0;
  const deviations = values.map((value) => Math.abs(value - center));
  return mad(deviations) / Math.abs(center);
};
export const outlierIndexes = (values: number[]) => {
  const center = median(values);
  const spread = mad(values);
  if (spread === 0) return new Set<number>();
  return new Set(
    values
      .map((value, index) => (Math.abs(value - center) > 3 * spread ? index : -1))
      .filter((index) => index >= 0),
  );
};
