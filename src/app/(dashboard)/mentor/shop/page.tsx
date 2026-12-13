import { requireMentorPage } from "@/lib/auth/guards";
import { getProducts } from "@/actions/shop.actions";
import { ProductsManager } from "@/components/shop/products-manager";
import { PremiumPriceCard } from "@/components/shop/premium-price-card";
import { getAppSettings } from "@/lib/settings";

export const metadata = {
  title: "Do'kon mahsulotlari — ITXiva",
};

export default async function MentorShopPage() {
  await requireMentorPage();
  const [products, settings] = await Promise.all([getProducts(), getAppSettings()]);
  return <ProductsManager initialProducts={products} extra={<PremiumPriceCard price={settings.premiumPrice} />} />;
}
