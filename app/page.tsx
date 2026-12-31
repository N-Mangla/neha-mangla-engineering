import Image from "next/image";
import { InternalLink } from "@/components/internal-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { earlierWork, featuredProjects } from "@/data/projects";
import { getPublishedArticles } from "@/data/articles";
import styles from "./home.module.css";

export default function Home() {
  const articles = getPublishedArticles();

  return (
    <div className={styles.home}>
      <SiteHeader />
      <main className={styles.content}>
        <section className={styles.intro} aria-labelledby="hero-title">
          <div>
            <p className={styles.role}>Senior Full Stack Engineer</p>
            <h1 id="hero-title">Hi, I’m Neha Mangla.</h1>
            <p className={styles.lede}>
              I build reliable software for complex business workflows.
            </p>
            <p className={styles.description}>
              Over 7 years of experience building enterprise SaaS, from workforce
              scheduling and analytics to data imports and role-based workflows.
              I work across the UI, APIs, and the details that matter in production.
            </p>
            <p className={styles.stack}>React · TypeScript · Node.js · Python</p>
            <div className={styles.actions}>
              <InternalLink className={styles.primary} href="/#work">View my work <span aria-hidden="true">↓</span></InternalLink>
              <a href="https://github.com/N-Mangla" rel="noreferrer" target="_blank">GitHub <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <figure className={styles.portrait}>
            <Image
              alt="Neha Mangla, Senior Full Stack Engineer"
              height={460}
              width={460}
              priority
              sizes="(max-width: 600px) 144px, (max-width: 800px) 180px, 236px"
              src="/neha-mangla.png"
            />
            <figcaption>Currently at GlobalLogic</figcaption>
          </figure>
        </section>

        <section className={styles.section} id="work" aria-labelledby="work-title">
          <div className={styles.sectionHeader}>
            <h2 id="work-title">Selected work</h2>
            <p>Three case studies from enterprise SaaS.</p>
          </div>
          <div className={styles.workList}>
            {featuredProjects.map((project) => (
              <article className={styles.workItem} key={project.slug}>
                <div>
                  <p className={styles.category}>{project.eyebrow}</p>
                  <h3><InternalLink href={`/work/${project.slug}`}>{project.title} <span aria-hidden="true">↗</span></InternalLink></h3>
                </div>
                <div>
                  <p className={styles.summary}>{project.summary}</p>
                  <p className={styles.topics}>{project.tags.join(" · ")}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.about}`} id="about" aria-labelledby="about-title">
          <h2 id="about-title">About me</h2>
          <div>
            <p>I enjoy working on the parts of software that aren’t obvious from a finished screen: date and time semantics, changing API contracts, long-running operations, and permissions.</p>
            <p>My experience spans frontend and full stack delivery, technical planning, release, and production support. Alongside implementation, I review pull requests, mentor engineers, and contribute to candidate assessment.</p>
          </div>
        </section>

        {articles.length > 0 && (
          <section className={styles.section} aria-labelledby="notes-title">
            <div className={styles.sectionHeader}>
              <h2 id="notes-title">Engineering notes</h2>
              <InternalLink className={styles.textLink} href="/blog">All articles <span aria-hidden="true">↗</span></InternalLink>
            </div>
            <div className={styles.notesList}>
              {articles.slice(0, 2).map((article) => (
                <article className={styles.note} key={article.slug}>
                  <p className={styles.category}>{article.topics.slice(0, 2).join(" · ")} · {article.readingMinutes} min read</p>
                  <h3><InternalLink href={`/blog/${article.slug}`}>{article.title} <span aria-hidden="true">↗</span></InternalLink></h3>
                  <p className={styles.summary}>{article.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className={styles.section} aria-labelledby="earlier-work-title">
          <div className={styles.sectionHeader}>
            <h2 id="earlier-work-title">Earlier product work</h2>
          </div>
          <div className={styles.earlierGrid}>
            {earlierWork.map((project) => (
              <article key={project.name}>
                <p className={styles.category}>{project.domain}</p>
                <h3><a href={project.url} rel="noreferrer" target="_blank" aria-label={`${project.name} product website (opens in a new tab)`}>{project.name} <span aria-hidden="true">↗</span></a></h3>
                <p className={styles.summary}>{project.description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
