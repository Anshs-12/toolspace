/**
 * pdf-lib's built-in fonts only know the Western European letters, and when a line
 * holds anything else it throws `WinAnsi cannot encode "机" (0x673a)`. That is true
 * but means nothing to a reader, so it is said in plain words here. Any other error
 * keeps its own message, and something that is not an Error gets the fallback.
 */
export function pdfErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const unencodable = /WinAnsi cannot encode "(.+?)"/.exec(error.message);
  if (unencodable) {
    return `The PDF font cannot write "${unencodable[1]}". Text added to a PDF here can use Western European letters, digits and common punctuation, but not emoji or scripts such as Chinese, Arabic or Cyrillic.`;
  }
  return error.message || fallback;
}
