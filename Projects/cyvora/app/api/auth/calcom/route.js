import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clientId = process.env.CALCOM_CLIENT_ID;
  const redirectUri = process.env.CALCOM_REDIRECT_URI;
  
  if (!clientId || !redirectUri) {
    return NextResponse.json({ error: "Missing Cal.com OAuth configuration" }, { status: 500 });
  }

  // Scopes for reading and booking
  const scopes = "BOOKING_READ BOOKING_WRITE EVENT_TYPE_READ";
  const state = user.id; // Use user ID as state to identify the callback

  const url = `https://app.cal.com/auth/oauth2/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&response_type=code&scope=${encodeURIComponent(scopes)}`;

  return NextResponse.redirect(url);
}
