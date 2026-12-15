/** A project's name in its two forms. */
export interface ProjectName {
  /** Shown to people: page titles, the authenticator app, the sidebar. */
  display: string;
  /** Used by tools: package name, folder, database and container names. */
  slug: string;
}

/**
 * Derives both forms from what the user typed.
 *
 * @example toProjectName("Acme CRM") // { display: "Acme CRM", slug: "acme-crm" }
 * @example toProjectName("acme-crm") // { display: "Acme Crm", slug: "acme-crm" }
 */
export function toProjectName(input: string): ProjectName {
  const words = input
    .trim()
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  const slug = words.join("-").toLowerCase();
  // Typed with capitals or spaces: keep it as typed. A plain slug: title-case it.
  const typedAsName = /[A-Z\s]/.test(input.trim());
  const display = typedAsName
    ? input.trim()
    : words.map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
  return { display, slug };
}

/**
 * Checks a typed project name.
 *
 * @returns A message to show, or `undefined` when the name is usable.
 */
export function validateProjectName(input: string): string | undefined {
  const { slug } = toProjectName(input ?? "");
  if (!slug) return "Enter a name with at least one letter or number.";
  if (!/^[a-z]/.test(slug)) return "Start the name with a letter.";
  if (slug.length > 50) return "Use 50 characters or fewer.";
  return undefined;
}
