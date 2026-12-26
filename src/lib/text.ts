export const limits = {
  garden: 80,
  keeper: 24,
  welcome: 300,
  message: 500,
  sender: 48,
} as const;
// PostgreSQL char_length counts Unicode code points, not UTF-16 units.
export const lengthOf = (text: string) => Array.from(text).length;
export function validText(value: string, limit: number) {
  return (
    !/[\uD800-\uDFFF]/u.test(value) &&
    !value.includes(String.fromCharCode(0)) &&
    lengthOf(value) <= limit
  );
}
