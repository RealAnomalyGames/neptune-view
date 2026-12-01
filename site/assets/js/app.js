
const videos = [
    {
        title: "Exploring a New Sci-Fi World",
        channel: "Cosmic Explorer",
        avatar: "C",
        category: "Gaming",
        tags: ["Sci-Fi", "Gameplay"],
        views: 12450,
        date: "2026-11-27",
        duration: "18:42",
        icon: "🚀",
        color: "space",
        classification: "General"
    },
    {
        title: "How Computers Actually Work",
        channel: "Tech Academy",
        avatar: "T",
        category: "Education",
        tags: ["Technology", "Computers"],
        views: 8320,
        date: "2026-11-26",
        duration: "12:15",
        icon: "💻",
        color: "technology",
        classification: "General"
    },
    {
        title: "Making Music From Scratch",
        channel: "Melody Workshop",
        avatar: "M",
        category: "Music",
        tags: ["Music", "Tutorial"],
        views: 5210,
        date: "2026-11-25",
        duration: "24:08",
        icon: "🎵",
        color: "music",
        classification: "General"
    },
    {
        title: "A Tour of My Gaming Setup",
        channel: "Pixel Studio",
        avatar: "P",
        category: "Lifestyle",
        tags: ["Gaming", "Setup"],
        views: 19400,
        date: "2026-11-24",
        duration: "09:37",
        icon: "🖥️",
        color: "setup",
        classification: "General"
    },
    {
        title: "The History of Video Games",
        channel: "Retro Archive",
        avatar: "R",
        category: "Education",
        tags: ["Gaming", "History"],
        views: 27100,
        date: "2026-11-23",
        duration: "31:52",
        icon: "🕹️",
        color: "retro",
        classification: "General"
    },
    {
        title: "Building My First Website",
        channel: "Web Creator",
        avatar: "W",
        category: "Technology",
        tags: ["Programming", "Tutorial"],
        views: 6890,
        date: "2026-11-22",
        duration: "16:20",
        icon: "🌐",
        color: "web",
        classification: "General"
    }
];

const grid = document.getElementById("video-grid");
const searchInput = document.getElementById("search-input");
const searchForm = document.getElementById("search-form");
const emptyState = document.getElementById("empty-state");
const feedTitle = document.getElementById("feed-title");
const sortSelect = document.getElementById("sort-select");

let activeCategory = "All";
let activeSearch = "";

function formatViews(views) {
    if (views >= 1000000) {
        return (views / 1000000).toFixed(1) + "M views";
    }

    if (views >= 1000) {
        return (views / 1000).toFixed(1) + "K views";
    }

    return views + " views";
}

function getFilteredVideos() {
    let results = [...videos];

    if (activeCategory !== "All") {
        results = results.filter(video =>
            video.category === activeCategory ||
            video.tags.includes(activeCategory)
        );
    }

    if (activeSearch.trim()) {
        const query = activeSearch.toLowerCase();

        results = results.filter(video => {
            const searchable = [
                video.title,
                video.channel,
                video.category,
                ...video.tags
            ].join(" ").toLowerCase();

            return searchable.includes(query);
        });
    }

    switch (sortSelect.value) {
        case "popular":
            results.sort((a, b) => b.views - a.views);
            break;

        case "title":
            results.sort((a, b) =>
                a.title.localeCompare(b.title)
            );
            break;

        case "recent":
        default:
            results.sort((a, b) =>
                b.date.localeCompare(a.date)
            );
            break;
    }

    return results;
}

function renderVideos() {
    const results = getFilteredVideos();

    grid.innerHTML = "";

    results.forEach(video => {
        const card = document.createElement("article");
        card.className = "video-card";

        const thumbnail = document.createElement("div");
        thumbnail.className = "thumbnail thumbnail-" + video.color;

        const artwork = document.createElement("span");
        artwork.className = "thumbnail-art";
        artwork.textContent = video.icon;

        const duration = document.createElement("span");
        duration.className = "duration";
        duration.textContent = video.duration;

        thumbnail.append(artwork, duration);

        const information = document.createElement("div");
        information.className = "video-information";

        const avatar = document.createElement("div");
        avatar.className = "channel-avatar";
        avatar.textContent = video.avatar;

        const details = document.createElement("div");
        details.className = "video-details";

        const title = document.createElement("h3");
        title.textContent = video.title;

        const channel = document.createElement("p");
        channel.className = "channel-name";
        channel.textContent = video.channel;

        const meta = document.createElement("p");
        meta.className = "video-meta";
        meta.textContent =
            formatViews(video.views) + " · " + video.date;

        const classification = document.createElement("span");
        classification.className =
            "content-label " + video.classification.toLowerCase();
        classification.textContent = video.classification;

        const tags = document.createElement("div");
        tags.className = "video-tags";

        video.tags.forEach(tag => {
            const tagElement = document.createElement("span");
            tagElement.className = "video-tag";
            tagElement.textContent = tag;
            tags.appendChild(tagElement);
        });

        details.append(
            title,
            channel,
            meta,
            classification,
            tags
        );

        information.append(avatar, details);
        card.append(thumbnail, information);

        grid.appendChild(card);
    });

    emptyState.hidden = results.length !== 0;
    grid.hidden = results.length === 0;

    if (activeSearch) {
        feedTitle.textContent = "Search Results";
    } else if (activeCategory !== "All") {
        feedTitle.textContent = activeCategory + " Videos";
    } else {
        feedTitle.textContent = "Recently Uploaded";
    }
}

function setCategory(category) {
    activeCategory = category;

    document.querySelectorAll(".category-button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === category
        );
    });

    renderVideos();
}

document.querySelectorAll(".category-button").forEach(button => {
    button.addEventListener("click", () => {
        setCategory(button.dataset.category);
    });
});

document.querySelectorAll("[data-category]").forEach(link => {
    if (link.classList.contains("category-button")) return;

    link.addEventListener("click", event => {
        event.preventDefault();
        setCategory(link.dataset.category);
    });
});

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

sortSelect.addEventListener("change", renderVideos);

document.getElementById("reset-feed").addEventListener("click", () => {
    activeCategory = "All";
    activeSearch = "";
    searchInput.value = "";
    sortSelect.value = "recent";

    setCategory("All");
});

document.getElementById("menu-toggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

// Initial website rendering
renderVideos();
