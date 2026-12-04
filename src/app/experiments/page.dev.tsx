import styles from "./experiments.module.scss";

// Add new experiments here. Each experiment lives in its own folder
// with a `page.dev.tsx` so it is only available during development.
// Prototypes go in `(prototypes)/`, whose layout removes the body margin and
// adds the back link; the folder name isn't part of the URL.
const experiments = [
  { slug: "logo", name: "Logo" },
  { slug: "stretch", name: "Stretch" },
  { slug: "reveal", name: "Reveal" },
  { slug: "morph", name: "Morph" },
  { slug: "details", name: "Details" },
  { slug: "header", name: "Header" },
  { slug: "projects", name: "Projects" },
  { slug: "about", name: "About" },
  { slug: "homepage", name: "Homepage" },
  { slug: "ios-toolbar-clipping", name: "iOS toolbar clipping" },
];

export default function Experiments() {
  return (
    <main className={styles.experiments}>
      <h1>Experiments</h1>
      <ul>
        {experiments.map((e) => (
          <li key={e.slug}>
            {/* Plain anchors force a full page load so global styles and
                scripts from other pages don't leak into experiments. */}
            <a href={`/experiments/${e.slug}`}>{e.name}</a>
          </li>
        ))}
      </ul>
    </main>
  );
}
