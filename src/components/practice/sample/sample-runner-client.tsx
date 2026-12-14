"use client";

import dynamic from "next/dynamic";

// Qoralama brauzer xotirasidan (localStorage) o'qiladi — server render bilan farq qilmasligi uchun faqat brauzerda chiziladi
export const SampleRunnerClient = dynamic(() => import("./sample-runner").then((m) => m.SampleRunner), {
  ssr: false,
  loading: () => <div className="mx-auto h-64 max-w-3xl animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />,
});
