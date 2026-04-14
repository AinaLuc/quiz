import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // This is our user ID
  const error = searchParams.get("error");

  if (error) {
    console.error("Cal.com OAuth Error:", error);
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?setupError=${encodeURIComponent(error)}`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?setupError=missing_auth_code`);
  }

  const clientId = process.env.CALCOM_CLIENT_ID;
  const clientSecret = process.env.CALCOM_CLIENT_SECRET;
  const redirectUri = process.env.CALCOM_REDIRECT_URI;

  try {
    const response = await fetch("https://api.cal.com/v2/auth/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(`Failed to exchange code for token: ${errorBody.message || response.statusText}`);
    }

    const tokens = await response.json();
    const accessToken = tokens.access_token || tokens.data?.access_token;
    const refreshToken = tokens.refresh_token || tokens.data?.refresh_token;

    if (!accessToken) {
      throw new Error("No access token received from Cal.com");
    }

    const admin = createAdminClient();
    
    // Find the company ID for this user ID (state)
    const { data: profile } = await admin
      .from("profiles")
      .select("company_id")
      .eq("id", state)
      .single();

    if (!profile?.company_id) {
      throw new Error("Company not found for authenticated user");
    }

    // Save tokens in the company record
    // Note: We use the access token as the calcom_api_key for now.
    // In a production environment, we'd also store the refresh_token and expiry.
    const { error: updateError } = await admin
      .from("companies")
      .update({
        calcom_api_key: accessToken,
        // If we have a refresh_token column, we'd save it there too.
      })
      .eq("id", profile.company_id);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?setup=calcom_updated`);
  } catch (error) {
    console.error("Cal.com Auth Error:", error);
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?setupError=${encodeURIComponent(error.message)}`);
  }
}
