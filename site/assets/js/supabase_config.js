
/* Neptune View — Supabase Configuration */

(() => {
    const config = {
        url: "https://jashzxtthskrwshghvhi.supabase.co",
        publishableKey: "sb_publishable_sROGQheDQYjtYLrNy_QDAA_S0tMYyhN"
    };

    window.NEPTUNE_SUPABASE = config;

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        console.error(
            "Neptune View: Supabase library failed to load. Check the CDN script."
        );
        return;
    }

    if (
        config.url.startsWith("YOUR_") ||
        config.publishableKey.startsWith("YOUR_")
    ) {
        console.error(
            "Neptune View: Add your Supabase project URL and publishable key."
        );
        return;
    }

    try {
        window.neptuneSupabase = window.supabase.createClient(
            config.url,
            config.publishableKey
        );

        console.log("Neptune View: Supabase initialized successfully.");
    } catch (error) {
        console.error(
            "Neptune View: Supabase initialization failed:",
            error
        );
    }
})();
