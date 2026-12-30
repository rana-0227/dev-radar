const storageKey = "devRadarItems";
const cacheKey = "devRadarSearchCache";
const cacheTime = 10 * 60 * 1000;
const cacheLimit = 15;

function readStorage(key, fallback){
    try {
        const storedData = localStorage.getItem(key);

        if (storedData === null){
            return fallback;
        }

        return JSON.parse(storedData);
    }
    catch(error){
        return fallback;
    }
}

let savedItems = readStorage(storageKey, []);

if (!Array.isArray(savedItems)){
    savedItems = [];
}

const itemList = document.getElementById("item-list");
const getForm = document.getElementById("issue-form");
const getTitle = document.getElementById("title-input");
const getRepo = document.getElementById("repo-input");
const getLang = document.getElementById("lang-select");
const getStatus = document.getElementById("status-select");
const getURL = document.getElementById("url-input");
const getComments = document.getElementById("comments-input");
const getNote = document.getElementById("note-input");
const statusTotal = document.getElementById("stat-total");
const statusSaved = document.getElementById("stat-saved");
const statusReading = document.getElementById("stat-reading");
const statusPR = document.getElementById("stat-pr");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterLang = document.getElementById("filter-lang");
const clearFilter = document.getElementById("clear-filter");
const explorerForm = document.getElementById("explorer-form");
const explorerKeyword = document.getElementById("explorer-keyword");
const explorerLang = document.getElementById("explorer-lang");
const explorerLabel = document.getElementById("explorer-label");
const explorerSort = document.getElementById("explorer-sort");
const explorerRepo = document.getElementById("explorer-repo");
const explorerUnassigned = document.getElementById("explorer-unassigned");
const explorerStatus = document.getElementById("explorer-status");
const explorerResult = document.getElementById("explorer-result");

let currentPage = 1;
let currentQuery = "";
let currentSort = "updated";
let currentLanguage = "";
let displayedIssues = 0;
let totalIssues = 0;
let latestRequest = 0;
let loadingMore = false;

const loadMore = document.createElement("button");
loadMore.type = "button";
loadMore.textContent = "Load More";
loadMore.hidden = true;

renderItems();

getForm.addEventListener("submit", function(event){
    event.preventDefault();

    const valueTitle = getTitle.value.trim();
    const valueRepo = getRepo.value.trim();
    const valueLang = getLang.value;
    const valueStatus = getStatus.value;
    const valueURL = getURL.value.trim();
    const valueComments = Number(getComments.value || 0);
    const valueNote = getNote.value.trim();

    const newItem = {
        id: Date.now() + Math.random(),
        title: valueTitle,
        repo: valueRepo,
        url: valueURL,
        language: valueLang,
        comments: valueComments,
        updatedAt: new Date().toISOString().slice(0, 10),
        status: valueStatus,
        note: valueNote
    };

    savedItems.push(newItem);
    saveItems();
    renderItems();
    syncBookmark();
    getForm.reset();
});

itemList.addEventListener("click", function(event){
    const button = event.target.closest("button");

    if (!button){
        return;
    }

    const card = button.closest(".issue-card");

    if (!card){
        return;
    }

    const clickedId = Number(card.dataset.id);
    const action = button.dataset.action;

    if (action === "delete"){
        savedItems = savedItems.filter(function(item){
            return item.id !== clickedId;
        });

        saveItems();
        renderItems();
        syncBookmark();
        return;
    }
    else if (action === "cycle"){
        const statuses = ["Saved", "Reading Code", "PR Opened"];

        const selectedItem = savedItems.find(function(item){
            return item.id === clickedId;
        });

        if (!selectedItem){
            return;
        }

        const currentIndex = statuses.indexOf(selectedItem.status);

        if (currentIndex === -1){
            return;
        }

        const nextIndex = (currentIndex + 1) % statuses.length;
        selectedItem.status = statuses[nextIndex];

        saveItems();
        renderItems();
        return;
    }
    else if (action === "note"){
        const selectedItem = savedItems.find(function(item){
            return item.id === clickedId;
        });

        if (!selectedItem){
            return;
        }

        const updateNote = prompt("Enter your note", selectedItem.note);

        if (updateNote === null){
            return;
        }

        selectedItem.note = updateNote.trim();

        saveItems();
        renderItems();
        return;
    }
});

