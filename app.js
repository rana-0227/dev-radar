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

function renderItems(){
        itemList.innerHTML = "";

        for (const item of savedItems){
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

function saveItems(){
    localStorage.setItem(storageKey,JSON.stringify(savedItems));
}