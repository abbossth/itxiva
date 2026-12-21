"use server";

import mongoose from "mongoose";
import { requireAuth, requireMentor } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { officialViewFor, officialVisible, type OfficialExamView } from "@/lib/official-exam";
import { officialExamGroups } from "@/lib/telegram/groups";

/** O'quvchi: o'z guruhining rasmiy imtihon vaqti (grafikda bo'lsa, tugaguncha) */
export async function getMyOfficialExam(): Promise<OfficialExamView | null> {
  const session = await requireAuth();
  if (session.role !== "student" || !session.groupId || !mongoose.isValidObjectId(session.groupId)) return null;
  await connectToDatabase();
  const group = await Group.findById(session.groupId).select("name shortName").lean();
  const view = group ? officialViewFor(group) : null;
  return officialVisible(view) ? view : null;
}

/** Ustoz: platformadagi guruhlar grafigi */
export async function getOfficialExamRows(): Promise<OfficialExamView[]> {
  await requireMentor();
  return (await officialExamGroups()).map((r) => r.view);
}
