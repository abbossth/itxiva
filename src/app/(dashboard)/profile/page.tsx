import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { ProfileView } from "@/components/profile/profile-view";
import { MyProfileView } from "@/components/profile/my-profile-view";
import { getMyProfile } from "@/actions/student-profile.actions";
import { getTelegramStatus } from "@/actions/telegram.actions";
import { getMyCharacter } from "@/actions/character.actions";
import { cleanAbout, cleanPrivacy } from "@/lib/profile-privacy";
import mongoose from "mongoose";
import { Follow } from "@/lib/db/models/follow.model";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";

export const metadata = {
  title: "Mening profilim — ITXiva",
};

export default async function ProfilePage() {
  const session = await requireAuth();
  await connectToDatabase();

  const [user, telegram] = await Promise.all([
    User.findById(session.userId).select("fullName login celebrationsEnabled profilePrivacy about photoKey").lean(),
    getTelegramStatus(),
  ]);
  const fullName = user?.fullName || session.fullName;
  const login = user?.login || session.login;
  const celebrationsEnabled = user?.celebrationsEnabled !== false;

  if (session.role === "student") {
    const me = new mongoose.Types.ObjectId(session.userId);
    const [data, character, followers, following] = await Promise.all([
      getMyProfile(),
      getMyCharacter().catch(() => null),
      Follow.countDocuments({ followeeId: me }),
      Follow.countDocuments({ followerId: me }),
    ]);
    if (!data) notFound();
    return (
      <MyProfileView
        data={data}
        userId={session.userId}
        fullName={fullName}
        login={login}
        telegram={telegram}
        celebrationsEnabled={celebrationsEnabled}
        character={character}
        privacy={cleanPrivacy(user?.profilePrivacy)}
        about={cleanAbout(user?.about)}
        follows={{ followers, following }}
      />
    );
  }

  const me = new mongoose.Types.ObjectId(session.userId);
  const [character, followers, following, photoUrl] = await Promise.all([
    getMyCharacter().catch(() => null),
    Follow.countDocuments({ followeeId: me }),
    Follow.countDocuments({ followerId: me }),
    user?.photoKey ? getDownloadPresignedUrl({ key: user.photoKey }).catch(() => null) : null,
  ]);
  return (
    <ProfileView
      telegram={telegram}
      celebrationsEnabled={celebrationsEnabled}
      user={{ id: session.userId, fullName, login, photoUrl }}
      character={character}
      privacy={cleanPrivacy(user?.profilePrivacy)}
      about={cleanAbout(user?.about)}
      follows={{ followers, following }}
    />
  );
}
