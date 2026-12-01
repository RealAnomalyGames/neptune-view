
(() => {
    "use strict";

    // --------------------------------------------------
    // Neptune View - Main Application
    // --------------------------------------------------

    const supabase = window.neptuneSupabase;

    const grid = document.getElementById("video-grid");
    const searchInput = document.getElementById("search-input");
    const searchForm = document.getElementById("search-form");
    const emptyState = document.getElementById("empty-state");
    const feedTitle = document.getElementById("feed-title");
    const sortSelect = document.getElementById("sort-select");
    const resetButton = document.getElementById("reset-feed");
    const menuToggle = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");
    const categoryBar = document.querySelector(".category-bar");

    let videos = [];
    let categories = [];

    let activeCategory = "All";
    let activeSearch = "";

    // --------------------------------------------------
    // Initial checks
    // --------------------------------------------------

    if (!supabase) {
        console.error(
            "Neptune View: Supabase client is not initialized."
        );

        showMessage(
            "Database connection unavailable",
            "Please refresh the page or try again later."
        );

        return;
    }

    if (!grid || !searchInput || !emptyState ||
        !feedTitle || !sortSelect) {

        console.error(
            "Neptune View: Required website elements are missing."
        );

        return;
    }

    // View counts are not part of the current database schema.
    // Disable popularity sorting until view tracking is implemented.

    const popularOption = sortSelect.querySelector(
        'option[value="popular"]'
    );

    if (popularOption) {
        popularOption.disabled = true;
        popularOption.textContent = "Most viewed (coming soon)";
    }

    // --------------------------------------------------
    // Utility functions
    // --------------------------------------------------

    function formatViews(views) {
        if (views >= 1000000) {
            return (views / 1000000).toFixed(1) + "M views";
        }

        if (views >= 1000) {
            return (views / 1000).toFixed(1) + "K views";
        }

        return views + " views";
    }

    function formatDuration(seconds) {
        if (seconds === null || seconds === undefined) {
            return "";
        }

        const total = Math.max(0, Number(seconds));

        if (!Number.isFinite(total)) {
            return "";
        }

        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const remainingSeconds = Math.floor(total % 60);

        const paddedSeconds = String(remainingSeconds).padStart(2, "0");

        if (hours > 0) {
            return hours + ":" +
                String(minutes).padStart(2, "0") +
                ":" + paddedSeconds;
        }

        return minutes + ":" + paddedSeconds;
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return "Recently uploaded";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Recently uploaded";
        }

        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
        }).format(date);
    }

    function getChannel(video) {
        if (!video.channels) {
            return null;
        }

        return Array.isArray(video.channels)
            ? video.channels[0] || null
            : video.channels;
    }

    function getVideoCategories(video) {
        if (!Array.isArray(video.video_categories)) {
            return [];
        }

        return video.video_categories
            .map(item => {
                if (!item.categories) {
                    return null;
                }

                return Array.isArray(item.categories)
                    ? item.categories[0] || null
                    : item.categories;
            })
            .filter(Boolean);
    }

    function getSafeImageUrl(path) {
        if (typeof path !== "string" || !path.trim()) {
            return null;
        }

        try {
            const url = new URL(path);

            if (url.protocol === "https:" || url.protocol === "http:") {
                return url.href;
            }
        } catch {
            return null;
        }

        return null;
    }

    function getClassification(video) {
        const value = String(
            video.content_rating || "General"
        );

        const normalized = value.toLowerCase();

        return {
            label: normalized === "restricted"
                ? "Restricted"
                : "General",

            className: normalized === "restricted"
                ? "restricted"
                : "general"
        };
    }

    function getCategoryIcon(categoryName) {
        const icons = {
            gaming: "🎮",
            education: "📚",
            entertainment: "🎬",
            technology: "💻",
            music: "🎵",
            lifestyle: "🌎",
            science: "🔬",
            news: "📰",
            sports: "⚽",
            art: "🎨"
        };

        return icons[String(categoryName).toLowerCase()] || "▶";
    }

    function getCategorySlug(category) {
        return String(category.slug || category.name).toLowerCase();
    }

    function showMessage(title, message) {
        grid.innerHTML = "";
        grid.hidden = true;
        emptyState.hidden = false;

        const heading = emptyState.querySelector("h3");
        const paragraph = emptyState.querySelector("p");

        if (heading) {
            heading.textContent = title;
        }

        if (paragraph) {
            paragraph.textContent = message;
        }

        feedTitle.textContent = title;
    }

    // --------------------------------------------------
    // Load categories from Supabase
    // --------------------------------------------------

    async function loadCategories() {
        const { data, error } = await supabase
            .from("categories")
            .select("id, name, slug, description")
            .order("name", { ascending: true });

        if (error) {
            console.error(
                "Neptune View: Could not load categories:",
                error
            );

            return;
        }

        categories = data || [];

        renderCategoryButtons();
    }

    function renderCategoryButtons() {
        if (!categoryBar) {
            return;
        }

        categoryBar.innerHTML = "";

        const allButton = document.createElement("button");

        allButton.type = "button";
        allButton.className = "category-button";
        allButton.dataset.category = "All";
        allButton.textContent = "All";

        categoryBar.appendChild(allButton);

        categories.forEach(category => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "category-button";

            button.dataset.category = getCategorySlug(category);
            button.textContent = category.name;

            categoryBar.appendChild(button);
        });

        updateCategoryButtons();
    }

    function updateCategoryButtons() {
        document.querySelectorAll(".category-button").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.category === activeCategory
            );
        });
    }

    // --------------------------------------------------
    // Load videos and channel information
    // --------------------------------------------------

    async function loadVideos() {
        const { data, error } = await supabase
            .from("videos")
            .select(`
                id,
                channel_id,
                title,
                description,
                video_file_path,
                thumbnail_file_path,
                duration_seconds,
                file_size_bytes,
                mime_type,
                status,
                visibility,
                content_rating,
                published_at,
                created_at,
                channels (
                    id,
                    name,
                    handle,
                    avatar_path
                ),
                video_categories (
                    categories (
                        id,
                        name,
                        slug
                    )
                )
            `)
            .eq("status", "published")
            .eq("visibility", "public")
            .order("published_at", {
                ascending: false,
                nullsFirst: false
            });

        if (error) {
            console.error(
                "Neptune View: Could not load videos:",
                error
            );

            showMessage(
                "Unable to load videos",
                "There was a problem retrieving videos from Neptune View."
            );

            return;
        }

        videos = data || [];

        renderVideos();
    }

    // --------------------------------------------------
    // Category and search filtering
    // --------------------------------------------------

    function matchesCategory(video) {
        if (activeCategory === "All") {
            return true;
        }

        const videoCategories = getVideoCategories(video);

        return videoCategories.some(category =>
            getCategorySlug(category) === activeCategory
        );
    }

    function matchesSearch(video) {
        if (!activeSearch.trim()) {
            return true;
        }

        const query = activeSearch.toLowerCase();

        const channel = getChannel(video);
        const videoCategories = getVideoCategories(video);

        const searchable = [
            video.title,
            video.description,
            channel?.name,
            channel?.handle,
            ...videoCategories.map(category => category.name)
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return searchable.includes(query);
    }

    function getFilteredVideos() {
        let results = videos.filter(video =>
            matchesCategory(video) && matchesSearch(video)
        );

        switch (sortSelect.value) {
            case "title":
                results.sort((a, b) =>
                    a.title.localeCompare(b.title)
                );
                break;

            case "popular":
                // Popularity sorting is unavailable until
                // view_count tracking is added to the database.
                break;

            case "recent":
            default:
                results.sort((a, b) => {
                    const dateA = new Date(
                        a.published_at || a.created_at || 0
                    ).getTime();

                    const dateB = new Date(
                        b.published_at || b.created_at || 0
                    ).getTime();

                    return dateB - dateA;
                });
                break;
        }

        return results;
    }

    // --------------------------------------------------
    // Video card creation
    // --------------------------------------------------

    function createThumbnail(video, category) {
        const thumbnail = document.createElement("div");

        thumbnail.className = "thumbnail";

        const imageUrl = getSafeImageUrl(
            video.thumbnail_file_path
        );

        if (imageUrl) {
            const image = document.createElement("img");

            image.src = imageUrl;
            image.alt = video.title + " thumbnail";
            image.loading = "lazy";

            image.addEventListener("error", () => {
                image.remove();
            });

            thumbnail.appendChild(image);
        } else {
            const artwork = document.createElement("span");

            artwork.className = "thumbnail-art";
            artwork.textContent = getCategoryIcon(
                category?.name || ""
            );

            thumbnail.appendChild(artwork);
        }

        const durationText = formatDuration(
            video.duration_seconds
        );

        if (durationText) {
            const duration = document.createElement("span");

            duration.className = "duration";
            duration.textContent = durationText;

            thumbnail.appendChild(duration);
        }

        return thumbnail;
    }

    function createVideoCard(video) {
        const card = document.createElement("article");

        card.className = "video-card";
        card.dataset.videoId = video.id;

        const channel = getChannel(video);
        const videoCategories = getVideoCategories(video);
        const primaryCategory = videoCategories[0] || null;

        const thumbnail = createThumbnail(
            video,
            primaryCategory
        );

        const information = document.createElement("div");

        information.className = "video-information";

        const avatar = document.createElement("div");

        avatar.className = "channel-avatar";

        const channelImageUrl = getSafeImageUrl(
            channel?.avatar_path
        );

        if (channelImageUrl) {
            const image = document.createElement("img");

            image.src = channelImageUrl;
            image.alt = channel?.name || "Channel";
            image.loading = "lazy";

            image.addEventListener("error", () => {
                image.remove();
                avatar.textContent =
                    (channel?.name || "N").charAt(0).toUpperCase();
            });

            avatar.appendChild(image);
        } else {
            avatar.textContent =
                (channel?.name || "N").charAt(0).toUpperCase();
        }

        const details = document.createElement("div");

        details.className = "video-details";

        const title = document.createElement("h3");

        title.textContent = video.title || "Untitled video";

        const channelName = document.createElement("p");

        channelName.className = "channel-name";

        channelName.textContent = channel
            ? channel.name + (
                channel.handle ? " · @" + channel.handle : ""
            )
            : "Unknown channel";

        const meta = document.createElement("p");

        meta.className = "video-meta";

        meta.textContent = formatDate(
            video.published_at || video.created_at
        );

        const classification = getClassification(video);

        const classificationElement = document.createElement("span");

        classificationElement.className =
            "content-label " + classification.className;

        classificationElement.textContent = classification.label;

        const tags = document.createElement("div");

        tags.className = "video-tags";

        videoCategories.forEach(category => {
            const tag = document.createElement("span");

            tag.className = "video-tag";
            tag.textContent = category.name;

            tags.appendChild(tag);
        });

        details.append(
            title,
            channelName,
            meta,
            classificationElement,
            tags
        );

        information.append(avatar, details);

        card.append(thumbnail, information);

        return card;
    }

    // --------------------------------------------------
    // Render feed
    // --------------------------------------------------

    function renderVideos() {
        const results = getFilteredVideos();

        grid.innerHTML = "";

        results.forEach(video => {
            grid.appendChild(createVideoCard(video));
        });

        const hasResults = results.length > 0;

        emptyState.hidden = hasResults;
        grid.hidden = !hasResults;

        if (!hasResults) {
            const heading = emptyState.querySelector("h3");
            const paragraph = emptyState.querySelector("p");

            if (heading) {
                heading.textContent = videos.length
                    ? "No videos found"
                    : "No videos available yet";
            }

            if (paragraph) {
                paragraph.textContent = videos.length
                    ? "Try another search or category."
                    : "Be the first to publish a video on Neptune View.";
            }
        }

        if (activeSearch) {
            feedTitle.textContent = "Search Results";
        } else if (activeCategory !== "All") {
            const selectedCategory = categories.find(
                category => getCategorySlug(category) === activeCategory
            );

            feedTitle.textContent = selectedCategory
                ? selectedCategory.name + " Videos"
                : "Videos";
        } else {
            feedTitle.textContent = "Recently Uploaded";
        }
    }

    // --------------------------------------------------
    // Category navigation
    // --------------------------------------------------

    function setCategory(category) {
        const selected = categories.find(item =>
            getCategorySlug(item) === String(category).toLowerCase() ||
            item.name.toLowerCase() === String(category).toLowerCase()
        );

        activeCategory = category === "All"
            ? "All"
            : selected
                ? getCategorySlug(selected)
                : String(category).toLowerCase();

        updateCategoryButtons();
        renderVideos();
    }

    if (categoryBar) {
        categoryBar.addEventListener("click", event => {
            const button = event.target.closest(".category-button");

            if (!button) {
                return;
            }

            setCategory(button.dataset.category);
        });
    }

    document.querySelectorAll(".sidebar-nav [data-category]").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            setCategory(link.dataset.category);

            if (sidebar) {
                sidebar.classList.remove("open");
            }
        });
    });

    // --------------------------------------------------
    // Search
    // --------------------------------------------------

    if (searchForm) {
        searchForm.addEventListener("submit", event => {
            event.preventDefault();

            activeSearch = searchInput.value.trim();

            renderVideos();
        });
    }

    searchInput.addEventListener("input", () => {
        activeSearch = searchInput.value.trim();

        renderVideos();
    });

    // --------------------------------------------------
    // Sorting
    // --------------------------------------------------

    sortSelect.addEventListener("change", renderVideos);

    // --------------------------------------------------
    // Reset feed
    // --------------------------------------------------

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            activeCategory = "All";
            activeSearch = "";

            searchInput.value = "";
            sortSelect.value = "recent";

            updateCategoryButtons();
            renderVideos();
        });
    }

    // --------------------------------------------------
    // Mobile navigation
    // --------------------------------------------------

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }

    // --------------------------------------------------
    // Start application
    // --------------------------------------------------

    async function initialize() {
        console.log("Neptune View: Loading database content...");

        await Promise.all([
            loadCategories(),
            loadVideos()
        ]);

        console.log(
            "Neptune View: Database integration initialized."
        );
    }

    initialize();

})();