searchInput.addEventListener("input", () => {
    renderItems();
});

filterStatus.addEventListener("change", () => {
    renderItems();
});

filterLang.addEventListener("change", () => {
    renderItems();
});

clearFilter.addEventListener("click", () => {
    searchInput.value = "";
    filterStatus.value = "all";
    filterLang.value = "all";

    renderItems();
});

explorerForm.addEventListener("submit", async function(event){
    event.preventDefault();

    const requestId = ++latestRequest;

    loadingMore = false;
    loadMore.disabled = false;
    loadMore.textContent = "Load More";

    const searchOption = {
        keyword: explorerKeyword.value.trim(),
        language: explorerLang.value,
        label: explorerLabel.value,
        sort: explorerSort.value,
        repo: explorerRepo.value.trim(),
        unassignedOnly: explorerUnassigned.checked
    };

    if (searchOption.repo && !/^[\w.-]+\/[\w.-]+$/.test(searchOption.repo)){
        explorerStatus.textContent = "Enter repository as owner/repo, for example facebook/react.";
        return;
    }

    if (searchOption.keyword.length > 256){
        explorerStatus.textContent = "Search keyword is too long. Use 256 characters or fewer.";
        return;
    }

    const query = searchQuery(searchOption);

    currentPage = 1;
    currentQuery = query;
    currentSort = searchOption.sort;
    currentLanguage = searchOption.language;
    displayedIssues = 0;
    totalIssues = 0;

    loadMore.hidden = true;

    explorerStatus.textContent = "Searching GitHub...";
    explorerResult.textContent = "";

    try {
        const result = await fetchIssues(currentQuery, currentSort, 1);

        if (requestId !== latestRequest){
            return;
        }

        const data = result.data;

        if (data.items.length === 0){
            explorerStatus.textContent = "No issues found. Try changing filters.";
            return;
        }

        totalIssues = data.total_count;
        displayedIssues = data.items.length;

        const cacheNote = result.fromCache ? " (cached)" : "";
        const limitNote = totalIssues > 1000 ? " (GitHub displays up to 1,000 results)" : "";

        explorerStatus.textContent =
            `Showing ${displayedIssues} of ${totalIssues.toLocaleString()} matching issues${limitNote}${cacheNote}`;

        renderExplorer(data.items);

        loadMore.hidden =
            displayedIssues >= totalIssues ||
            displayedIssues >= 1000 ||
            data.items.length < 10;
    }
    catch(error){
        if (requestId === latestRequest){
            explorerStatus.textContent =
                error.message || "Something went wrong. Please try again later.";
        }
    }
});

loadMore.addEventListener("click", loadIssues);

function renderItems(){
    itemList.innerHTML = "";

    updateStat();

    const filteredItems = filterItems();

    if (savedItems.length === 0){
        itemList.textContent = "No saved issues yet. Add your first issue above.";
        return;
    }

    if (filteredItems.length === 0){
        itemList.textContent = "No issues found. Try changing your search or filters.";
        return;
    }

    for (const item of filteredItems){
        const card = document.createElement("div");
        card.classList.add("issue-card");
        card.dataset.id = item.id;

        card.textContent = `Title: ${item.title}
                            Repo: ${item.repo || "Manual Entry"}
                            Language: ${item.language}
                            Status: ${item.status}
                            Comments: ${item.comments}
                            Updated At: ${item.updatedAt}`;

        if (item.note){
            card.textContent += `\nNote: ${item.note}`;
        }

        if (item.url){
            card.append(document.createTextNode("\n"));

            if (safeURL(item.url)){
                const urlLink = document.createElement("a");
                urlLink.textContent = `URL: ${item.url}`;
                urlLink.href = item.url;
                urlLink.target = "_blank";
                urlLink.rel = "noopener noreferrer";

                card.append(urlLink);
            }
            else{
                const urlText = document.createElement("span");
                urlText.textContent = `URL: ${item.url}`;

                card.append(urlText);
            }
        }

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.action = "delete";

        const statusButton = document.createElement("button");
        statusButton.type = "button";
        statusButton.textContent = "Change Status";
        statusButton.dataset.action = "cycle";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit Note";
        editButton.dataset.action = "note";

        const cardActions = document.createElement("div");
        cardActions.classList.add("card-actions");

        cardActions.append(deleteButton, statusButton, editButton);
        card.append(cardActions);

        itemList.append(card);
    }
}

