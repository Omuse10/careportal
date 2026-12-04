import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PASSWORD = "careportal2026";
const ADMIN_EMAIL = "snaida@careportal.demo";

interface DemoUser {
  email: string;
  fullName: string;
  role: string;
  qualifications: string;
  specialty: string[];
  experience: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  teamChildren: string[];
}

const demoUsers: DemoUser[] = [
  {
    email: "snaida@careportal.demo",
    fullName: "Snaida Mendoza",
    role: "Special Needs Teacher",
    qualifications: "M.Ed. Special Education, B.A. Child Development",
    specialty: ["Autism Spectrum", "Developmental Delays", "Sensory Processing"],
    experience: "12 years supporting children with diverse developmental needs",
    bio: "Snaida is a dedicated special needs teacher who creates individualised learning plans that celebrate each child's unique abilities. She coordinates care teams and ensures every professional is aligned with the child's goals.",
    avatarColor: "bg-teal-500",
    avatarInitials: "SM",
    teamChildren: [
      "c1000000-0000-0000-0000-000000000001",
      "c1000000-0000-0000-0000-000000000002",
      "c1000000-0000-0000-0000-000000000003",
      "c1000000-0000-0000-0000-000000000004",
    ],
  },
  {
    email: "amara@careportal.demo",
    fullName: "Dr. Amara Okafor",
    role: "Occupational Therapist",
    qualifications: "Dr. OT, University of Cape Town",
    specialty: ["Sensory Integration", "Fine Motor Skills", "Self-Care Routines"],
    experience: "9 years in paediatric occupational therapy",
    bio: "Amara helps children build independence in daily activities through play-based therapy. She specialises in sensory integration and motor skill development.",
    avatarColor: "bg-amber-500",
    avatarInitials: "AO",
    teamChildren: [
      "c1000000-0000-0000-0000-000000000001",
      "c1000000-0000-0000-0000-000000000003",
      "c1000000-0000-0000-0000-000000000004",
    ],
  },
  {
    email: "liam@careportal.demo",
    fullName: "Liam Donnelly",
    role: "Speech Therapist",
    qualifications: "M.Sc. Speech & Language Pathology",
    specialty: ["Expressive Language", "AAC Systems", "Social Communication"],
    experience: "7 years working with neurodivergent children",
    bio: "Liam supports children in finding their voice—whether through spoken language or augmentative communication. He works closely with families to build communication confidence.",
    avatarColor: "bg-sky-500",
    avatarInitials: "LD",
    teamChildren: [
      "c1000000-0000-0000-0000-000000000001",
      "c1000000-0000-0000-0000-000000000002",
      "c1000000-0000-0000-0000-000000000003",
    ],
  },
  {
    email: "priya@careportal.demo",
    fullName: "Priya Raman",
    role: "Physiotherapist",
    qualifications: "DPT, Physiotherapy",
    specialty: ["Gross Motor Development", "Mobility", "Postural Control"],
    experience: "8 years in paediatric physiotherapy",
    bio: "Priya helps children build strength, balance, and coordination. She designs fun movement programmes that make therapy feel like play.",
    avatarColor: "bg-rose-400",
    avatarInitials: "PR",
    teamChildren: ["c1000000-0000-0000-0000-000000000002"],
  },
  {
    email: "marcus@careportal.demo",
    fullName: "Dr. Marcus Hale",
    role: "Pediatrician",
    qualifications: "MD Pediatrics, FRCPCH",
    specialty: ["Neurodevelopmental Disorders", "Growth & Development", "Medical Coordination"],
    experience: "15 years in developmental paediatrics",
    bio: "Marcus provides medical oversight for the children's care teams, coordinating diagnoses, referrals, and medical management.",
    avatarColor: "bg-indigo-400",
    avatarInitials: "MH",
    teamChildren: ["c1000000-0000-0000-0000-000000000002"],
  },
  {
    email: "elena@careportal.demo",
    fullName: "Dr. Elena Vasquez",
    role: "Child Psychologist",
    qualifications: "Ph.D. Clinical Child Psychology",
    specialty: ["Behavioural Support", "Anxiety & Regulation", "Family Therapy"],
    experience: "10 years supporting children and families",
    bio: "Elena provides behavioural and emotional support, helping children regulate emotions and families navigate challenges together.",
    avatarColor: "bg-violet-400",
    avatarInitials: "EV",
    teamChildren: [
      "c1000000-0000-0000-0000-000000000003",
      "c1000000-0000-0000-0000-000000000004",
    ],
  },
  {
    email: "jonas@careportal.demo",
    fullName: "Jonas Berg",
    role: "Music Therapist",
    qualifications: "M.A. Music Therapy, Registered MT",
    specialty: ["Emotional Expression", "Social Engagement", "Sensory Regulation"],
    experience: "5 years in music therapy",
    bio: "Jonas uses music as a bridge for connection, helping children express emotions and build social skills through rhythm and melody.",
    avatarColor: "bg-emerald-400",
    avatarInitials: "JB",
    teamChildren: ["c1000000-0000-0000-0000-000000000001"],
  },
];

