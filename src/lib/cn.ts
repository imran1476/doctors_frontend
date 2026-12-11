export type ClassValue = string | false | null | undefined;

/** Tiny className joiner (keeps the bundle free of extra dependencies). */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
