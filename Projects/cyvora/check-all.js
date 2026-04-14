import { createAdminClient } from "./lib/supabase/admin.js";

async function checkSystem() {
  const admin = createAdminClient();
  
  console.log("--- Phone Assignments ---");
  const { data: assignments, error: err1 } = await admin
    .from("retell_phone_assignments")
    .select("*");
  
  if (err1) console.error("Error assignments:", err1);
  else console.log(JSON.stringify(assignments, null, 2));

  console.log("\n--- Company Config ---");
  const { data: companies, error: err2 } = await admin
    .from("companies")
    .select("id, name, retell_agent_id, calcom_api_key, calcom_event_type_id");
    
  if (err2) console.error("Error companies:", err2);
  else console.log(JSON.stringify(companies, null, 2));
}

checkSystem();
