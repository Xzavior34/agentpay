/**
 * Decimal-string → integer base units, without floating point.
 *
 * `0.001 SOL` must become exactly `1000000` lamports. Using
 * `parseFloat(x) * 10 ** decimals` introduces rounding drift that can make a
 * payment silently short by one base unit, so all money maths goes through here.
 */
export function toBaseUnits(amount: string, decimals: number): bigint {
  const trimmed = String(amount).trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid amount "${amount}" — expected a non-negative decimal string.`);
  }
  const [whole, fraction = ''] = trimmed.split('.');
  if (fraction.length > decimals) {
    return BigInt(whole + fraction.slice(0, decimals));
  }
  return BigInt(whole + fraction.padEnd(decimals, '0'));
}

/** Integer base units → human-readable decimal string. */
export function fromBaseUnits(baseUnits: bigint, decimals: number): string {
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const s = abs.toString().padStart(decimals + 1, '0');
  const whole = s.slice(0, s.length - decimals);
  const fraction = decimals > 0 ? s.slice(s.length - decimals).replace(/0+$/, '') : '';
  return `${negative ? '-' : ''}${whole}${fraction ? '.' + fraction : ''}`;
}
