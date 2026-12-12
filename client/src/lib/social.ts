import { supabase } from "./supabaseClient";
import { FEED_SELECT, getOrCreateTag, normalize, type FeedItem } from "./content";
import i18n from "../i18n";

// -- Bookmarks ---------------------------------------------------------

export async function isBookmarked(contentId: string, userId: string) {
  const { data, error } = await supabase
    .from("bookmarks")
    .select("user_id")
    .eq("content_id", contentId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function toggleBookmark(contentId: string, userId: string, bookmarked: boolean) {
  if (bookmarked) {
    const { error } = await supabase.from("bookmarks").delete().eq("content_id", contentId).eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("bookmarks").insert({ content_id: contentId, user_id: userId });
    if (error) throw error;
  }
}

const FEED_SELECT_FOR_BOOKMARKS = `content_items ( ${FEED_SELECT} )`;

export async function fetchBookmarkedItems(userId: string): Promise<FeedItem[]> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select(FEED_SELECT_FOR_BOOKMARKS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((row: any) => row.content_items).filter(Boolean).map(normalize);
}

// -- Follow user ---------------------------------------------------------

export async function isFollowingUser(followerId: string, followeeId: string) {
  const { data, error } = await supabase
    .from("user_follows")
    .select("follower_id")
    .eq("follower_id", followerId)
    .eq("followee_id", followeeId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function toggleFollowUser(followerId: string, followeeId: string, following: boolean) {
  if (following) {
    const { error } = await supabase
      .from("user_follows")
      .delete()
      .eq("follower_id", followerId)
      .eq("followee_id", followeeId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("user_follows").insert({ follower_id: followerId, followee_id: followeeId });
    if (error) throw error;
  }
}

export async function fetchFollowerCount(userId: string) {
  const { count, error } = await supabase
    .from("user_follows")
    .select("*", { count: "exact", head: true })
    .eq("followee_id", userId);
  if (error) throw error;
  return count ?? 0;
}

// -- Follow tag ------------------------------------------------------------

async function findTagId(tagName: string) {
  const { data, error } = await supabase.from("tags").select("id").eq("name", tagName.toLowerCase()).maybeSingle();
  if (error) throw error;
  return data?.id as string | undefined;
}

export async function isFollowingTag(tagName: string, userId: string) {
  const tagId = await findTagId(tagName);
  if (!tagId) return false;
  const { data, error } = await supabase
    .from("tag_follows")
    .select("user_id")
    .eq("tag_id", tagId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function toggleFollowTag(tagName: string, userId: string, following: boolean) {
  const tagId = await findTagId(tagName);
  if (!tagId) throw new Error(i18n.t("errors.tagNotFound", { name: tagName }));
  if (following) {
    const { error } = await supabase.from("tag_follows").delete().eq("tag_id", tagId).eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("tag_follows").insert({ tag_id: tagId, user_id: userId });
    if (error) throw error;
  }
}

export async function fetchUserFollowedTags(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("tag_follows")
    .select("tags ( name )")
    .eq("user_id", userId);
  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((row: any) => row.tags?.name).filter(Boolean);
}

export async function saveUserFollowedTags(userId: string, tagNames: string[]): Promise<void> {
  const cleanNames = [...new Set(tagNames.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  const nextTagIds: string[] = [];
  for (const name of cleanNames) {
    // Shared helper: select-then-insert, since users have no UPDATE right on tags.
    nextTagIds.push(await getOrCreateTag(name));
  }

  const { data: existingRows, error: fetchError } = await supabase
    .from("tag_follows")
    .select("tag_id")
    .eq("user_id", userId);
  if (fetchError) throw fetchError;

  const nextSet = new Set(nextTagIds);
  const removedIds = (existingRows ?? [])
    .map((row) => row.tag_id as string)
    .filter((tagId) => !nextSet.has(tagId));

  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("tag_follows")
      .delete()
      .eq("user_id", userId)
      .in("tag_id", removedIds);
    if (deleteError) throw deleteError;
  }

  for (const tagId of nextTagIds) {
    // ignoreDuplicates → ON CONFLICT DO NOTHING, which needs only INSERT privilege.
    const { error } = await supabase
      .from("tag_follows")
      .upsert({ tag_id: tagId, user_id: userId }, { onConflict: "user_id,tag_id", ignoreDuplicates: true });
    if (error) throw error;
  }
}

