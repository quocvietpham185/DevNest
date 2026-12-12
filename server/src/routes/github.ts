import crypto from "crypto";
import { Router } from "express";
import {
  fetchUserActivity,
  fetchUserPinnedRepos,
  fetchUserProfile,
  fetchRepoMetadata,
  parseOwnerAndName,
} from "../lib/github.js";
import { supabaseServer } from "../lib/supabase.js";
import { requireUser, type AuthedRequest } from "../lib/auth.js";

export const githubRouter = Router();

/** Escape LIKE wildcards so an owner/name like "my_repo" only matches itself. */
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

function isValidSignature(rawBody: Buffer, signature: string, secret: string) {
  const expected = Buffer.from("sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex"));
  const received = Buffer.from(signature);
  // timingSafeEqual throws on length mismatch, so check that first.
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

/**
 * Phase 2: GET /api/github/profile/:username
 */
githubRouter.get("/profile/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const profile = await fetchUserProfile(username);
    res.json(profile);
  } catch (error) {
    res.status(404).json({
      error: error instanceof Error ? error.message : "GitHub user not found",
    });
  }
});

/**
 * Phase 2: POST /api/github/sync-profile
 * Synchronizes GitHub profile data into public.profiles for a given user.
 */
githubRouter.post("/sync-profile", requireUser, async (req: AuthedRequest, res) => {
  const { userId, githubUsername, lang } = req.body ?? {};
  const activityLang: "en" | "vi" = lang === "vi" ? "vi" : "en";

  if (!userId || !githubUsername) {
    return res.status(400).json({ error: "userId and githubUsername are required" });
  }
  if (userId !== req.userId) {
    return res.status(403).json({ error: "You can only sync your own profile" });
  }

  try {
    const ghUser = await fetchUserProfile(githubUsername);
    const pinned = await fetchUserPinnedRepos(githubUsername);
    const activity = await fetchUserActivity(githubUsername, activityLang);

    const updatePayload = {
      company: ghUser.company,
      location: ghUser.location,
      followers_count: ghUser.followers,
      following_count: ghUser.following,
      public_repos_count: ghUser.publicRepos,
      github_synced_at: new Date().toISOString(),
      pinned_repos: pinned,
      github_activity: activity,
    };

    const { data, error } = await supabaseServer
      .from("profiles")
      .update(updatePayload)
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      console.error("Failed to sync profile to DB:", error);
      // Even if DB update fails (e.g. column not yet migrated), return fetched data
      return res.json({
        success: true,
        profile: ghUser,
        pinned,
        activity,
        dbUpdated: false,
        warning: error.message,
      });
    }

    res.json({
      success: true,
      profile: ghUser,
      pinned,
      activity,
      dbUpdated: true,
      updatedRecord: data,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to sync GitHub profile",
    });
  }
});

/**
 * Phase 2: GET /api/github/activity/:username
 */
githubRouter.get("/activity/:username", async (req, res) => {
  const { username } = req.params;
  const activityLang: "en" | "vi" = req.query.lang === "vi" ? "vi" : "en";
  try {
    const activity = await fetchUserActivity(username, activityLang);
    res.json(activity);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to fetch GitHub activity",
    });
  }
});

/**
 * Phase 2: GET /api/github/pinned/:username
 */
githubRouter.get("/pinned/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const pinned = await fetchUserPinnedRepos(username);
    res.json(pinned);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to fetch pinned repositories",
    });
  }
});

/**
 * Phase 2: POST /api/github/webhook
 * Receives GitHub Webhook events (push, star/watch, issues, etc.)
 */
githubRouter.post("/webhook", async (req, res) => {
  const signature = req.headers["x-hub-signature-256"] as string | undefined;
  const event = req.headers["x-github-event"] as string | undefined;
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  // Fail closed: without a configured secret we cannot tell GitHub from anyone else.
  if (!secret) {
    return res.status(503).json({ error: "Webhook is not configured (GITHUB_WEBHOOK_SECRET missing)" });
  }
  const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
  if (!signature || !rawBody || !isValidSignature(rawBody, signature, secret)) {
    return res.status(401).json({ error: "Invalid webhook signature" });
  }

  console.log(`[GitHub Webhook] Received event "${event}"`);

  // Handle ping
  if (event === "ping") {
    return res.json({ message: "pong", zen: req.body?.zen });
  }

  // Handle repository changes or stars
  if (event === "star" || event === "watch" || event === "push") {
    const repoFullName = req.body?.repository?.full_name;
    if (repoFullName) {
      try {
        const metadata = await fetchRepoMetadata(repoFullName);
        await supabaseServer
          .from("repos")
          .update({
            stars: metadata.stars,
            description: metadata.description,
            primary_language: metadata.primaryLanguage,
            last_synced_at: new Date().toISOString(),
          })
          .ilike("owner", escapeLike(parseOwnerAndName(repoFullName)[0]))
          .ilike("name", escapeLike(parseOwnerAndName(repoFullName)[1]));
        console.log(`[GitHub Webhook] Successfully updated ${repoFullName}`);
      } catch (err) {
        console.warn(`[GitHub Webhook] Failed to update ${repoFullName}:`, err);
      }
    }
  }

  res.json({ received: true, event });
});
