// Verified rosette (Instagram-like scalloped badge with a check). Pure geometry, shared by SVG and canvas.
// viewBox 0 0 24 24.

function rosette(bumps = 8, r0 = 9.6, amp = 1.7, steps = 160): string {
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2 - Math.PI / 2;
    // |cos| gives rounded scallops with soft inner notches
    const r = r0 + amp * Math.abs(Math.cos((a + Math.PI / 2) * (bumps / 2)));
    pts.push(`${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

export const VERIFIED_PATH = rosette();
export const VERIFIED_CHECK = "M7.6 12.4l2.9 2.9 5.9-6.1";
