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
        id : Date.now(),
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