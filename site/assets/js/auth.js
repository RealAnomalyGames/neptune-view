
(() => {
    "use strict";

    const supabase = window.neptuneSupabase;
    const accountButton = document.querySelector(".account-button");

    if (!supabase || !accountButton) {
        console.error("Neptune View: Authentication could not initialize.");
        return;
    }

    let currentUser = null;
    let currentProfile = null;
    let activeView = "login";

    // --------------------------------------------------
    // Create authentication interface
    // --------------------------------------------------

    const overlay = document.createElement("div");
    overlay.className = "auth-overlay";
    overlay.hidden = true;

    overlay.innerHTML = `
        <section class="auth-window" role="dialog"
                 aria-modal="true"
                 aria-labelledby="auth-title">

            <div class="auth-titlebar">
                <span id="auth-title">Neptune View Account</span>
                <button type="button" class="auth-close"
                        aria-label="Close">×</button>
            </div>

            <div class="auth-content">

                <div class="auth-brand">
                    <span class="auth-brand-icon">▶</span>
                    <div>
                        <strong>Neptune View</strong>
                        <small>Your account, your community.</small>
                    </div>
                </div>

                <div class="auth-tabs">
                    <button type="button" data-view="login"
                            class="auth-tab active">
                        Sign In
                    </button>

                    <button type="button" data-view="register"
                            class="auth-tab">
                        Register
                    </button>
                </div>

                <form class="auth-form">

                    <div class="auth-register-fields" hidden>

                        <label for="auth-display-name">
                            Display Name
                        </label>

                        <input id="auth-display-name"
                               type="text"
                               maxlength="60"
                               autocomplete="name"
                               placeholder="Your display name">

                        <label for="auth-username">
                            Username
                        </label>

                        <input id="auth-username"
                               type="text"
                               minlength="3"
                               maxlength="24"
                               autocomplete="username"
                               placeholder="Choose a username">

                        <small class="auth-help">
                            Use 3–24 letters, numbers, or underscores.
                        </small>

                    </div>

                    <label for="auth-email">
                        Email Address
                    </label>

                    <input id="auth-email"
                           type="email"
                           required
                           maxlength="254"
                           autocomplete="email"
                           placeholder="you@example.com">

                    <label for="auth-password">
                        Password
                    </label>

                    <input id="auth-password"
                           type="password"
                           required
                           minlength="8"
                           autocomplete="current-password"
                           placeholder="Enter your password">

                    <div class="auth-confirm-field" hidden>
                        <label for="auth-confirm-password">
                            Confirm Password
                        </label>

                        <input id="auth-confirm-password"
                               type="password"
                               minlength="8"
                               autocomplete="new-password"
                               placeholder="Enter your password again">
                    </div>

                    <p class="auth-status" role="status"
                       aria-live="polite"></p>

                    <button class="auth-submit" type="submit">
                        Sign In
                    </button>

                </form>

                <p class="auth-legal">
                    By using Neptune View, you agree to follow
                    the platform's policies and terms.
                </p>

            </div>
        </section>
    `;

    document.body.appendChild(overlay);

    const authForm = overlay.querySelector(".auth-form");
    const authStatus = overlay.querySelector(".auth-status");
    const authSubmit = overlay.querySelector(".auth-submit");

    const registerFields = overlay.querySelector(
        ".auth-register-fields"
    );

    const confirmField = overlay.querySelector(
        ".auth-confirm-field"
    );

    const displayNameInput = overlay.querySelector(
        "#auth-display-name"
    );

    const usernameInput = overlay.querySelector(
        "#auth-username"
    );

    const emailInput = overlay.querySelector("#auth-email");
    const passwordInput = overlay.querySelector("#auth-password");

    const confirmPasswordInput = overlay.querySelector(
        "#auth-confirm-password"
    );

    // --------------------------------------------------
    // Interface helpers
    // --------------------------------------------------

    function showStatus(message, type = "info") {
        authStatus.textContent = message;
        authStatus.className = "auth-status " + type;
    }

    function clearStatus() {
        showStatus("");
    }

    function openAuth(view = "login") {
        overlay.hidden = false;
        setView(view);
    }

    function closeAuth() {
        overlay.hidden = true;
        authForm.reset();
        clearStatus();
    }

    function setView(view) {
        activeView = view;

        const registering = view === "register";

        registerFields.hidden = !registering;
        confirmField.hidden = !registering;

        displayNameInput.required = registering;
        usernameInput.required = registering;
        confirmPasswordInput.required = registering;

        passwordInput.autocomplete = registering
            ? "new-password"
            : "current-password";

        displayNameInput.disabled = !registering;
        usernameInput.disabled = !registering;
        confirmPasswordInput.disabled = !registering;

        overlay.querySelectorAll(".auth-tab").forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.view === view
            );
        });

        overlay.querySelector("#auth-title").textContent =
            registering
                ? "Create Your Account"
                : "Sign In to Neptune View";

        authSubmit.textContent = registering
            ? "Create Account"
            : "Sign In";

        clearStatus();
    }

    function setLoading(loading) {
        authSubmit.disabled = loading;

        authSubmit.textContent = loading
            ? "Please wait..."
            : activeView === "register"
                ? "Create Account"
                : "Sign In";
    }

    // --------------------------------------------------
    // Account menu
    // --------------------------------------------------

    const accountMenu = document.createElement("div");

    accountMenu.className = "account-menu";
    accountMenu.hidden = true;

    accountButton.parentElement.appendChild(accountMenu);

    function closeAccountMenu() {
        accountMenu.hidden = true;
    }

    function renderAccountMenu() {
        accountMenu.innerHTML = "";

        if (!currentUser) {
            const login = document.createElement("button");

            login.textContent = "Sign In";
            login.addEventListener("click", () => {
                closeAccountMenu();
                openAuth("login");
            });

            const register = document.createElement("button");

            register.textContent = "Create Account";
            register.addEventListener("click", () => {
                closeAccountMenu();
                openAuth("register");
            });

            accountMenu.append(login, register);
            return;
        }

        const accountInfo = document.createElement("div");

        accountInfo.className = "account-menu-info";

        const displayName = document.createElement("strong");

        displayName.textContent =
            currentProfile?.display_name ||
            currentUser.email ||
            "User";

        const username = document.createElement("small");

        username.textContent = currentProfile?.username
            ? "@" + currentProfile.username
            : currentUser.email;

        accountInfo.append(displayName, username);

        const logout = document.createElement("button");

        logout.textContent = "Sign Out";

        logout.addEventListener("click", async () => {
            closeAccountMenu();

            const { error } = await supabase.auth.signOut();

            if (error) {
                console.error(
                    "Neptune View: Sign out failed:",
                    error
                );
            }
        });

        accountMenu.append(accountInfo, logout);
    }

    function updateAccountButton() {
        accountButton.replaceChildren();

        const avatar = document.createElement("span");

        avatar.className = "avatar";

        const label = document.createElement("span");

        const arrow = document.createElement("span");

        arrow.textContent = "▾";

        if (currentUser) {
            const name = currentProfile?.display_name ||
                currentUser.email?.split("@")[0] ||
                "User";

            avatar.textContent = name.charAt(0).toUpperCase();
            label.textContent = name;
        } else {
            avatar.textContent = "G";
            label.textContent = "Guest";
        }

        accountButton.append(avatar, label, arrow);

        renderAccountMenu();
    }

    async function loadProfile(user) {
        currentProfile = null;

        const { data, error } = await supabase
            .from("profiles")
            .select("username, display_name")
            .eq("id", user.id)
            .maybeSingle();

        if (error) {
            console.error(
                "Neptune View: Profile loading failed:",
                error
            );
        } else {
            currentProfile = data;
        }

        updateAccountButton();
    }

    // --------------------------------------------------
    // Username validation
    // --------------------------------------------------

    async function usernameIsAvailable(username) {
        const { data, error } = await supabase
            .from("profiles")
            .select("id")
            .eq("username", username)
            .maybeSingle();

        if (error) {
            throw new Error(
                "Unable to check username availability."
            );
        }

        return !data;
    }

    // --------------------------------------------------
    // Registration
    // --------------------------------------------------

    async function register() {
        const displayName = displayNameInput.value.trim();
        const username = usernameInput.value.trim().toLowerCase();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmation = confirmPasswordInput.value;

        if (!displayName || !username || !email) {
            showStatus("Please complete all required fields.", "error");
            return;
        }

        if (!/^[a-z0-9_]{3,24}$/.test(username)) {
            showStatus(
                "Username must contain 3–24 letters, numbers, or underscores.",
                "error"
            );
            return;
        }

        if (password.length < 8) {
            showStatus(
                "Your password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (password !== confirmation) {
            showStatus("Your passwords do not match.", "error");
            return;
        }

        setLoading(true);

        try {
            const available = await usernameIsAvailable(username);

            if (!available) {
                showStatus(
                    "That username is already taken.",
                    "error"
                );
                return;
            }

            const { data, error } = await supabase.auth.signUp({
                email,
                password,

                options: {
                    emailRedirectTo: window.location.origin +
                        window.location.pathname,

                    data: {
                        username,
                        display_name: displayName
                    }
                }
            });

            if (error) {
                throw error;
            }

            if (data.session) {
                showStatus(
                    "Your account has been created successfully!",
                    "success"
                );

                setTimeout(closeAuth, 1200);
            } else {
                showStatus(
                    "Registration successful! Check your email for a confirmation link before signing in.",
                    "success"
                );
            }

        } catch (error) {
            console.error(
                "Neptune View: Registration failed:",
                error
            );

            showStatus(
                error.message || "Registration failed.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    // --------------------------------------------------
    // Login
    // --------------------------------------------------

    async function login() {
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        setLoading(true);

        try {
            const { data, error } = await supabase.auth
                .signInWithPassword({
                    email,
                    password
                });

            if (error) {
                throw error;
            }

            currentUser = data.user;

            await loadProfile(data.user);

            showStatus("You are now signed in!", "success");

            setTimeout(closeAuth, 900);

        } catch (error) {
            console.error(
                "Neptune View: Login failed:",
                error
            );

            showStatus(
                error.message || "Unable to sign in.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    // --------------------------------------------------
    // Form events
    // --------------------------------------------------

    authForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (activeView === "register") {
            await register();
        } else {
            await login();
        }
    });

    overlay.querySelectorAll(".auth-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            setView(tab.dataset.view);
        });
    });

    overlay.querySelector(".auth-close").addEventListener(
        "click",
        closeAuth
    );

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            closeAuth();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeAuth();
            closeAccountMenu();
        }
    });

    accountButton.addEventListener("click", () => {
        if (!currentUser) {
            openAuth("login");
            return;
        }

        accountMenu.hidden = !accountMenu.hidden;
    });

    document.addEventListener("click", event => {
        if (
            !accountButton.contains(event.target) &&
            !accountMenu.contains(event.target)
        ) {
            closeAccountMenu();
        }
    });

    // --------------------------------------------------
    // Restore existing session
    // --------------------------------------------------

    async function initializeAuthentication() {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
            console.error(
                "Neptune View: Session restoration failed:",
                error
            );
            return;
        }

        currentUser = data.session?.user || null;

        if (currentUser) {
            await loadProfile(currentUser);
        } else {
            updateAccountButton();
        }

        console.log(
            "Neptune View: Authentication initialized."
        );
    }

    supabase.auth.onAuthStateChange((event, session) => {
        currentUser = session?.user || null;
        currentProfile = null;

        updateAccountButton();

        if (currentUser) {
            // Avoid awaiting additional Supabase calls inside
            // the authentication state-change callback.
            setTimeout(() => {
                if (currentUser?.id === session.user.id) {
                    loadProfile(session.user);
                }
            }, 0);
        }

        if (event === "SIGNED_OUT") {
            closeAccountMenu();
            closeAuth();
        }
    });

    initializeAuthentication();

})();
