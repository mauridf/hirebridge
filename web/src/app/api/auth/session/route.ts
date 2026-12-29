import { NextRequest, NextResponse } from "next/server";

/**
 * BFF: recebe accessToken + refreshToken + user do cliente e grava cookies
 * httpOnly. O refresh token é usado apenas no servidor (rota /api/auth/refresh)
 * para renovar a sessão junto à API .NET.
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { accessToken, refreshToken, user } = body as {
    accessToken: string;
    refreshToken?: string | null;
    user: unknown;
  };

  const response = NextResponse.json({ ok: true });
  const isProd = process.env.NODE_ENV === "production";

  response.cookies.set("hb_at", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

  if (refreshToken) {
    response.cookies.set("hb_rt", refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  response.cookies.set("hb_user", JSON.stringify(user), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