function saveItems(){
    try {
        localStorage.setItem(storageKey, JSON.stringify(savedItems));
    }
    catch(error){
        explorerStatus.textContent = "Browser storage is unavailable. Changes may not remain after refresh.";
    }
}

function readCache(){
    const cacheData = readStorage(cacheKey, {});

    if (!cacheData || typeof cacheData !== "object" || Array.isArray(cacheData)){
        return {};
    }

    return cacheData;
}

function saveCache(cacheData){
    try {
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    }
    catch(error){
        // Search results can still load when the browser cannot store the cache.
    }
}

function getCache(apiURL){
    const cacheData = readCache();
    const cacheEntry = cacheData[apiURL];

    if (!cacheEntry || typeof cacheEntry.savedAt !== "number" || !cacheEntry.data){
        return null;
    }

    if (Date.now() - cacheEntry.savedAt > cacheTime){
        delete cacheData[apiURL];
        saveCache(cacheData);
        return null;
    }

    if (!Array.isArray(cacheEntry.data.items)){
        delete cacheData[apiURL];
        saveCache(cacheData);
        return null;
    }

    return cacheEntry.data;
}

function setCache(apiURL, data){
    const cacheData = readCache();

    cacheData[apiURL] = {
        savedAt: Date.now(),
        data: data
    };

    const cacheKeys = Object.keys(cacheData);

    if (cacheKeys.length > cacheLimit){
        cacheKeys.sort(function(a, b){
            return (cacheData[a]?.savedAt || 0) - (cacheData[b]?.savedAt || 0);
        });

        const oldKeys = cacheKeys.slice(0, cacheKeys.length - cacheLimit);

        for (const key of oldKeys){
            delete cacheData[key];
        }
    }

    saveCache(cacheData);
}

function buildURL(query, sort, page){
    const url = new URL("https://api.github.com/search/issues");

    url.searchParams.set("q", query);
    url.searchParams.set("sort", sort);
    url.searchParams.set("order", "desc");
    url.searchParams.set("per_page", "10");
    url.searchParams.set("page", String(page));

    return url.toString();
}

function slimIssue(item){
    return {
        id: item.id,
        title: item.title,
        html_url: item.html_url,
        repository_url: item.repository_url || "",
        labels: (item.labels || []).slice(0, 4).map((label) => {
            return {
                name: label.name,
                color: label.color
            };
        }),
        isUnassigned: (item.assignees || []).length === 0,
        comments: item.comments ?? 0,
        updated_at: item.updated_at
    };
}

async function fetchIssues(query, sort, page){
    const apiURL = buildURL(query, sort, page);
    const cachedData = getCache(apiURL);

    if (cachedData){
        return {
            data: cachedData,
            fromCache: true
        };
    }

    const response = await fetch(apiURL);

    if (!response.ok){
        if (response.status === 403 || response.status === 429){
            throw new Error("GitHub search rate limit reached. Please wait and try again.");
        }
        else if (response.status === 422){
            throw new Error("GitHub rejected this search. Check your repository and filters.");
        }
        else{
            throw new Error(`GitHub returned error ${response.status}. Please try again.`);
        }
    }

    const rawData = await response.json();

    const slimData = {
        total_count: rawData.total_count || 0,
        items: (rawData.items || []).map((item) => {
            return slimIssue(item);
        })
    };

    setCache(apiURL, slimData);

    return {
        data: slimData,
        fromCache: false
    };
}

