import { NextRequest, NextResponse } from "next/server";

/**
 * BFF: recebe accessToken + user do cliente e grava cookie httpOnly com a sessão.
 * O refresh token real fica na API .NET; aqui guardamos apenas o necessário para
 * o cliente restaurar o usuário. Em produção, o ideal é que a API .NET grave o
 * cookie diretamente via Set-Cookie; este BFF é uma ponte para o MVP.
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { accessToken, user } = body as { accessToken: string; user: unknown };

  const response = NextResponse.json({ ok: true });
  response.cookies.set("hb_at", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });
  response.cookies.set("hb_user", JSON.stringify(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}