const childId = {
  maya: "c1000000-0000-0000-0000-000000000001",
  leo: "c1000000-0000-0000-0000-000000000002",
  sophie: "c1000000-0000-0000-0000-000000000003",
  arjun: "c1000000-0000-0000-0000-000000000004",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const results: Array<Record<string, string>> = [];
    const emailToId = new Map<string, string>();

    // Step 1: Create auth users via admin API
    for (const demo of demoUsers) {
      const { data, error } = await admin.auth.admin.createUser({
        email: demo.email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: demo.fullName },
      });

      if (error) {
        results.push({ email: demo.email, status: "error", error: error.message });
        continue;
      }

      const newId = data.user.id;
      emailToId.set(demo.email, newId);

      // Insert professional profile
      const { error: profError } = await admin.from("professionals").upsert({
        id: newId,
        full_name: demo.fullName,
        email: demo.email,
        role: demo.role,
        qualifications: demo.qualifications,
        specialty: demo.specialty,
        experience: demo.experience,
        bio: demo.bio,
        avatar_color: demo.avatarColor,
        avatar_initials: demo.avatarInitials,
        is_admin: demo.email === ADMIN_EMAIL,
        is_demo: true,
      });

      if (profError) {
        results.push({ email: demo.email, status: "profile_error", error: profError.message, newId });
        continue;
      }

      // Insert child_team memberships
      for (const cid of demo.teamChildren) {
        await admin.from("child_team").upsert(
          { child_id: cid, professional_id: newId },
          { onConflict: "child_id,professional_id" }
        );
      }

      results.push({ email: demo.email, status: "created", newId });
    }

    // Grant admin even if Snaida's account already existed and was skipped above.
    // Match on her auth user id, not professionals.email, which users can edit.
    let snaidaAuthId = emailToId.get(ADMIN_EMAIL);
    if (!snaidaAuthId) {
      const { data: userList } = await admin.auth.admin.listUsers({ perPage: 1000 });
      snaidaAuthId = userList?.users.find((u) => u.email === ADMIN_EMAIL)?.id;
    }
    const { error: adminError } = snaidaAuthId
      ? await admin.from("professionals").update({ is_admin: true }).eq("id", snaidaAuthId)
      : { error: { message: "Admin auth user not found" } };
    if (adminError) {
      results.push({ email: ADMIN_EMAIL, status: "admin_error", error: adminError.message });
    }

    const snaida = emailToId.get(ADMIN_EMAIL)!;
    const amara = emailToId.get("amara@careportal.demo")!;
    const liam = emailToId.get("liam@careportal.demo")!;
    const priya = emailToId.get("priya@careportal.demo")!;
    const marcus = emailToId.get("marcus@careportal.demo")!;
    const elena = emailToId.get("elena@careportal.demo")!;
    const jonas = emailToId.get("jonas@careportal.demo")!;

    // Step 2: Re-seed notes
    const notes = [
      { child_id: childId.maya, professional_id: snaida, date: "2026-09-15", observations: "Maya had an excellent session today. She engaged with the visual schedule independently for the first time, completing 4 out of 5 activities without prompting. Her sensory breaks are becoming more self-initiated.", activities_provided: "Visual schedule practice, sensory break routine, fine motor sorting activity", recommendations: "Continue using the visual schedule at home. Encourage Maya to request sensory breaks using the break card.", next_steps: "Introduce a more complex 6-step schedule next week. Share the break card protocol with parents." },
      { child_id: childId.maya, professional_id: amara, date: "2026-09-20", observations: "Maya showed improved tolerance for tactile activities today. She participated in the sensory bin for 8 minutes (up from 3 last session). Fine motor pegboard task completed with minimal assistance.", activities_provided: "Sensory bin exploration, pegboard fine motor task, bilateral coordination game", recommendations: "Increase sensory bin time gradually. Introduce textured materials at home for short periods.", next_steps: "Add playdough with hidden objects next session. Progress to 10-minute sensory bin goal." },
      { child_id: childId.maya, professional_id: liam, date: "2026-09-22", observations: "Maya used 3-word combinations spontaneously twice today ('want more juice', 'go outside please'). Her imitation of new words has improved significantly. AAC device use remains inconsistent.", activities_provided: "Joint attention activity, object labelling, AAC modelling with preferred items", recommendations: "Model AAC device consistently across all settings. Encourage parents to use 3-word expansions.", next_steps: "Introduce choice-making with AAC during snack time. Target 5 spontaneous 3-word phrases." },
      { child_id: childId.maya, professional_id: jonas, date: "2026-09-25", observations: "Maya responded positively to rhythm-based activities today. She maintained eye contact during 'clap-along' for 2 minutes. Used the drum independently to express excitement.", activities_provided: "Rhythm clapping, drum play, musical emotion matching", recommendations: "Use rhythm activities as a transition tool between tasks. Share simple rhythm games with family.", next_steps: "Introduce melody matching. Explore drum as emotional expression tool across sessions." },
      { child_id: childId.leo, professional_id: snaida, date: "2026-09-14", observations: "Leo was energetic today. He responded well to the movement-based learning approach. Letter recognition for L, E, O was consistent. Needs support staying on task for more than 5 minutes.", activities_provided: "Movement-based letter recognition, obstacle course learning, counting with physical objects", recommendations: "Incorporate movement breaks every 5 minutes. Use physical activities to teach academic concepts.", next_steps: "Introduce numbers 1-5 with movement. Coordinate with Priya on gross motor activities that reinforce learning." },
      { child_id: childId.leo, professional_id: priya, date: "2026-09-18", observations: "Leo's balance has improved on the stability board (15 seconds independently). He enjoyed the animal walk circuit and completed 3 rounds. Core strength exercises need ongoing work.", activities_provided: "Stability board balance, animal walk circuit, core strength activities on the therapy ball", recommendations: "Practice animal walks at home for 10 minutes daily. Continue therapy ball exercises.", next_steps: "Progress to single-leg standing. Introduce jumping activities next session." },
      { child_id: childId.leo, professional_id: marcus, date: "2026-09-10", observations: "Developmental checkup completed. Leo's growth parameters are within normal range. Motor milestones are slightly delayed but showing steady progress. No medical concerns at this time.", activities_provided: "Developmental assessment, growth measurement, coordination with care team", recommendations: "Continue physiotherapy. Monitor motor development at 3-month intervals. Maintain movement-based learning approach.", next_steps: "Follow-up in 3 months. Coordinate with Priya on gross motor goals." },
      { child_id: childId.sophie, professional_id: snaida, date: "2026-09-16", observations: "Sophie had a calm and focused session. She completed the emotion cards sorting activity independently and correctly identified 5 out of 6 emotions. Her reading comprehension continues to be a strength.", activities_provided: "Emotion card sorting, reading comprehension passage, journal writing prompt", recommendations: "Use emotion cards daily at school. Encourage journal writing at home to support emotional expression.", next_steps: "Introduce coping strategy cards. Coordinate with Elena on emotional regulation techniques." },
      { child_id: childId.sophie, professional_id: elena, date: "2026-09-19", observations: "Sophie articulated her feelings about playground dynamics well today. She identified feeling 'left out' and discussed two strategies to join play. Anxiety symptoms were minimal this session.", activities_provided: "Feelings discussion, role-play playground scenarios, coping strategy introduction", recommendations: "Practice role-play scenarios at home. Share the two strategies with Snaida for school reinforcement.", next_steps: "Introduce deep breathing technique. Monitor playground interactions with teacher feedback." },
    ];

    for (const note of notes) {
      await admin.from("notes").insert(note);
    }

    // Step 3: Re-seed resources
    const resources = [
      { child_id: childId.maya, title: "Visual Schedule Template - Daily Routine", type: "Worksheet", description: "A customisable visual schedule with picture cards for morning, afternoon, and evening routines. Designed for Maya's developmental level.", uploaded_by: snaida, uploaded_date: "2026-09-16" },
      { child_id: childId.maya, title: "Sensory Break Cards", type: "Worksheet", description: " printable cards showing different sensory break activities. Maya can use these to self-advocate when she needs a break.", uploaded_by: amara, uploaded_date: "2026-09-21" },
      { child_id: childId.maya, title: "AAC Core Vocabulary Board", type: "Document", description: "Core vocabulary communication board aligned with Maya's current language level. Includes high-frequency words for daily communication.", uploaded_by: liam, uploaded_date: "2026-09-23" },
      { child_id: childId.leo, title: "Movement-Based Letter Recognition Guide", type: "Educational", description: "Activity guide for teaching letter recognition through physical movement. Includes activity cards for each letter.", uploaded_by: snaida, uploaded_date: "2026-09-15" },
      { child_id: childId.leo, title: "Animal Walk Exercise Cards", type: "Therapy Exercise", description: "Fun animal-themed exercise cards for gross motor development. Includes bear crawl, crab walk, frog jump, and snake slither.", uploaded_by: priya, uploaded_date: "2026-09-19" },
      { child_id: childId.sophie, title: "Emotion Cards - Interactive Set", type: "Worksheet", description: "A set of 12 emotion cards with facial expressions and scenario descriptions. Designed to support Sophie's emotional literacy development.", uploaded_by: snaida, uploaded_date: "2026-09-17" },
      { child_id: childId.sophie, title: "Coping Strategies for Playground Anxiety", type: "Document", description: "A child-friendly guide with visual strategies for joining playground play. Includes step-by-step social scripts.", uploaded_by: elena, uploaded_date: "2026-09-20" },
      { child_id: childId.sophie, title: "Deep Breathing Exercise - Star Breathing", type: "Therapy Exercise", description: "A visual guide to star breathing technique for anxiety reduction. Trace the star while breathing in and out.", uploaded_by: elena, uploaded_date: "2026-09-20" },
      { child_id: childId.arjun, title: "Sensory-Friendly Transition Songs", type: "Video", description: "A collection of short transition songs to help Arjun move between activities. Music-based transitions reduce anxiety.", uploaded_by: jonas, uploaded_date: "2026-09-24" },
      { child_id: childId.arjun, title: "Fine Motor Skills Activity Pack", type: "Worksheet", description: "A pack of 10 fine motor activities graded from simple to complex. Includes threading, pegging, and sorting activities.", uploaded_by: amara, uploaded_date: "2026-09-22" },
    ];

    for (const res of resources) {
      await admin.from("resources").insert(res);
    }

    // Step 4: Re-seed chat messages
    const chats = [
      { child_id: childId.maya, sender_id: snaida, text: "Maya had a wonderful day today! She used her visual schedule independently. Great progress with self-regulation.", timestamp: "2026-09-15T14:30:00Z" },
      { child_id: childId.maya, sender_id: amara, text: "That's fantastic! I noticed improved sensory tolerance too. Let's coordinate on the break card protocol.", timestamp: "2026-09-15T15:45:00Z" },
      { child_id: childId.maya, sender_id: liam, text: "I'll model the AAC device during our session tomorrow. Has she been using it in class?", timestamp: "2026-09-16T09:20:00Z" },
      { child_id: childId.maya, sender_id: snaida, text: "She's been using it during snack time! I'll share a video of her using it today.", timestamp: "2026-09-16T11:00:00Z" },
      { child_id: childId.maya, sender_id: jonas, text: "The rhythm activities are really helping her transitions. I shared a resource with transition songs you can use.", timestamp: "2026-09-25T13:15:00Z", resource_title: "Sensory-Friendly Transition Songs" },
      { child_id: childId.leo, sender_id: snaida, text: "Leo's energy is great for movement-based learning. Priya, can we align our gross motor activities?", timestamp: "2026-09-14T15:00:00Z" },
      { child_id: childId.leo, sender_id: priya, text: "Absolutely! I'll share the animal walk cards and we can reinforce letters during the circuit.", timestamp: "2026-09-14T16:30:00Z" },
      { child_id: childId.sophie, sender_id: elena, text: "Sophie did well with the playground role-play today. Snaida, could you reinforce the two joining strategies at school?", timestamp: "2026-09-19T14:00:00Z" },
    ];

    for (const chat of chats) {
      await admin.from("chat_messages").insert(chat);
    }

    // Step 5: Re-seed private messages
    const pms = [
      { sender_id: snaida, recipient_id: elena, text: "Hi Elena, I wanted to discuss Sophie's playground anxiety. She mentioned feeling left out again yesterday.", timestamp: "2026-09-20T08:30:00Z" },
      { sender_id: elena, recipient_id: snaida, text: "Thanks for letting me know. We worked on two strategies in our session. I'll share the resource I created so you can reinforce them.", timestamp: "2026-09-20T09:15:00Z" },
    ];

    for (const pm of pms) {
      await admin.from("private_messages").insert(pm);
    }

    // Step 6: Re-seed support requests
    await admin.from("support_requests").insert({
      child_id: childId.arjun,
      requested_by: snaida,
      specialist_type: "Music Therapist",
      target_professional_id: jonas,
      is_general_request: false,
      reason: "Arjun responds well to music but needs support with transitions and emotional expression. Requesting Jonas to join Arjun's care team.",
    });

    // Step 7: Re-seed appointments
    const appts = [
      { child_id: childId.maya, professional_id: snaida, proposed_date: "2026-10-02", proposed_time: "10:00", purpose: "Monthly progress review and goal adjustment", status: "Confirmed" },
      { child_id: childId.leo, professional_id: priya, proposed_date: "2026-10-03", proposed_time: "14:00", purpose: "Gross motor assessment and home programme review", status: "Confirmed" },
      { child_id: childId.sophie, professional_id: elena, proposed_date: "2026-10-05", proposed_time: "11:00", purpose: "Anxiety coping strategies session", status: "Pending" },
    ];

    for (const apt of appts) {
      await admin.from("appointments").insert(apt);
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});