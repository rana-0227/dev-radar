const storageKey = "devRadarItems";
let savedItems = JSON.parse(localStorage.getItem(storageKey))|| [];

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
let displayedIssues = 0;
let totalIssues = 0;
const loadMore = document.createElement("button");
loadMore.textContent = "Load More";
loadMore.hidden = true;
let latestRequestId = 0;
let isLoadingMore = false;
let currentLanguage = "";

renderItems();

getForm.addEventListener("submit" , function(event){
    event.preventDefault();

    const valueTitle = getTitle.value.trim();
    const valueRepo = getRepo.value.trim();
    const valueLang = getLang.value;
    const valueStatus = getStatus.value;
    const valueURL = getURL.value.trim();
    const valueComments = Number(getComments.value);
    const valueNote = getNote.value.trim();

    const newItem = {
        id : Date.now() + Math.random(),
        title : valueTitle,
        repo : valueRepo,
        url : valueURL,
        language : valueLang,
        comments : valueComments,
        updatedAt : new Date().toISOString().slice(0,10),
        status : valueStatus,
        note : valueNote
    }

    savedItems.push(newItem);
    saveItems();
    renderItems();
    getForm.reset();
})

itemList.addEventListener("click", function(event){
    const button = event.target.closest("button");

    if (!button){
        return;}
    
    const card = button.closest(".issue-card");

    if (!card){
        return}
    
    const clickedId = Number(card.dataset.id);
    const action = button.dataset.action;

    if (action === "delete"){
        savedItems = savedItems.filter(function(item){
            return item.id !== clickedId;
        })
        saveItems();
        renderItems();
        return;
    }

    else if (action === "cycle"){
        const statuses = ["Saved","Reading Code","PR Opened"];
        const selectedItem = savedItems.find(function(item){
            return item.id === clickedId;
        })
        if(!selectedItem){
            return;}
        const currentIndex = statuses.indexOf(selectedItem.status);
        if (currentIndex === -1){
            return;}
        const nextIndex = (currentIndex + 1) % statuses.length;
        selectedItem.status = statuses[nextIndex];
        saveItems();
        renderItems();
        return;
    }

    else if (action === "note"){
        const selectedItem = savedItems.find(function(item){
            return item.id === clickedId;
        })
        if(!selectedItem){
            return;}
        const updateNote = prompt("Enter your note", selectedItem.note);
        if(updateNote === null){
            return;}
        selectedItem.note = updateNote.trim();
        saveItems();
        renderItems();
        return;
    }
})

searchInput.addEventListener("input",() => {
    renderItems();
})

filterStatus.addEventListener("change",() => {
    renderItems();
})

filterLang.addEventListener("change",() => {
    renderItems();
})

clearFilter.addEventListener("click",() => {
    searchInput.value = "";
    filterStatus.value = "all";
    filterLang.value = "all";

    renderItems();
})

explorerForm.addEventListener("submit",async function(event){
    event.preventDefault();

    const requestId = ++latestRequestId;

    isLoadingMore = false;
    loadMore.disabled = false;
    loadMore.textContent = "Load More";

    const searchOption ={
        keyword: explorerKeyword.value.trim(),
        language: explorerLang.value,
        label: explorerLabel.value,
        sort: explorerSort.value,
        repo: explorerRepo.value.trim(),
        unassignedOnly: explorerUnassigned.checked
    }

    const query = searchQuery(searchOption);
    currentPage = 1;
    currentQuery = query;
    currentSort = searchOption.sort;
    displayedIssues = 0;
    totalIssues = 0;
    currentLanguage = searchOption.language;
    loadMore.hidden = true;
    
    const url = new URL("https://api.github.com/search/issues");
    url.searchParams.set("q",query);
    url.searchParams.set("sort",searchOption.sort);
    url.searchParams.set("order","desc");
    url.searchParams.set("per_page","10");
    url.searchParams.set("page",currentPage);
    const apiURL = url.toString();
    
    explorerStatus.textContent = "Searching Github.....";
    explorerResult.textContent = "";

    try{  
        const response = await fetch(apiURL);
        if (requestId !== latestRequestId) {
            return;
        }
        console.log("HTTP Response:", response);
        console.log("Status Code:", response.status);
        console.log("Request Successful:", response.ok);

        if(!response.ok){
            if (response.status === 403 || response.status === 429){
                throw new Error ("Github limit reached! Please wait and try again later");
            }
            else if (response.status === 422){
                throw new Error("Invalid Entry! Check your Filters and Data");
            }
            else{
                throw new Error(`Something went Wrong! Error Code: ${response.status}`);
            }
        }

        const data = await response.json();
        if (requestId !== latestRequestId) {
            return;
        }
        console.log("GitHub Response Data:", data);
        console.log("Total Issues:", data.total_count);
        console.log("Issue Array:", data.items);
        if (data.items.length === 0){
            explorerStatus.textContent = "No issues found. Try changing filters";
        }
        else{
            totalIssues = data.total_count;
            displayedIssues = data.items.length;
            explorerStatus.textContent = `Showing ${displayedIssues} of ${totalIssues} matching issues`;
            renderExplorer(data.items);
            loadMore.hidden = displayedIssues >= totalIssues || displayedIssues >= 1000;
        }
    }
    catch(error){
        if ( requestId === latestRequestId){
            console.log("Error:",error);
            explorerStatus.textContent =  error.message || "Something went wrong! Please try again later";
    
        }
    }
})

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
            if(item.note){
                card.textContent += `\nNote: ${item.note}`
            }
            if(item.url){
                card.textContent += `\nURL: ${item.url}`
            }

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.dataset.action = "delete";

            const statusButton = document.createElement("button");
            statusButton.textContent = "Change Status";
            statusButton.dataset.action = "cycle";

            const editButton = document.createElement("button");
            editButton.textContent = "Edit Note";
            editButton.dataset.action = "note";

            card.append(deleteButton,statusButton,editButton);

            itemList.append(card);
        }
    }

