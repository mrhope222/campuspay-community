(function () {
  if (!window.CAMPUSPAY_CONFIG  !window.CAMPUSPAY_CONFIG.SUPABASE_URL  !window.CAMPUSPAY_CONFIG.SUPABASE_ANON_KEY) {
    console.error("CampusPay: configure js/config.js first.");
    return;
  }
  if (!window.supabase || !window.supabase.createClient) {
    console.error("CampusPay: Supabase JS SDK did not load.");
    return;
  }
  window.campuspaySupabase = window.supabase.createClient(
    window.CAMPUSPAY_CONFIG.SUPABASE_URL,
    window.CAMPUSPAY_CONFIG.SUPABASE_ANON_KEY,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
  );
})();
