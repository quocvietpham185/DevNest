import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { useSession } from "../hooks/useSession";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ProjectTasks } from "../components/ProjectTasks";
import { Reveal } from "../components/Reveal";
import { IconArrowUpRight } from "../components/Icons";

const PAGE_SIZE = 20;
const NEW_PROJECT_URL = "/projects/new?recruiting=1";

function tagUrl(tag: string) {
  return `/collaborations?${new URLSearchParams({ tag })}`;
}

export function Collaborations() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag")?.trim().replace(/^#/, "").toLowerCase() || "";
  const tasksView = params.get("view") === "tasks";
  const { session, loading } = useSession();

  function filterByTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("tag");
    const nextTag = String(value ?? "").trim().replace(/^#/, "").toLowerCase();
    setParams(nextTag ? { tag: nextTag } : {});
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="editorial-card flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div className="max-w-xl">
          <span className="inline-flex rounded-full bg-[#E1F3FE] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1F6C9F] dark:bg-[#162733] dark:text-[#8EC8EE]">
            {t("collaborations.badge")}
          </span>
          <h1 className="font-editorial mt-2.5 text-3xl font-medium text-[#111111] sm:text-4xl dark:text-[#F5F4F0]">
            {t("collaborations.title")}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#787774] sm:text-[15px] dark:text-[#9B9A97]">
            {t("collaborations.subtitle")}
          </p>
        </div>
        {!loading && (
          <Link to={session ? NEW_PROJECT_URL : "/login"} className="btn-primary px-4 py-2 text-xs">
            {session ? t("collaborations.postProject") : t("collaborations.signInToPost")}
          </Link>
        )}
      </header>

      <nav aria-label={t("collaborations.navAria")} className="flex flex-wrap gap-2 text-xs font-medium">
        <Link
          to={tag ? tagUrl(tag) : "/collaborations"}
          aria-current={tasksView ? undefined : "page"}
          className={tasksView ? "btn-secondary px-3.5 py-2" : "btn-primary px-3.5 py-2"}
        >
          {t("collaborations.tabProjects")}
        </Link>
        <Link
          to={`/collaborations?${new URLSearchParams({ view: "tasks", ...(tag ? { tag } : {}) })}`}
          aria-current={tasksView ? "page" : undefined}
          className={tasksView ? "btn-primary px-3.5 py-2" : "btn-secondary px-3.5 py-2"}
        >
          {t("collaborations.tabTasks")}
        </Link>
      </nav>

      {tasksView ? (
        <ProjectTasks />
      ) : (
        <>
          <form key={`filter:${tag}`} onSubmit={filterByTag} className="flex flex-wrap items-end gap-2.5">
            <label className="flex min-w-0 grow basis-44 flex-col gap-1.5 text-xs font-medium text-[#2F3437] sm:max-w-xs dark:text-[#D5D4D0]">
              {t("collaborations.techLabel")}
              <input
                name="tag"
                type="search"
                defaultValue={tag}
                placeholder={t("collaborations.techPlaceholder")}
                className="min-h-9 w-full rounded-[6px] border border-[#EAEAEA] bg-white px-3 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
              />
            </label>
            <button type="submit" className="btn-primary min-h-9 px-4 text-xs">
              {t("collaborations.filterButton")}
            </button>
            {tag && (
              <Link
                to="/collaborations"
                className="inline-flex min-h-9 items-center px-2 text-xs text-[#787774] underline underline-offset-4 hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
              >
                {t("actions.removeFilter")}
              </Link>
            )}
          </form>

          <RecruitingProjects key={`projects:${tag}`} tag={tag} />
        </>
      )}
    </div>
  );
}

function RecruitingProjects({ tag }: { tag: string }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    fetchFeed({ recruiting: true, tag: tag || undefined, limit: PAGE_SIZE, offset })
      .then((page) => {
        if (!current) return;
        setItems((previous) => {
          const seen = new Set(previous.map((item) => item.id));
          return [...previous, ...page.filter((item) => !seen.has(item.id))];
        });
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch(() => {
        if (current) setError(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [tag, offset, request]);

  function loadNextPage() {
    setLoading(true);
    setError(false);
    if (error) setRequest((previous) => previous + 1);
    else setOffset((previous) => previous + PAGE_SIZE);
  }

  return (
    <>
      {items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((item, idx) => (
            <Reveal
              as="li"
              key={item.id}
              index={idx}
              className="editorial-card editorial-card-interactive group flex min-w-0 flex-col gap-3 p-6 wrap-anywhere"
            >
              <h2 className="text-[17px] font-semibold text-[#111111] dark:text-[#F5F4F0]">
                <Link
                  to={`/projects/${item.id}`}
                  className="flex items-start justify-between gap-2 transition-colors group-hover:text-[#346538] dark:group-hover:text-[#A3CFA7]"
                >
                  <span>{item.title}</span>
                  <IconArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9B9A97] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </Link>
              </h2>
              {item.author && (
                <Link
                  to={`/u/${encodeURIComponent(item.author.username)}`}
                  className="self-start text-xs font-medium text-[#787774] hover:text-[#111111] hover:underline dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
                >
                  @{item.author.username}
                </Link>
              )}
              {item.excerpt && (
                <p className="line-clamp-3 text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97]">{item.excerpt}</p>
              )}
              {item.tags.length > 0 && (
                <ul
                  aria-label={t("collaborations.projectTechAria")}
                  className="mt-auto flex flex-wrap gap-1.5 border-t border-[#EAEAEA] pt-3.5 dark:border-[#2A2A28]"
                >
                  {item.tags.map((technology) => (
                    <li key={technology}>
                      <Link
                        to={tagUrl(technology)}
                        className="inline-block rounded-full bg-[#EDF3EC] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#346538] transition-colors hover:bg-[#DCE7DA] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]"
                      >
                        #{technology}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
        </ul>
      )}
      {loading && (
        <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
          {t("collaborations.loading")}
        </p>
      )}
      {error && (
        <div role="alert">
          <ErrorState message={t("collaborations.loadError")} />
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title={tag ? t("collaborations.emptyWithTag", { tag }) : t("collaborations.emptyDefault")}
          hint={tag ? t("collaborations.emptyHintWithTag") : t("collaborations.emptyHintDefault")}
        />
      )}
      {!loading && (error || (hasMore && items.length > 0)) && (
        <button type="button" onClick={loadNextPage} className="btn-secondary self-center px-5 py-2 text-xs">
          {error ? t("actions.tryAgain") : t("collaborations.loadMore")}
        </button>
      )}
    </>
  );
}
