/** "December 27, 2026". Accepts the ISO string a date becomes in MDX frontmatter. */
export function formatDate(date: Date | string): string {
  // Frontmatter dates are midnight UTC; format in UTC so they don't slip a day.
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** "December 2026" */
export function formatMonth(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' });
}
