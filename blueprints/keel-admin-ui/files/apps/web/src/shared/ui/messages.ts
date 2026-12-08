/** Interface copy of the shared components, in the languages offered by the bootstrap (design.locale). */
const IT = {
  close: "Chiudi",
  cancel: "Annulla",
  clearSelection: "Deseleziona",
  selected: (count: number, noun: string) => `${noun} selezionat${count === 1 ? "o" : "i"}`,
  deleteAction: "Elimina",
  deleteQuestion: (subject: string) => `Eliminare ${subject}?`,
  deleteConfirm: (subject: string) => `Elimina ${subject}`,
  irreversible: "L'operazione non si può annullare.",
  selectAll: "Seleziona tutti",
  selectRow: (label: string) => `Seleziona ${label}`,
  moreActions: (label: string) => `Altre azioni per ${label}`,
  sortBy: (label: string) => `Ordina per ${label}`,
  ascending: "Crescente",
  descending: "Decrescente",
  clearSort: "Cancella ordinamento",
  sortHints: {
    text: ["Dalla A alla Z", "Dalla Z alla A"],
    number: ["Dal più basso al più alto", "Dal più alto al più basso"],
    date: ["Dal più vecchio al più recente", "Dal più recente al più vecchio"],
  },
  rangeOf: (shown: number, total: number, noun: string) => `${shown} di ${total} ${noun}`,
  rowsPerPage: "Righe per pagina",
  previousPage: "Pagina precedente",
  nextPage: "Pagina successiva",
  optional: "(facoltativo)",
  search: "Cerca",
  toggleSidebar: "Mostra o nascondi la navigazione",
  notifications: "Notifiche",
  account: "Account",
  theme: { light: "Chiaro", dark: "Scuro", system: "Sistema" },
  themeLabel: "Tema",
  signOut: "Esci",
  assistant: "Assistente",
  dismiss: "Ignora",
  previous: "Precedente",
  next: "Successivo",
  allOf: (kind: string) => `Tutti: ${kind}`,
  recent: "Recenti",
  breadcrumb: "Percorso",
  loading: "Caricamento",
};

export type UiMessages = typeof IT;

const EN: UiMessages = {
  close: "Close",
  cancel: "Cancel",
  clearSelection: "Clear selection",
  selected: (_count, noun) => `${noun} selected`,
  deleteAction: "Delete",
  deleteQuestion: (subject) => `Delete ${subject}?`,
  deleteConfirm: (subject) => `Delete ${subject}`,
  irreversible: "This can't be undone.",
  selectAll: "Select all",
  selectRow: (label) => `Select ${label}`,
  moreActions: (label) => `More actions for ${label}`,
  sortBy: (label) => `Sort by ${label}`,
  ascending: "Ascending",
  descending: "Descending",
  clearSort: "Clear sorting",
  sortHints: {
    text: ["A to Z", "Z to A"],
    number: ["Lowest to highest", "Highest to lowest"],
    date: ["Oldest to newest", "Newest to oldest"],
  },
  rangeOf: (shown, total, noun) => `${shown} of ${total} ${noun}`,
  rowsPerPage: "Rows per page",
  previousPage: "Previous page",
  nextPage: "Next page",
  optional: "(optional)",
  search: "Search",
  toggleSidebar: "Show or hide navigation",
  notifications: "Notifications",
  account: "Account",
  theme: { light: "Light", dark: "Dark", system: "System" },
  themeLabel: "Theme",
  signOut: "Sign out",
  assistant: "Assistant",
  dismiss: "Dismiss",
  previous: "Previous",
  next: "Next",
  allOf: (kind) => `All ${kind}`,
  recent: "Recent",
  breadcrumb: "Breadcrumb",
  loading: "Loading",
};

/**
 * Returns the component copy for the document language (`<html lang>`, set by the bootstrap).
 * @returns {UiMessages} copy for Italian or English
 */
export function getMessages(): UiMessages {
  const language = typeof document === "undefined" ? "it" : document.documentElement.lang;
  return language.startsWith("en") ? EN : IT;
}
