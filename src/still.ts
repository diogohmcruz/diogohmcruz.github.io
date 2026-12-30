/** True when the visitor asks the system for less motion. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
