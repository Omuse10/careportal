import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('NOTIFY_FROM_EMAIL') ?? 'Care Portal <onboarding@resend.dev>';

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify the caller is authenticated
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const senderId = userData.user.id;

    const body = await req.json();
    const childName: string | undefined = body.childName;
    const kind: string | undefined = body.kind;
    const details: string = typeof body.details === 'string' ? body.details : '';
    if (!childName || !kind) {
      return new Response(JSON.stringify({ error: 'Missing childName or kind' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Look up the sender's name from the professionals directory
    const { data: senderProf } = await supabaseAdmin
      .from('professionals')
      .select('full_name')
      .eq('id', senderId)
      .maybeSingle();
    const senderName = senderProf?.full_name ?? 'A care team member';

    // Find the coordinator(s) to notify
    const { data: admins } = await supabaseAdmin
      .from('professionals')
      .select('id, email, full_name')
      .eq('is_admin', true)
      .eq('is_active', true)
      .is('removed_at', null);
    if (!admins || admins.length === 0) {
      return new Response(JSON.stringify({ success: true, skipped: 'no_coordinator' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Skip sending if the sender IS the coordinator (no self-notifications)
    const recipients = admins.filter((a) => a.id !== senderId && a.email);
    if (recipients.length === 0) {
      return new Response(JSON.stringify({ success: true, skipped: 'self' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const subjectByKind: Record<string, string> = {
      join_request: `Care team join request — ${childName}`,
      appointment_request: `Appointment request — ${childName}`,
      support_request: `Specialist support request — ${childName}`,
    };
    const subject = subjectByKind[kind] ?? `Portal notification — ${childName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #0d9488; margin-bottom: 8px;">Care Portal Notification</h2>
        <p style="color: #1c1917; font-size: 15px; line-height: 1.5;">
          <strong>${senderName}</strong> ${details}
        </p>
        <p style="color: #57534e; font-size: 13px;">
          Sign in to the portal to review and respond.
        </p>
      </div>
    `;

    // Without an email provider configured, acknowledge without sending so the
    // caller's flow is unaffected. In-app data is always the source of truth.
    if (!resendApiKey) {
      return new Response(JSON.stringify({ success: true, skipped: 'email_provider_not_configured' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sendResults = await Promise.all(
      recipients.map(async (admin) => {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [admin.email],
            subject,
            html,
          }),
        });
        if (!response.ok) {
          const errText = await response.text();
          return { email: admin.email, error: `Email provider returned ${response.status}` };
        }
        return { email: admin.email, error: null };
      })
    );

    return new Response(JSON.stringify({ success: true, results: sendResults }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
