
/*
 * NEPTUNE VIEW
 * Supabase connection configuration
 *
 * Only the project URL and publishable key
 * belong in this public frontend file.
 */

window.NEPTUNE_SUPABASE = {
    url: "https://jashzxtthskrwshghvhi.supabase.co",
    publishableKey: "sb_publishable_sROGQheDQYjtYLrNy_QDAA_S0tMYyhN"
};

if (
    !window.supabase ||
    !window.supabase.createClient
) {
    console.error(
        "Neptune View: Supabase library could not be loaded."
    );
} else {
    window.neptuneSupabase = window.supabase.createClient(
        window.NEPTUNE_SUPABASE.url,
        window.NEPTUNE_SUPABASE.publishableKey
    );

    console.log(
        "Neptune View: Supabase client initialized."
    );
}
