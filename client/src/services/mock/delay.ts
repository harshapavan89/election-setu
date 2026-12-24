/** A short, believable latency so loading states are visible in review. */
export const delay = <T>(value: T, ms = 220): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));
