import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/guards";
import { getPublicProfile } from "@/lib/public-profile";
import { PublicProfileView } from "@/components/profile/public-profile-view";

export const metadata = {
  title: "Profil — ITXiva",
};

// Boshqa foydalanuvchining ommaviy profili (o'quvchilar bir-birini ko'radi): faqat kerakli ma'lumotlar
export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  const { id } = await params;
  const profile = await getPublicProfile(id, { userId: session.userId, role: session.role });
  if (!profile) notFound();
  return <PublicProfileView p={profile} viewerIsMentor={session.role === "mentor"} />;
}
