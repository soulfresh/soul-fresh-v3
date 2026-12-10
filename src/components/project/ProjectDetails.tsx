import type { Project } from "@/app/data";

import styles from "./project.module.scss";

/**
 * A project's company, roles, team, tools, clients, descriptions and links,
 * as the current homepage shows them (`components/projects/Project.jsx`):
 * each on its own white label, with the roles, team, clients and
 * descriptions (product, then technical) in grey. They come in two
 * groups, who the work was for and with, then what it was, each a stack
 * of touching labels. The descriptions are in a block of their own, so
 * on medium screens, where the details are under the video, they can sit
 * side by side (see `project.module.scss`). Any the
 * project lacks are left out. Plain text, so `ScrollSpring` can copy it;
 * they trail the scroll on a spring once it runs. The company and links
 * take the project's colour, darkened (see `Project`).
 */
export function ProjectDetails({ project }: { project: Project }) {
  const { company, positions, team, tools, clients, links } = project;
  const descriptions = [
    project.description.product,
    project.description.technical,
  ]
    .map((text) => text.trim())
    .filter(Boolean);

  return (
    <div className={styles.projectDetails} data-scroll-spring>
      <div>
        {company && (
          <p className={styles.company}>
            <span className={styles.label}>{company}</span>
          </p>
        )}
        {positions.length > 0 && (
          <p className={styles.positions}>
            <span className={styles.label}>{positions.join(" / ")}</span>
          </p>
        )}
        {team && (
          <p className={styles.team}>
            <span className={styles.label}>Team of {team}</span>
          </p>
        )}
      </div>
      <div>
        {tools.length > 0 && (
          <p className={styles.tools}>
            <span className={styles.label}>{tools.join(", ")}</span>
          </p>
        )}
        {clients.length > 0 && (
          <p className={styles.clients}>
            <span className={styles.label}>
              <strong>Clients:</strong> {clients.join(", ")}
            </span>
          </p>
        )}
        {descriptions.length > 0 && (
          <div className={styles.descriptions}>
            {descriptions.map((description) => (
              <p key={description} className={styles.description}>
                <span className={styles.label}>{description}</span>
              </p>
            ))}
          </div>
        )}
        {links.length > 0 && (
          <p className={styles.links}>
            <span className={styles.label}>
              {links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit {link.name}
                  <span className={styles.visuallyHidden}>
                    {" "}
                    (opens in a new tab)
                  </span>
                </a>
              ))}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
