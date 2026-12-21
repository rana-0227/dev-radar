const getForm = document.getElementById("issue-form");
const getTitle = document.getElementById("title-input");
const getRepo = document.getElementById("repo-input");
const getLang = document.getElementById("lang-select");
const getStatus = document.getElementById("status-select");

getForm.addEventListener("submit" , function(event){
    event.preventDefault();

    const valueTitle = getTitle.value.trim();
    const valueRepo = getRepo.value.trim();
    const valueLang = getLang.value;
    const valueStatus = getStatus.value;

    const newSearch = {
        id : Date.now(),
        title : valueTitle,
        repo : valueRepo,
        url : "",
        language : valueLang,
        comments : 0,
        updatedAt : new Date().toISOString().slice(0,10),
        status : valueStatus,
        note : ""
    }

    console.log(newSearch);

    getForm.reset();
})