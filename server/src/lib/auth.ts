import type { NextFunction, Request, Response } from "express";
import { supabaseServer } from "./supabase.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

/**
 * Requires `Authorization: Bearer <supabase access token>` and resolves it to
 * a user id. Routes that write to the database with the service-role client
 * must use this — otherwise anyone could act on any row.
 */
export async function requireUser(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing bearer token" });
  }

  const { data, error } = await supabaseServer.auth.getUser(token);
  if (error || !data.user) {
    return res.status(401).json({ error: "Invalid or expired session" });
  }

  req.userId = data.user.id;
  next();
}
