import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5295";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("hb_rt")?.value;

  if (refreshToken) {
    try {
      await fetch(`${API_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Falha ao revogar na API não impede a limpeza dos cookies locais.
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete("hb_at");
  response.cookies.delete("hb_rt");
  response.cookies.delete("hb_user");
  return response;
}
