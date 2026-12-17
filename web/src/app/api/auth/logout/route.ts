import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("hb_at");
  response.cookies.delete("hb_user");
  return response;
}