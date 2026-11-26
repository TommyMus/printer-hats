/** A time as an ISO string, from milliseconds since 1970. For tests. */
export const isoAt = (ms: number): string => new Date(ms).toISOString();
