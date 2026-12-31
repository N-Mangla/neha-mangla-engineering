import type { FeaturedProject } from "@/data/projects";
import { InternalLink } from "./internal-link";
import { ProjectVisual } from "./project-visual";

interface ProjectCardProps {
  readonly project: FeaturedProject;
  readonly visualFirst?: boolean;
}

export function ProjectCard({ project, visualFirst = false }: ProjectCardProps) {
  const titleId = `project-${project.slug}-title`;
  const summaryId = `project-${project.slug}-summary`;

  return (
    <article>
      <InternalLink
        className={`project-card project-card--${project.tone} ${
          visualFirst ? "project-card--visual-first" : ""
        }`}
        href={`/work/${project.slug}`}
        aria-labelledby={titleId}
        aria-describedby={summaryId}
        data-number={project.number}
      >
        <div className="project-card__copy">
          <div>
            <p className="project-card__meta">
              <span aria-hidden="true">{project.number}</span>
              {project.eyebrow}
            </p>
            <h3 id={titleId}>{project.title}</h3>
            <p className="project-card__summary" id={summaryId}>{project.summary}</p>
          </div>

          <div>
            <ul className="tag-list" aria-label="Project focus areas">
              {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
            <p className="project-card__expectation">Illustrative interface · sample data</p>
            <span className="project-card__link" aria-hidden="true">
              Explore case study <span>↗</span>
            </span>
          </div>
        </div>

        <div className="project-card__visual" aria-hidden="true">
          <ProjectVisual type={project.visual} />
        </div>
      </InternalLink>
    </article>
  );
}
