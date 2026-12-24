export function formatFt(ft, unitSystem, dec = 1) {
  if (unitSystem === 'si') {
    return `${(ft * 0.3048).toFixed(dec)} m`;
  }
  return `${ft.toFixed(dec)} ft`;
}

export function formatIn(inches, unitSystem) {
  if (unitSystem === 'si') {
    return `${(inches * 25.4).toFixed(0)} mm`;
  }
  return `${inches.toFixed(0)} in`;
}