function filterItems(){
    const input = searchInput.value.trim().toLowerCase();
    const status = filterStatus.value;
    const language = filterLang.value;

    return savedItems.filter(function(item){
        const search = `${item.title || ""} ${item.repo || ""} ${item.note || ""}`.toLowerCase();

        const matchInput = input === "" || search.includes(input);
        const matchStatus = status === "all" || item.status === status;
        const matchLanguage = language === "all" || item.language === language;

        return matchInput && matchStatus && matchLanguage;
    });
}

function updateStat(){
    statusTotal.textContent = savedItems.length;

    statusSaved.textContent = savedItems.filter((item) => {
        return item.status === "Saved";
    }).length;

    statusReading.textContent = savedItems.filter((item) => {
        return item.status === "Reading Code";
    }).length;

    statusPR.textContent = savedItems.filter((item) => {
        return item.status === "PR Opened";
    }).length;
}

function searchQuery(option){
    const searchParts = ["is:issue", "is:open"];

    if (option.keyword){
        searchParts.push(option.keyword);
    }

    if (option.repo){
        searchParts.push(`repo:${option.repo}`);
    }

    if (option.language){
        searchParts.push(`language:${option.language}`);
    }

    if (option.label){
        searchParts.push(`label:"${option.label}"`);
    }

    if (option.unassignedOnly){
        searchParts.push("no:assignee");
    }

    return searchParts.join(" ");
}

function formatTime(isoString){
    if (!isoString){
        return "Updated recently";
    }

    const updatedDate = new Date(isoString);

    if (Number.isNaN(updatedDate.getTime())){
        return "Updated recently";
    }

    const difference = Math.max(0, Date.now() - updatedDate.getTime());

    const minutes = Math.floor(difference / (1000 * 60));
    const hours = Math.floor(difference / (1000 * 60 * 60));
    const days = Math.floor(difference / (1000 * 60 * 60 * 24));

    if (minutes < 1){
        return "Updated just now";
    }
    else if (minutes < 60){
        return `Updated ${minutes}m ago`;
    }
    else if (hours < 24){
        return `Updated ${hours}h ago`;
    }
    else{
        return `Updated ${days}d ago`;
    }
}

function safeURL(value){
    try {
        const url = new URL(value);

        return url.protocol === "http:" || url.protocol === "https:";
    }
    catch(error){
        return false;
    }
}

function createIcon(){
    const svgNS = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z");

    svg.append(path);

    return svg;
}

function syncBookmark(){
    const savedUrls = new Set(savedItems.map((item) => {
        return item.url;
    }));

    const bookmarkButtons = explorerResult.querySelectorAll(".bookmark-btn");

    for (const button of bookmarkButtons){
        const alreadySaved = savedUrls.has(button.dataset.url);

        button.classList.toggle("is-saved", alreadySaved);
        button.disabled = alreadySaved;

        button.setAttribute(
            "aria-label",
            alreadySaved ? "Saved to DevRadar" : "Save to DevRadar"
        );

        button.title = alreadySaved ? "Saved to DevRadar" : "Save to DevRadar";
    }
}

