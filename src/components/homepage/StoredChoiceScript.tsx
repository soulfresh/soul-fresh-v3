/**
 * Sets its parent's `attribute` to the value remembered under `storageKey`
 * in local storage, if it's one of `values`, as the browser reads it,
 * before anything after it is drawn, so the first paint shows the choice;
 * otherwise to `fallback`, if given, else leaves the attribute as
 * rendered. With a fallback, the attribute as rendered is only ever seen
 * without JavaScript, so it can mark that. As `RandomChoiceScript`, so
 * give the parent `suppressHydrationWarning`, and in development it does
 * nothing while the panel's No JS is on.
 */
export function StoredChoiceScript({
  attribute,
  storageKey,
  values,
  fallback,
}: {
  attribute: string;
  storageKey: string;
  values: readonly string[];
  fallback?: string;
}) {
  const noJs =
    process.env.NODE_ENV === "development"
      ? `if (new URLSearchParams(location.search).get("js") === "off") return;`
      : "";
  return (
    <script>{`(() => {
  ${noJs}
  const values = ${JSON.stringify(values)};
  let value = ${JSON.stringify(fallback ?? null)};
  try {
    const stored = localStorage.getItem(${JSON.stringify(storageKey)});
    if (values.includes(stored)) value = stored;
  } catch {}
  if (value !== null) {
    document.currentScript.parentElement.setAttribute(
      ${JSON.stringify(attribute)},
      value,
    );
  }
})();`}</script>
  );
}
