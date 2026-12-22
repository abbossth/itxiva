import { describe, expect, it } from "vitest";
import { accountLinksFor } from "@/components/layout/nav-links";

// Hisob menyusi: o'quvchida profil, personaj, sozlamalar — har biri profil sahifasining aniq tabiga olib boradi
describe("Hisob menyusi bandlari", () => {
  it("o'quvchi: profil, personaj, sozlamalar — ?tab= bilan", () => {
    const links = accountLinksFor("student");
    expect(links.map((l) => [l.label, l.href, l.tab])).toEqual([
      ["Mening profilim", "/profile?tab=profile", "profile"],
      ["Personajim", "/profile?tab=character", "character"],
      ["Sozlamalar", "/profile?tab=settings", "settings"],
    ]);
    expect(links.find((l) => l.tab === "settings")?.keywords).toContain("parol");
  });

  it("ustoz: profil, personaj, profil sozlamalari, platforma, Telegram guruhlari, amallar tarixi", () => {
    expect(accountLinksFor("mentor").map((l) => l.href)).toEqual([
      "/profile?tab=profile",
      "/profile?tab=character",
      "/profile?tab=settings",
      "/mentor/settings",
      "/mentor/settings?tab=telegram",
      "/mentor/audit",
    ]);
  });
});
