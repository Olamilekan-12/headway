/** What a form action hands back to its form: problems next to fields, one overall error, a notice, and the values to keep in the boxes. */
export type FormState = {
  problems?: Record<string, string>;
  error?: string;
  notice?: string;
  values?: Record<string, string>;
} | null;

export const text = (data: FormData, key: string) => String(data.get(key) ?? "");