function renderExplorer(items, append = false){
    if (!append){
        explorerResult.innerHTML = "";
    }

    for (const item of items){
        const card = document.createElement("div");
        card.classList.add("github-card");

        const repoName = item.repository_url ?
            item.repository_url.split("/repos/")[1] || "Unknown repository" : "Unknown repository";

        const repoText = document.createElement("p");
        repoText.classList.add("card-repo");
        repoText.textContent = repoName;

        const titleHeading = document.createElement("h3");
        titleHeading.classList.add("card-title");

        const titleLink = document.createElement("a");
        titleLink.textContent = item.title;
        titleLink.href = item.html_url;
        titleLink.target = "_blank";
        titleLink.rel = "noopener noreferrer";

        titleHeading.append(titleLink);
        card.append(repoText, titleHeading);

        if (item.labels.length > 0){
            const labelRow = document.createElement("div");
            labelRow.classList.add("card-labels");

            for (const label of item.labels){
                const labelTag = document.createElement("span");
                labelTag.textContent = label.name;
                labelTag.classList.add("issue-label");

                if (typeof label.color === "string" && /^[0-9a-fA-F]{6}$/.test(label.color)){
                    labelTag.style.borderColor = `#${label.color}`;
                }

                labelRow.append(labelTag);
            }

            card.append(labelRow);
        }

        const metaText = document.createElement("p");
        metaText.classList.add("card-meta");

        const assignedText = item.isUnassigned ? "Unassigned" : "Assigned";
        const updatedText = formatTime(item.updated_at);

        metaText.textContent = `${assignedText} • ${item.comments} comments • ${updatedText}`;
        card.append(metaText);

        const githubLink = document.createElement("a");
        githubLink.classList.add("open-issue-link");
        githubLink.textContent = "Open on GitHub ↗";
        githubLink.href = item.html_url;
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";

        card.append(githubLink);

        const saveButton = document.createElement("button");
        saveButton.type = "button";
        saveButton.classList.add("bookmark-btn");
        saveButton.dataset.url = item.html_url;
        saveButton.append(createIcon());

        const alreadySaved = savedItems.some((savedItem) => {
            return savedItem.url === item.html_url;
        });

        saveButton.classList.toggle("is-saved", alreadySaved);
        saveButton.disabled = alreadySaved;

        saveButton.setAttribute(
            "aria-label",
            alreadySaved ? "Saved to DevRadar" : "Save to DevRadar"
        );

        saveButton.title = alreadySaved ? "Saved to DevRadar" : "Save to DevRadar";

        saveButton.addEventListener("click", () => {
            const alreadySaved = savedItems.some((savedItem) => {
                return savedItem.url === item.html_url;
            });

            if (alreadySaved){
                return;
            }

            const newItem = {
                id: Date.now() + Math.random(),
                title: item.title,
                repo: repoName,
                url: item.html_url,
                language: currentLanguage || "Other",
                comments: item.comments,
                updatedAt: (item.updated_at || new Date().toISOString()).slice(0, 10),
                status: "Saved",
                note: ""
            };

            savedItems.push(newItem);
            saveItems();
            renderItems();
            syncBookmark();
        });

        card.append(saveButton);
        explorerResult.append(card);
    }

    explorerResult.append(loadMore);
}

async function loadIssues(){
    if (loadingMore || displayedIssues >= 1000){
        return;
    }

    loadingMore = true;

    const requestId = ++latestRequest;
    const nextPage = currentPage + 1;

    loadMore.disabled = true;
    loadMore.textContent = "Loading...";

    try {
        const result = await fetchIssues(currentQuery, currentSort, nextPage);

        if (requestId !== latestRequest){
            return;
        }

        const data = result.data;

        if (data.items.length === 0){
            loadMore.hidden = true;
            return;
        }

        currentPage = nextPage;
        displayedIssues += data.items.length;

        renderExplorer(data.items, true);

        const cacheNote = result.fromCache ? " (cached)" : "";
        const limitNote = totalIssues > 1000 ? " (GitHub displays up to 1,000 results)" : "";

        explorerStatus.textContent =
            `Showing ${displayedIssues} of ${totalIssues.toLocaleString()} matching issues${limitNote}${cacheNote}`;

        loadMore.hidden =
            displayedIssues >= totalIssues ||
            displayedIssues >= 1000 ||
            data.items.length < 10;
    }
    catch(error){
        if (requestId === latestRequest){
            explorerStatus.textContent =
                error.message || "Something went wrong. Please try again later.";
        }
    }
    finally {
        if (requestId === latestRequest){
            loadingMore = false;
            loadMore.disabled = false;
            loadMore.textContent = "Load More";
        }
    }
}