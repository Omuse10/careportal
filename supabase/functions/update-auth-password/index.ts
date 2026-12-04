import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Not authenticated. Please sign in again." });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, clientOptions);
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await adminClient.auth.getUser(token);
    if (userError || !userData.user || !userData.user.email) {
      return json({ error: "Not authenticated. Please sign in again." });
    }

    const body = await req.json();
    const currentPassword = body?.currentPassword;
    const newPassword = body?.newPassword;
    if (typeof currentPassword !== "string" || !currentPassword) {
      return json({ error: "Please enter your current password." });
    }
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return json({ error: "Password must be at least 6 characters long." });
    }
    if (newPassword === currentPassword) {
      return json({ error: "New password must be different from your current password." });
    }

    // Confirm the caller knows the current password before changing it
    const verifyClient = createClient(supabaseUrl, anonKey, clientOptions);
    const { error: verifyError } = await verifyClient.auth.signInWithPassword({
      email: userData.user.email,
      password: currentPassword,
    });
    if (verifyError) {
      return json({ error: "Current password is incorrect." });
    }

    // Admin API avoids the reauthentication/nonce requirement of auth.updateUser
    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      userData.user.id,
      { password: newPassword }
    );
    if (updateError) {
      console.error("updateUserById error:", updateError.message);
      return json({ error: `Could not update password: ${updateError.message}` });
    }

    // Changing the password signs out every session, including the caller's,
    // so return the email the client needs to sign back in.
    return json({ success: true, email: userData.user.email });
  } catch (err) {
    console.error("update-auth-password error:", err);
    return json({ error: "Something went wrong. Please try again." });
  }
});
