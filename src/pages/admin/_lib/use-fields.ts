import { useState } from "react";

// Small controlled-form helper so admin forms stay short.
export function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const set = (key: keyof T) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const reset = () => setValues(initial);
  return { values, set, reset };
}
