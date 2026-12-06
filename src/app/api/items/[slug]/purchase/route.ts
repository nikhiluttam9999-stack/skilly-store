import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Direct paid checkout is disabled pending Merchant-of-Record (Stripe Connect / Polar) onboarding. All listed extensions are currently free.",
    },
    { status: 403 }
  );
}
