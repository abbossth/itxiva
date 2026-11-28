import { afterEach, describe, expect, it, vi } from "vitest";
import { Document, Packer, Paragraph } from "docx";

// Havolalar va fayllardan mazmun: xavfsizlik (ichki tarmoq yo'q), GitHub, Google Docs, sayt, Word/zip/PDF
vi.mock("node:dns/promises", () => ({
  lookup: async (host: string) => [{ address: host.startsWith("evil") ? "10.0.0.5" : "93.184.216.34", family: 4 }],
}));
const { collectLinkContents, fileToText, safeFetch, readZip, budgetSources } = await import("@/lib/homework-sources");

afterEach(() => vi.unstubAllGlobals());
const res = (body: string, init: { status?: number; type?: string; location?: string } = {}) =>
  new Response(body, { status: init.status ?? 200, headers: { "content-type": init.type ?? "text/plain", ...(init.location ? { location: init.location } : {}) } });

describe("xavfsiz yuklab olish", () => {
  it("localhost, ichki tarmoq va ichki manzilga yo'naltirish bloklanadi", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => res("", { status: 302, location: "http://evil.test/admin" })));
    await expect(safeFetch("http://localhost/")).rejects.toThrow(/ichki/);
    await expect(safeFetch("http://ok.test:3000/")).rejects.toThrow(/port/);
    await expect(safeFetch("http://10.1.2.3/")).rejects.toThrow(/ichki/);
    await expect(safeFetch("https://ok.test/a")).rejects.toThrow(/ichki tarmoq/);
    await expect(safeFetch("ftp://ok.test/a")).rejects.toThrow(/http/);
  });
});

describe("havolalar birma-bir ochiladi", () => {
  it("GitHub repozitoriy: fayllar ro'yxati va asosiy kod; yopiq Google Docs — aniq sabab; oddiy sayt — manba kod", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (u: URL | string) => {
        const url = String(u);
        if (url === "https://api.github.com/repos/ali/loyiha") return res(JSON.stringify({ default_branch: "main" }));
        if (url.startsWith("https://api.github.com/repos/ali/loyiha/git/trees/main"))
          return res(JSON.stringify({ tree: [{ path: "index.html", type: "blob", size: 100 }, { path: "node_modules/x.js", type: "blob", size: 10 }, { path: "style.css", type: "blob", size: 50 }] }));
        if (url === "https://raw.githubusercontent.com/ali/loyiha/main/index.html") return res("<h1>Salom</h1>");
        if (url === "https://raw.githubusercontent.com/ali/loyiha/main/style.css") return res("h1{color:red}");
        if (url.startsWith("https://docs.google.com/document/d/XYZ/export")) return res("", { status: 302, location: "https://accounts.google.com/ServiceLogin" });
        if (url.startsWith("https://accounts.google.com")) return res("<html>login</html>", { type: "text/html" });
        if (url === "https://ali.github.io/sayt/") return res('<html><head><title>Mening saytim</title><link rel="stylesheet" href="s.css"></head><body><h1>Salom</h1><script>x()</script></body></html>', { type: "text/html" });
        if (url === "https://ali.github.io/sayt/s.css") return res("body{margin:0}");
        return res("nf", { status: 404 });
      })
    );
    const out = await collectLinkContents(["https://github.com/ali/loyiha", "https://docs.google.com/document/d/XYZ/edit", "https://ali.github.io/sayt/"]);
    expect(out[0]).toMatchObject({ ok: true, note: expect.stringContaining("2 fayl") });
    expect(out[0].text).toContain("<h1>Salom</h1>");
    expect(out[0].text).not.toContain("node_modules");
    expect(out[1]).toMatchObject({ ok: false, note: expect.stringContaining("ulashish") });
    expect(out[2]).toMatchObject({ ok: true });
    expect(out[2].text).toContain("Mening saytim");
    expect(out[2].text).toContain("body{margin:0}");
  });

  it("umumiy hajm chegaralanadi", () => {
    const big = "x".repeat(20_000);
    const r = budgetSources([1, 2, 3, 4].map((i) => ({ ref: `f${i}`, kind: "file" as const, ok: true, note: "", text: big })));
    expect(r.reduce((a, s) => a + s.text.length, 0)).toBeLessThan(30_000);
    expect(r.at(-1)?.ok).toBe(false);
  });
});

describe("fayldan matn", () => {
  it("kod, Word (docx), zip ichidagi fayllar, oddiy PDF", async () => {
    expect(fileToText(Buffer.from("print('salom')"), "main.py")?.text).toContain("print");
    const docx = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph("Birinchi javob"), new Paragraph("Ikkinchi javob")] }] }));
    expect(fileToText(Buffer.from(docx), "javob.docx")?.text).toBe("Birinchi javob\nIkkinchi javob");
    // docx ham zip: ichidagi yozuvlar ro'yxati
    expect(readZip(Buffer.from(docx)).some((e) => e.name === "word/document.xml")).toBe(true);
    const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Length 44 >>\nstream\nBT /F1 12 Tf 72 712 Td (Salom dunyo, bu mening uyga vazifa boyicha yozgan javobim) Tj ET\nendstream\nendobj\n%%EOF", "latin1");
    expect(fileToText(pdf, "ish.pdf")?.text).toContain("Salom dunyo");
    expect(fileToText(Buffer.from([0x89, 0x50, 0x4e, 0x47]), "rasm.png", "image/png")).toBeNull();
  });
});
