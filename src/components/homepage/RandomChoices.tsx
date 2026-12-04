/**
 * Sets each of its parent's attributes in `choices` to one of its values,
 * at random, as the browser reads it, before anything after it is drawn,
 * so the first paint shows those choices. React sees the changed
 * attributes while hydrating, so give the parent `suppressHydrationWarning`,
 * and render it with the choices it shows without JavaScript. Client
 * components read the choices with `usePageChoice`. In development it does
 * nothing while the panel's No JS is on (`?js=off`, see `NoJsToggle`), as
 * the page would look without JavaScript.
 */
export function RandomChoiceScript({
  choices,
}: {
  /** Attribute names, such as `data-logo`, and the values to choose from. */
  choices: Record<string, string[]>;
}) {
  const noJs =
    process.env.NODE_ENV === "development"
      ? `if (new URLSearchParams(location.search).get("js") === "off") return;`
      : "";
  return (
    <script>{`(() => {
  ${noJs}
  const choices = ${JSON.stringify(choices)};
  const parent = document.currentScript.parentElement;
  for (const [attribute, values] of Object.entries(choices)) {
    if (values.length === 0) continue;
    parent.setAttribute(
      attribute,
      values[Math.floor(Math.random() * values.length)],
    );
  }
})();`}</script>
  );
}
