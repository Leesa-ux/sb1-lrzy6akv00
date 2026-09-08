export type IdentityField = "first_name" | "last_name" | "email" | "phone" | "postal_code" | "city";

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

export function validateApplicationIdentity(values: Partial<Record<IdentityField, unknown>>) {
  const errors: Partial<Record<IdentityField, string>> = {};
  if (!text(values.first_name)) errors.first_name = "Prénom requis";
  if (!text(values.last_name)) errors.last_name = "Nom requis";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(values.email))) errors.email = "Email valide requis";
  const phone = text(values.phone).replace(/[\s().-]/g, "");
  if (!/^(?:\+|00)?\d{8,15}$/.test(phone)) errors.phone = "Téléphone valide requis";
  if (!/^\d{4}$/.test(text(values.postal_code))) errors.postal_code = "Code postal belge à 4 chiffres";
  // The local postcode map is a suggestion list, not an exhaustive address registry.
  if (!text(values.city)) errors.city = "Commune requise";
  return errors;
}

export function validatePortfolio(files: readonly { size: number; type: string }[], required = true) {
  if ((required && files.length < 1) || files.length > 3) return "Téléchargez 1 à 3 photos de portfolio.";
  if (files.some(file => file.size <= 0 || file.size > 5 * 1024 * 1024)) return "Chaque photo doit contenir entre 1 octet et 5 Mo.";
  if (files.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) return "Photos JPG, PNG ou WebP uniquement.";
  return undefined;
}

export function isPortfolioUrlValid(value: string) {
  if (!value.trim()) return true;
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
}

export function suggestedCity(current: string, previousSuggestion: string, nextSuggestion: string) {
  return !current.trim() || current === previousSuggestion ? nextSuggestion : current;
}
