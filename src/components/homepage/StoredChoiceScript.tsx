/**
 * Sets its parent's `attribute` to the value remembered under `storageKey`
 * in local storage, if it's one of `values`, as the browser reads it,
 * before anything after it is drawn, so the first paint shows the choice;
 * otherwise leaves the attribute as rendered. As `RandomChoiceScript`, so
 * give the parent `suppressHydrationWarning`, and in development it does
 * nothing while the panel's No JS is on.
 */
export function StoredChoiceScript({
  attribute,
  storageKey,
  values,
}: {
  attribute: string;
  storageKey: string;
  values: readonly string[];
}) {
  const noJs =
    process.env.NODE_ENV === "development"
      ? `if (new URLSearchParams(location.search).get("js") === "off") return;`
      : "";
  return (
    <script>{`(() => {
  ${noJs}
  const values = ${JSON.stringify(values)};
  try {
    const stored = localStorage.getItem(${JSON.stringify(storageKey)});
    if (values.includes(stored)) {
      document.currentScript.parentElement.setAttribute(
        ${JSON.stringify(attribute)},
        stored,
      );
    }
  } catch {}
})();`}</script>
  );
}