function saveItems(){
    localStorage.setItem(storageKey,JSON.stringify(savedItems));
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
    })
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
    const queryParts = ["is:issue","is:open"];

    if(option.keyword){
        queryParts.push(option.keyword);
    }
    if(option.repo){
        queryParts.push(`repo:${option.repo}`);
    }
    if(option.language){
        queryParts.push(`language:${option.language}`);
    }
    if(option.label){
        queryParts.push(`label:"${option.label}"`);
    }
    if(option.unassignedOnly){
        queryParts.push("no:assignee");
    }
    
    return queryParts.join(" ");
}

function renderExplorer(items, append = false){
    if (!append){
        explorerResult.innerHTML = "";
    }

    for (const item of items){
        const card = document.createElement("div");
        card.classList.add("github-card");

        const repoName = item.repository_url.split("/repos/")[1];
        const repoText = document.createElement("p");
        repoText.textContent = repoName;

        const title = document.createElement("a");
        title.textContent = item.title;
        title.href = item.html_url;
        title.target = "_blank";
        title.rel = "noopener noreferrer";
        card.append(repoText,title);

        const labels = item.labels.slice(0,4);
        for (const label of labels){
            const labelTag = document.createElement("span");
            labelTag.textContent = label.name;
            labelTag.classList.add("github-label");
            labelTag.style.borderColor = `#${label.color}`;
            card.append(labelTag);
        }

        const assignedText = document.createElement("p");
        if (item.assignees.length === 0){
            assignedText.textContent = "Unassigned"
        }
        else{
            assignedText.textContent = "Assigned";
        }
        card.append(assignedText);

        const commentText = document.createElement("p");
        commentText.textContent = `Comments: ${item.comments}`;
        card.append(commentText);

        const updatedDate = new Date(item.updated_at);
        const difference = Date.now() - updatedDate.getTime();
        const minutes = Math.floor(difference/(1000*60));
        const hours = Math.floor(difference/(1000*60*60));
        const days = Math.floor(difference/(1000*60*60*24));
        const updatedText = document.createElement("p");
        if (minutes < 1){
            updatedText.textContent = "Updated just now";
        }
        else if (minutes<60){
            updatedText.textContent = `Updated ${minutes}m ago`;
        }
        else if (hours<24){
            updatedText.textContent = `Updated ${hours}h ago`;
        }
        else{
            updatedText.textContent = `Updated ${days}d ago`;
        }
        card.append(updatedText);

        const githubLink = document.createElement("a");
        githubLink.textContent = "Open on Github";
        githubLink.href = item.html_url;
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";
        card.append(githubLink);

        const saveButton = document.createElement("button");
        const alreadySaved = savedItems.some((savedItem) => {
            return savedItem.url === item.html_url;
        })
        if(alreadySaved){
            saveButton.textContent = "Saved!";
            saveButton.disabled = true;
        }
        else{
            saveButton.textContent = "Add to DevRadar";
        }
        card.append(saveButton);

        saveButton.addEventListener("click",() => {
            const alreadySaved = savedItems.some((savedItem) => {
                return savedItem.url === item.html_url;
            })
            if (alreadySaved){
                alert("This issue is alreay saved");
                return;
            }

            const newItem = {
                id: Date.now() + Math.random(),
                title: item.title,
                repo: repoName,
                url: item.html_url,
                language: currentLanguage|| "Other",
                comments: item.comments,
                updatedAt: item.updated_at.slice(0,10),
                status: "Saved",
                note: ""
            }

            savedItems.push(newItem);
            saveItems();
            renderItems();
            saveButton.textContent = "Saved";
            saveButton.disabled = true;
        })

        explorerResult.append(card);
    }
    explorerResult.append(loadMore);
}

async function loadIssues(){
    if (isLoadingMore) {
        return;
    }

    isLoadingMore = true;
    const requestId = ++latestRequestId;
    const nextPage = currentPage + 1;

    const url = new URL("https://api.github.com/search/issues");
    url.searchParams.set("q",currentQuery);
    url.searchParams.set("sort",currentSort);
    url.searchParams.set("order","desc");
    url.searchParams.set("per_page","10");
    url.searchParams.set("page",nextPage);

    loadMore.disabled = true;
    loadMore.textContent = "Loading....";

    try {
        const response = await fetch(url);
        if (requestId !== latestRequestId) {
            return;
        }
        if (!response.ok) {
            throw new Error(`GitHub error: ${response.status}`);
        }

        const data = await response.json();
        if (requestId !== latestRequestId) {
            return;
        }

        currentPage = nextPage;
        displayedIssues += data.items.length;

        renderExplorer(data.items, true);

        explorerStatus.textContent =`Showing ${displayedIssues} of ${totalIssues} matching issues`;

        loadMore.hidden = data.items.length === 0 || displayedIssues >= totalIssues || displayedIssues >= 1000;

    }
    catch (error) {
        if (requestId === latestRequestId) {
            explorerStatus.textContent = error.message;
        }
    }
    finally {
        if (requestId === latestRequestId) {
            isLoadingMore = false;
            loadMore.disabled = false;
            loadMore.textContent = "Load More";
        }
    }
}