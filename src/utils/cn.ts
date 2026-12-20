/**
 * Menggabungkan class Tailwind CSS secara bersih tanpa nilai falsy.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
