import { supabase } from "./supabaseClient";

export async function reportContent(contentId: string, reporterId: string, reason: string) {
  const { error } = await supabase.from("reports").insert({ content_id: contentId, reporter_id: reporterId, reason });
  if (error) {
    if (error.code === "23505") throw new Error("Bạn đã báo cáo nội dung này rồi.");
    throw error;
  }
}
