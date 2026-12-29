import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5295";

/**
 * BFF: renova a sessão usando o refresh token httpOnly (hb_rt) junto à API .NET
 * (POST /api/v1/auth/refresh), rotaciona o refresh token e devolve o novo
 * accessToken + user para o cliente.
 */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("hb_rt")?.value;
  const userCookie = request.cookies.get("hb_user")?.value;

  if (!refreshToken || !userCookie) {
    return NextResponse.json({ error: "no_session" }, { status: 401 });
  }

  try {
    const apiRes = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!apiRes.ok) {
      const response = NextResponse.json({ error: "invalid_session" }, { status: 401 });
      response.cookies.delete("hb_at");
      response.cookies.delete("hb_rt");
      response.cookies.delete("hb_user");
      return response;
    }

    const data = (await apiRes.json()) as {
      accessToken: string;
      expiresIn: number;
      newRefreshToken: string;
    };
    const user = JSON.parse(userCookie);

    const response = NextResponse.json({
      accessToken: data.accessToken,
      user,
    });
    const isProd = process.env.NODE_ENV === "production";

    response.cookies.set("hb_at", data.accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 15,
    });

    if (data.newRefreshToken) {
      response.cookies.set("hb_rt", data.newRefreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch {
    return NextResponse.json({ error: "refresh_failed" }, { status: 401 });
  }
}
