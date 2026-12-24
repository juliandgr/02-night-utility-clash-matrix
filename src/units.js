export const FT_TO_M = 0.3048;

export function formatLength(feet, unitSystem, decimals = 1) {
  if (unitSystem === 'si') {
    return `${(feet * FT_TO_M).toFixed(decimals)} m`;
  }
  return `${feet.toFixed(decimals)} ft`;
}

export function formatSignedLength(feet, unitSystem, decimals = 1) {
  const val = unitSystem === 'si' ? feet * FT_TO_M : feet;
  const suffix = unitSystem === 'si' ? 'm' : 'ft';
  const sign = val > 0.01 ? '+' : '';
  return `${sign}${val.toFixed(decimals)} ${suffix}`;
}
