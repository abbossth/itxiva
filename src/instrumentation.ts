// Server ishga tushganda bir marta (Next.js instrumentation). Faqat Node.js muhitida — jonli o'yin yurituvchisi.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./instrumentation-node");
}
