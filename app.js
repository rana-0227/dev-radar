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
    const valueURL = getURL.value;
    const valueComments = Number(getComments.value);
    const valueNote = getNote.value;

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
            card.textContent = `Title: ${item.title}
                                Repo: ${item.repo || "Manual Entry"}
                                Language: ${item.language}
                                Status: ${item.status}
                                Comments: ${item.comments}
                                Updated At: ${item.updatedAt}`;
            if(item.note){
                card.textContent += ` Note: ${item.note}`
            }
            if(item.url){
                card.textContent += ` URL: ${item.url}`
            }
            itemList.append(card);
        }
    }

function saveItems(){
    localStorage.setItem(storageKey,JSON.stringify(savedItems));
}