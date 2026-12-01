
(() => {
    const config = {
        url: "https://jashzxtthskrwshghvhi.supabase.co",
        publishableKey: "YOUR_PUBLISHABLE_KEY"
    };

    window.NEPTUNE_SUPABASE = config;

    if (!window.supabase?.createClient) {
        console.error("Neptune View: Supabase library failed to load.");
        return;
    }

    window.neptuneSupabase = window.supabase.createClient(
        config.url,
        config.publishableKey
    );

    console.log("Neptune View: Supabase initialized successfully.");
})();
