import { supabase } from "./supabaseClient";
import i18n from "../i18n";

export type ContentKind = "post" | "project" | "repo" | "question";

export interface Author {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface FeedItem {
  id: string;
  authorId: string;
  kind: ContentKind;
  title: string;
  createdAt: string;
  author: Author | null;
  tags: string[];
  excerpt: string | null;
  /** Full project description, or the GitHub description for a repo. */
  description: string | null;
  /** The sharer's personal note (repos only). */
  note: string | null;
  status: string | null;
  stars: number | null;
  language: string | null;
  githubUrl: string | null;
  repoOwner: string | null;
  repoName: string | null;
  demoUrl: string | null;
  bodyMarkdown: string | null;
  published: boolean | null;
  answerCount: number | null;
  likeCount: number | null;
}

export const FEED_SELECT = `
  id, author_id, kind, title, created_at,
  profiles!content_items_author_id_fkey ( id, username, avatar_url ),
  content_tags ( tags ( name ) ),
  posts ( body_markdown, published ),
  projects ( description, status, repo_url, demo_url ),
  repos ( description, stars, primary_language, github_url, owner, name, note ),
  questions ( body_markdown, status ),
  comments ( count ),
  likes ( count )
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalize(row: any): FeedItem {
  const post = row.posts ?? null;
  const project = row.projects ?? null;
  const repo = row.repos ?? null;
  const question = row.questions ?? null;
  const answerCount = Array.isArray(row.comments) ? row.comments[0]?.count ?? 0 : null;
  const likeCount = Array.isArray(row.likes) ? row.likes[0]?.count ?? 0 : null;

  const bodyMarkdown = post?.body_markdown ?? project?.description ?? repo?.note ?? question?.body_markdown ?? null;

  return {
    id: row.id,
    authorId: row.author_id,
    kind: row.kind,
    title: row.title,
    createdAt: row.created_at,
    author: row.profiles
      ? { id: row.profiles.id, username: row.profiles.username, avatarUrl: row.profiles.avatar_url }
      : null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tags: (row.content_tags ?? []).map((ct: any) => ct.tags?.name).filter(Boolean),
    // Repo cards lead with the GitHub description, falling back to the note.
    excerpt: repo
      ? (repo.description ?? repo.note ?? null)
      : bodyMarkdown
        ? bodyMarkdown.slice(0, 220)
        : null,
    description: project?.description ?? repo?.description ?? null,
    note: repo?.note ?? null,
    status: project?.status ?? question?.status ?? null,
    stars: repo?.stars ?? null,
    language: repo?.primary_language ?? null,
    githubUrl: repo?.github_url ?? project?.repo_url ?? null,
    repoOwner: repo?.owner ?? null,
    repoName: repo?.name ?? null,
    demoUrl: project?.demo_url ?? null,
    bodyMarkdown,
    published: post?.published ?? null,
    answerCount,
    likeCount,
  };
}

export async function fetchFeed(
  opts: {
    tag?: string;
    /** Match items having any of these tag names (ignored when `tag` is set). */
    tags?: string[];
    kind?: ContentKind;
    recruiting?: boolean;
    unanswered?: boolean;
    oldestFirst?: boolean;
    authorId?: string;
    /** Include unpublished posts (RLS still limits them to their author). */
    includeDrafts?: boolean;
    limit?: number;
    offset?: number;
  } = {},
) {
  const { tag, tags, kind, recruiting = false, unanswered = false, oldestFirst = false, authorId, includeDrafts = false, limit = 20, offset = 0 } = opts;
  const tagList = !tag && tags && tags.length > 0 ? [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))] : [];
  const hasTagFilter = Boolean(tag) || tagList.length > 0;

  // `tag_filter` is a second, inner-joined embed used only for filtering, so
  // the regular `content_tags` embed still returns every tag of each item.
  let select = FEED_SELECT;
  if (recruiting) select = select.replace("projects (", "projects!inner (");
  if (unanswered) {
    // A separate empty embed filters out questions with any answer before pagination.
    select = `${select.replace("questions (", "questions!inner (")}, answer_filter:comments()`;
  }
  if (hasTagFilter) select += ", tag_filter:content_tags!inner ( tags!inner ( name ) )";

  let query = supabase
    .from("content_items")
    .select(select)
    .order("created_at", { ascending: oldestFirst })
    .order("id", { ascending: oldestFirst })
    .range(offset, offset + limit - 1);

  if (unanswered) {
    query = query.eq("kind", "question").eq("questions.status", "open").is("answer_filter", null);
  } else if (recruiting) {
    query = query.eq("kind", "project").eq("projects.status", "looking_for_collaborators");
  } else if (kind) {
    query = query.eq("kind", kind);
  }
  if (authorId) query = query.eq("author_id", authorId);
  if (!includeDrafts) query = query.eq("is_draft", false);
  if (tag) query = query.eq("tag_filter.tags.name", tag);
  else if (tagList.length > 0) query = query.in("tag_filter.tags.name", tagList);

  const { data, error } = await query;
  if (error) throw error;
  const items = (data ?? []).map(normalize);
  if (tagList.length === 0) return items;
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

export async function fetchContentById(id: string): Promise<FeedItem> {
  const { data, error } = await supabase.from("content_items").select(FEED_SELECT).eq("id", id).single();
  if (error) throw error;
  return normalize(data);
}

/** Quote a value for PostgREST `.or(...)` so spaces, commas, and parens stay literal. */
function quotePostgrestValue(value: string) {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export async function searchContent(q: string, opts: { kind?: ContentKind; limit?: number } = {}) {
  const trimmed = q.trim();
  if (!trimmed) return [];
  const { kind, limit = 20 } = opts;
  const escapedLike = trimmed.replace(/[\\%_]/g, (c) => `\\${c}`);
  // Combine PostgreSQL full-text search on `search_vector` (title + body/description/note,
  // indexed by `content_items_search_idx` with the `simple` config) with title substring match.
  const filter = [
    `search_vector.wfts(simple).${quotePostgrestValue(trimmed)}`,
    `title.ilike.${quotePostgrestValue(`%${escapedLike}%`)}`,
  ].join(",");

  let query = supabase
    .from("content_items")
    .select(FEED_SELECT)
    .or(filter)
    .eq("is_draft", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (kind) query = query.eq("kind", kind);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(normalize);
}

async function attachTags(contentId: string, tagNames: string[]) {
  const names = [...new Set(tagNames.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 5);
  if (names.length === 0) return;

  for (const name of names) {
    const tagId = await getOrCreateTag(name);
    const { error: linkError } = await supabase
      .from("content_tags")
      .insert({ content_id: contentId, tag_id: tagId });
    if (linkError) throw linkError;
  }
}

function slugify(name: string) {
  const slug = name
    .replace(/#/g, "-sharp")
    .replace(/\+/g, "-plus")
    .replace(/\./g, "-dot")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "tag";
}

async function findTagId(name: string) {
  const { data, error } = await supabase.from("tags").select("id").eq("name", name).maybeSingle();
  if (error) throw error;
  return (data?.id as string | undefined) ?? null;
}

/**
 * Look the tag up first and insert only when missing. (An `upsert` would need
 * an UPDATE policy on `tags`, which users deliberately don't have.)
 */
export async function getOrCreateTag(name: string): Promise<string> {
  const existing = await findTagId(name);
  if (existing) return existing;

  const baseSlug = slugify(name);
  for (const slug of [baseSlug, `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`]) {
    const { data, error } = await supabase.from("tags").insert({ name, slug }).select("id").single();
    if (!error) return data.id as string;
    if (error.code !== "23505") throw error;
    // Unique violation: either someone created the same name concurrently,
    // or a different name produced the same slug — retry with a suffix.
    const raced = await findTagId(name);
    if (raced) return raced;
  }
  throw new Error(i18n.t("errors.tagCreateFailed", { name }));
}

/** Runs the type-specific inserts; removes the parent row if they fail. */
async function withCleanup(id: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (err) {
    await supabase.from("content_items").delete().eq("id", id);
    throw err;
  }
}

async function replaceTags(contentId: string, tagNames: string[]) {
  const { error: deleteError } = await supabase.from("content_tags").delete().eq("content_id", contentId);
  if (deleteError) throw deleteError;
  await attachTags(contentId, tagNames);
}

async function createContentItem(authorId: string, kind: ContentKind, title: string, isDraft = false) {
  const { data, error } = await supabase
    .from("content_items")
    .insert({ author_id: authorId, kind, title, is_draft: isDraft })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function createPost(input: {
  authorId: string;
  title: string;
  bodyMarkdown: string;
  tags: string[];
  published: boolean;
}) {
  const id = await createContentItem(input.authorId, "post", input.title, !input.published);
  await withCleanup(id, async () => {
    const { error } = await supabase.from("posts").insert({
      id,
      body_markdown: input.bodyMarkdown,
      published: input.published,
      published_at: input.published ? new Date().toISOString() : null,
    });
    if (error) throw error;
    await attachTags(id, input.tags);
  });
  return id;
}

export async function createProject(input: {
  authorId: string;
  title: string;
  description: string;
  status: "in_progress" | "completed" | "looking_for_collaborators";
  repoUrl?: string;
  demoUrl?: string;
  tags: string[];
}) {
  const id = await createContentItem(input.authorId, "project", input.title);
  await withCleanup(id, async () => {
    const { error } = await supabase.from("projects").insert({
      id,
      description: input.description,
      status: input.status,
      repo_url: input.repoUrl || null,
      demo_url: input.demoUrl || null,
    });
    if (error) throw error;
    await attachTags(id, input.tags);
  });
  return id;
}

export async function createQuestion(input: { authorId: string; title: string; bodyMarkdown: string; tags: string[] }) {
  const id = await createContentItem(input.authorId, "question", input.title);
  await withCleanup(id, async () => {
    const { error } = await supabase.from("questions").insert({ id, body_markdown: input.bodyMarkdown });
    if (error) throw error;
    await attachTags(id, input.tags);
  });
  return id;
}

export async function createRepo(input: {
  authorId: string;
  title: string;
  githubUrl: string;
  owner: string;
  name: string;
  description?: string;
  stars?: number;
  primaryLanguage?: string;
  note: string;
}) {
  const id = await createContentItem(input.authorId, "repo", input.title);
  await withCleanup(id, async () => {
    const { error } = await supabase.from("repos").insert({
      id,
      github_url: input.githubUrl,
      owner: input.owner,
      name: input.name,
      description: input.description || null,
      stars: input.stars ?? 0,
      primary_language: input.primaryLanguage || null,
      note: input.note,
    });
    if (error) throw error;
  });
  return id;
}

export async function updatePost(
  id: string,
  input: { title: string; bodyMarkdown: string; tags: string[]; published: boolean; wasPublished: boolean },
) {
  const { error: contentError } = await supabase
    .from("content_items")
    .update({ title: input.title, is_draft: !input.published })
    .eq("id", id);
  if (contentError) throw contentError;
  const update: Record<string, unknown> = { body_markdown: input.bodyMarkdown, published: input.published };
  // Only stamp published_at on the draft → published transition, not every edit.
  if (input.published && !input.wasPublished) update.published_at = new Date().toISOString();
  if (!input.published) update.published_at = null;
  const { error: postError } = await supabase.from("posts").update(update).eq("id", id);
  if (postError) throw postError;
  await replaceTags(id, input.tags);
}

export async function updateProject(
  id: string,
  input: {
    title: string;
    description: string;
    status: "in_progress" | "completed" | "looking_for_collaborators";
    repoUrl?: string;
    demoUrl?: string;
    tags: string[];
  },
) {
  const { error: contentError } = await supabase.from("content_items").update({ title: input.title }).eq("id", id);
  if (contentError) throw contentError;
  const { error: projectError } = await supabase
    .from("projects")
    .update({
      description: input.description,
      status: input.status,
      repo_url: input.repoUrl || null,
      demo_url: input.demoUrl || null,
    })
    .eq("id", id);
  if (projectError) throw projectError;
  await replaceTags(id, input.tags);
}

export async function updateQuestion(id: string, input: { title: string; bodyMarkdown: string; tags: string[] }) {
  const { error: contentError } = await supabase.from("content_items").update({ title: input.title }).eq("id", id);
  if (contentError) throw contentError;
  const { error: questionError } = await supabase.from("questions").update({ body_markdown: input.bodyMarkdown }).eq("id", id);
  if (questionError) throw questionError;
  await replaceTags(id, input.tags);
}

export async function updateRepo(
  id: string,
  input: {
    title: string;
    githubUrl: string;
    owner: string;
    name: string;
    description?: string;
    stars?: number;
    primaryLanguage?: string;
    note: string;
  },
) {
  const { error: contentError } = await supabase.from("content_items").update({ title: input.title }).eq("id", id);
  if (contentError) throw contentError;
  const { error: repoError } = await supabase
    .from("repos")
    .update({
      github_url: input.githubUrl,
      owner: input.owner,
      name: input.name,
      description: input.description || null,
      stars: input.stars ?? 0,
      primary_language: input.primaryLanguage || null,
      note: input.note,
    })
    .eq("id", id);
  if (repoError) throw repoError;
}

export async function deleteContent(id: string) {
  const { error } = await supabase.from("content_items").delete().eq("id", id);
  if (error) throw error;
}

export interface CommentRow {
  id: string;
  body: string;
  createdAt: string;
  isAcceptedAnswer: boolean;
  author: Author | null;
}

export async function fetchComments(contentId: string): Promise<CommentRow[]> {
  const { data, error } = await supabase
    .from("comments")
    .select("id, body, created_at, is_accepted_answer, profiles ( id, username, avatar_url )")
    .eq("content_id", contentId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((c: any) => ({
    id: c.id,
    body: c.body,
    createdAt: c.created_at,
    isAcceptedAnswer: c.is_accepted_answer,
    author: c.profiles ? { id: c.profiles.id, username: c.profiles.username, avatarUrl: c.profiles.avatar_url } : null,
  }));
}

export async function addComment(contentId: string, authorId: string, body: string) {
  const { error } = await supabase.from("comments").insert({ content_id: contentId, author_id: authorId, body });
  if (error) throw error;
}

/**
 * Atomic, server-checked: the `accept_answer` function verifies the caller
 * asked the question and updates comments + question status in one transaction.
 */
export async function markAcceptedAnswer(questionId: string, commentId: string) {
  const { error } = await supabase.rpc("accept_answer", { p_question: questionId, p_comment: commentId });
  if (error) throw error;
}

export async function fetchLikeCount(contentId: string) {
  const { count, error } = await supabase
    .from("likes")
    .select("*", { count: "exact", head: true })
    .eq("content_id", contentId);
  if (error) throw error;
  return count ?? 0;
}

export async function hasLiked(contentId: string, userId: string) {
  const { data, error } = await supabase
    .from("likes")
    .select("user_id")
    .eq("content_id", contentId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function toggleLike(contentId: string, userId: string, liked: boolean) {
  if (liked) {
    const { error } = await supabase.from("likes").delete().eq("content_id", contentId).eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("likes").insert({ content_id: contentId, user_id: userId });
    if (error) throw error;
  }
}

export interface CommunityOverview {
  members: number;
  byKind: Record<ContentKind, number>;
  popularTags: { name: string; count: number }[];
}

export async function fetchCommunityOverview(): Promise<CommunityOverview> {
  const [membersRes, itemsRes, tagsRes] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("content_items").select("kind").eq("is_draft", false),
    supabase.from("content_tags").select("tags ( name )"),
  ]);

  const byKind: Record<ContentKind, number> = { post: 0, project: 0, question: 0, repo: 0 };
  for (const row of itemsRes.data ?? []) {
    const kind = row.kind as ContentKind;
    if (kind in byKind) byKind[kind] += 1;
  }

  const tagCounts = new Map<string, number>();
  for (const row of tagsRes.data ?? []) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const name = (row as any).tags?.name as string | undefined;
    if (name) tagCounts.set(name, (tagCounts.get(name) ?? 0) + 1);
  }
  const popularTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name, count]) => ({ name, count }));

  return {
    members: membersRes.count ?? 0,
    byKind,
    popularTags,
  };
}
