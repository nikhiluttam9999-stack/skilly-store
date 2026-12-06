import { NextResponse } from "next/server";
import {
  CRED_VAULT_COOKIE_NAME,
  getSessionUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { isEmailProviderConfigured } from "@/lib/mailer";
import { deleteUserAccount } from "@/lib/user-store";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    emailProviderConfigured: isEmailProviderConfigured(),
  });
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  await deleteUserAccount(user.email);
  const res = NextResponse.json({ deleted: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(CRED_VAULT_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
