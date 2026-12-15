import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

// Serves uploaded files only to the owning studio or the project's client.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Not found", { status: 404 });

  const file = await db.file.findFirst({
    where: {
      id,
      project:
        user.role === "STUDIO" ? { studioId: user.studioId } : { clientId: user.clientId ?? "__none__" },
    },
  });
  if (!file) return new NextResponse("Not found", { status: 404 });

  let data: Buffer;
  try {
    data = await readUpload(file.storageKey);
  } catch {
    return new NextResponse("File missing", { status: 410 });
  }

  const download = req.nextUrl.searchParams.has("download");
  const encoded = encodeURIComponent(file.name);
  const headers: Record<string, string> = {
    "Content-Type": file.mimeType,
    "Content-Length": String(data.length),
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encoded}`,
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  };
  // Uploaded SVG/HTML opened directly must never run script in our origin.
  // (PDFs are exempt: browsers refuse to render PDFs in sandboxed documents.)
  if (file.mimeType !== "application/pdf") {
    headers["Content-Security-Policy"] = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
  }
  return new NextResponse(new Uint8Array(data), { headers });
}
