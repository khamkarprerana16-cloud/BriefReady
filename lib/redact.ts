// Hides emails and phone numbers before text leaves the browser.
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email hidden]")
    .replace(/(?<![\w₹$])(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\w)/g, "[phone hidden]");
}
