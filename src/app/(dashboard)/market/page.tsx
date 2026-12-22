import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/guards";
import { getGiftMarketAction } from "@/actions/gift-market.actions";
import { GiftMarketView } from "@/components/gifts/gift-market-view";

export const metadata = {
  title: "Sovg'a bozori — ITXiva",
};

export default async function MarketPage() {
  await requireAuth();
  const r = await getGiftMarketAction();
  if (!r.success) notFound();
  return <GiftMarketView data={r.data} />;
}
