(function () {
  var cfg = window.CAMPUSPAY_CONFIG;
  if (!cfg) { console.error("Missing CAMPUSPAY_CONFIG"); return; }
  if (!cfg.SUPABASE_URL) { console.error("Missing SUPABASE_URL"); return; }
  if (!cfg.SUPABASE_ANON_KEY) { console.error("Missing SUPABASE_ANON_KEY"); return; }
  if (!window.supabase) { console.error("Supabase SDK not loaded"); return; }
  window.campuspaySupabase = window.supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_ANON_KEY,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
  );
})();
