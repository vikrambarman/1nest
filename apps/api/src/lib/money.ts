export function toPaise(amount: number): number {
  return Math.round(Number(amount) * 100);
}

export function paiseToDecimalString(paise: number): string {
  return (Math.round(paise) / 100).toFixed(2);
}