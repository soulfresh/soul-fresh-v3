import { data } from "@/app/data";

import { EmailCopy } from "@/components/about/EmailCopy";
import { EMAIL_DOMAIN, layoutEmail } from "@/components/about/emailLayout";

import styles from "./contact.module.scss";

// The section, which its "Phew!" scrolls by.
const SECTION_ID = "contact-section";

/**
 * The homepage's closing call to action, after the projects: an invitation
 * to get in touch about a project, with the email address as the about
 * section shows it (`EmailCopy`), drawn so scrapers can't read it, which
 * copies when clicked. Coloured and blended as the logos are, so it reads
 * the same way over the gradient. Behind it, fixed to the window, a big,
 * faint, tilted "Phew!", which zooms up and fades in as the section
 * scrolls into view, as the about section's "Hello," does. Server
 * rendered; only the copying needs JavaScript.
 */
export function Contact({ className }: { className?: string }) {
  const { contact } = data.about;

  return (
    <section
      id={SECTION_ID}
      className={className ? `${styles.contact} ${className}` : styles.contact}
      aria-labelledby="contact-heading"
    >
      {/* Decoration in the background, so hidden from assistive tech. */}
      <p className={styles.phew} aria-hidden="true">
        Phew!
      </p>
      {/* For screen readers, which otherwise meet the invitation with no
          heading. */}
      <h2 id="contact-heading" className={styles.heading}>
        Contact
      </h2>
      <p className={`${styles.line} ${styles.first}`}>
        We&apos;ve come a long way together! Let&apos;s keep going...
      </p>
      <p className={`${styles.line} ${styles.second}`}>
        Tell me about a project you could use some help on.
      </p>
      <div className={styles.email}>
        <EmailCopy
          user={contact}
          domain={EMAIL_DOMAIN}
          outline={layoutEmail(`${contact}@${EMAIL_DOMAIN}`)}
        />
      </div>
    </section>
  );
}
