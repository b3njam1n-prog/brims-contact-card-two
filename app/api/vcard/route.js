import { getSite } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await getSite();
  const website =
    (site.links || []).find((l) => l.url && /website|web ?site|official/i.test(l.label))?.url || site.website || "";
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${site.name}`,
    `ORG:${site.name}`,
    `TEL;TYPE=WORK,VOICE:${site.phoneE164}`,
    `EMAIL;TYPE=WORK:${site.email}`,
    `URL:${website}`,
    `ADR;TYPE=WORK:;;${site.address.replaceAll(",", "\\,")};;;;`,
    "NOTE:Heritage preservation, exhibitions, education and vintage props.",
    `REV:${new Date().toISOString()}`,
    "END:VCARD"
  ].join("\r\n");

  return new Response(vcard, {
    headers: {
      "Content-Type": "text/vcard;charset=utf-8",
      "Content-Disposition": 'attachment; filename="BRIMS-Heritage-Resource-Centre.vcf"',
      "Cache-Control": "no-store"
    }
  });
}
