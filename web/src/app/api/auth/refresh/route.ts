import { NextRequest, NextResponse } from "next/server";

/**
 * BFF: tenta renovar a sessão. Lê o cookie hb_user; se existir, retorna
 * accessToken + user (o access token em si é efêmero; em produção, o refresh
 * token ficaria na API .NET e este BFF chamaria /auth/refresh).
 */
export async function POST(_request: NextRequest) {
  const cookie = _request.cookies.get("hb_at");
  const userCookie = _request.cookies.get("hb_user");

  if (!cookie?.value || !userCookie?.value) {
    return NextResponse.json({ error: "no_session" }, { status: 401 });
  }

  try {
    const user = JSON.parse(userCookie.value);
    return NextResponse.json({ accessToken: cookie.value, user });
  } catch {
    return NextResponse.json({ error: "invalid_session" }, { status: 401 });
  }
}