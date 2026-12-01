/** The address of a workspace: lowercase letters, digits and single dashes, 3 to 40 characters, matching the database rule. */
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

/** "Northwind Product!" becomes "northwind-product". Accents fold to letters, anything else becomes one dash. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** Null when the slug is fine, otherwise a sentence that says what to change. */
export function slugProblem(slug: string): string | null {
  if (slug.length < 3) return "Use at least 3 characters";
  if (slug.length > 40) return "Use 40 characters or fewer";
  if (!SLUG_PATTERN.test(slug)) return "Use lowercase letters, digits and single dashes, and start and end with a letter or digit";
  if (slug.includes("--")) return "Use single dashes only";
  return null;
}

/** A project code from its name: the first letters of the first word, three of them, padded from the next word if the first is short. */
export function suggestCode(name: string): string {
  const words = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toUpperCase().match(/[A-Z]+/g) ?? [];
  let code = "";
  for (const word of words) {
    code += word.slice(0, code ? 3 - code.length : 3);
    if (code.length >= 3) break;
  }
  return code.length >= 2 ? code.slice(0, 5) : "";
}

export const CODE_PATTERN = /^[A-Z]{2,5}$/;
