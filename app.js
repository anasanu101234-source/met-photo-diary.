(() => {
  "use strict";
  const DB_NAME = "met-photo-diary";
  const DB_VERSION = 1;
  const STORE = "memories";
  let db;
  let viewDate = new Date();
  let selectedDate = dateKey(new Date());
  let activeMemory = null;
  let toastTimer;

  const $ = id => document.getElementById(id);
  const els = {
    monthTitle: $("monthTitle"), calendarGrid: $("calendarGrid"),
    selectedDateTitle: $("selectedDateTitle"), photoGrid: $("photoGrid"),
    emptyState: $("emptyState"), photoModal: $("photoModal"),
    addModal: $("addModal"), modalImage: $("modalImage"),
    captionInput: $("captionInput"), yearSelect: $("yearSelect"),
    yearTitle: $("yearTitle"), yearSummary: $("yearSummary"),
    yearGrid: $("yearGrid"), galleryInput: $("galleryInput"),
    cameraInput: $("cameraInput"), restoreInput: $("restoreInput")
  };

  function dateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function parseDate(key) { const [y,m,d] = key.split("-").map(Number); return new Date(y,m-1,d); }
  function monthName(d, style="long") { return d.toLocaleDateString(undefined,{month:style}); }
  function openDB() {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE)) {
          const store = database.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});
          store.createIndex("date","date",{unique:false});
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function requestResult(req) {
    return new Promise((resolve,reject) => { req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
  }
  async function allMemories() {
    const tx = db.transaction(STORE,"readonly");
    return requestResult(tx.objectStore(STORE).getAll());
  }
  async function addMemory(memory) {
    const tx = db.transaction(STORE,"readwrite");
    await requestResult(tx.objectStore(STORE).add(memory));
  }
  async function updateMemory(memory) {
    const tx = db.transaction(STORE,"readwrite");
    await requestResult(tx.objectStore(STORE).put(memory));
  }
  async function removeMemory(id) {
    const tx = db.transaction(STORE,"readwrite");
    await requestResult(tx.objectStore(STORE).delete(id));
  }
  function showToast(message) {
    const t=$("toast"); t.textContent=message; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),2400);
  }
  function openModal(el) { el.classList.add("open"); el.setAttribute("aria-hidden","false"); }
  function closeModal(el) { el.classList.remove("open"); el.setAttribute("aria-hidden","true"); }
  function blobUrl(blob) { return URL.createObjectURL(blob); }

  async function render() {
    const memories = await allMemories();
    renderCalendar(memories);
    renderSelectedDay(memories);
    renderYear(memories);
  }
  function renderCalendar(memories) {
    const y=viewDate.getFullYear(), m=viewDate.getMonth();
    els.monthTitle.textContent=`${monthName(viewDate)} ${y}`;
    const first=new Date(y,m,1);
    const offset=(first.getDay()+6)%7;
    const start=new Date(y,m,1-offset);
    const counts=new Set(memories.map(x=>x.date));
    els.calendarGrid.innerHTML="";
    for(let i=0;i<42;i++) {
      const d=new Date(start); d.setDate(start.getDate()+i);
      const key=dateKey(d), b=document.createElement("button");
      b.className="day-cell"+(d.getMonth()!==m?" other":"")+(key===selectedDate?" selected":"")+(key===dateKey(new Date())?" today":"");
      b.type="button"; b.setAttribute("aria-label",d.toDateString());
      const num=document.createElement("span"); num.textContent=d.getDate(); b.append(num);
      if(counts.has(key)){const dot=document.createElement("i");dot.className="day-dot";b.append(dot);}
      b.addEventListener("click",()=>{selectedDate=key;viewDate=new Date(d.getFullYear(),d.getMonth(),1);render();});
      els.calendarGrid.append(b);
    }
  }
  function renderSelectedDay(memories) {
    const d=parseDate(selectedDate);
    els.selectedDateTitle.textContent=d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
    const list=memories.filter(x=>x.date===selectedDate).sort((a,b)=>a.created-b.created);
    els.photoGrid.innerHTML=""; els.emptyState.style.display=list.length?"none":"block";
    list.forEach(memory=>{
      const card=document.createElement("article");card.className="memory-card";
      const img=document.createElement("img");img.src=blobUrl(memory.image);img.alt=memory.caption||"A saved memory";img.loading="lazy";
      const cap=document.createElement("div");cap.className="memory-caption"+(!memory.caption?" empty":"");cap.textContent=memory.caption||"Add a note…";
      card.append(img,cap);card.addEventListener("click",()=>editMemory(memory));els.photoGrid.append(card);
    });
  }
  function renderYear(memories) {
    const years=new Set(memories.map(m=>Number(m.date.slice(0,4))));
    years.add(new Date().getFullYear());
    const sorted=[...years].sort((a,b)=>b-a);
    const current=Number(els.yearSelect.value)||new Date().getFullYear();
    els.yearSelect.innerHTML="";
    sorted.forEach(y=>{const o=document.createElement("option");o.value=y;o.textContent=y;els.yearSelect.append(o);});
    const chosen=sorted.includes(current)?current:sorted[0];els.yearSelect.value=chosen;
    els.yearTitle.textContent=`${chosen}, in moments`;
    const yearMemories=memories.filter(m=>Number(m.date.slice(0,4))===chosen);
    const days=new Set(yearMemories.map(m=>m.date)).size;
    els.yearSummary.textContent=`${yearMemories.length} ${yearMemories.length===1?"photo":"photos"} · ${days} ${days===1?"day":"days"} remembered`;
    els.yearGrid.innerHTML="";
    for(let month=0;month<12;month++){
      const items=yearMemories.filter(m=>Number(m.date.slice(5,7))===month+1).sort((a,b)=>a.date.localeCompare(b.date));
      const tile=document.createElement("button");tile.className="month-tile";tile.type="button";
      if(items.length){
        const img=document.createElement("img");img.src=blobUrl(items[0].image);img.alt=`${monthName(new Date(chosen,month,1))} memory`;
        tile.append(img);
      } else {
        const blank=document.createElement("div");blank.style.cssText="aspect-ratio:1;border-radius:7px;background:#eee8dc;display:grid;place-items:center;color:#b5a88f;font:20px Georgia";
        blank.textContent="·";tile.append(blank);
      }
      const name=document.createElement("strong");name.textContent=monthName(new Date(chosen,month,1));
      const count=document.createElement("small");count.textContent=`${items.length} ${items.length===1?"photo":"photos"}`;
      tile.append(name,count);tile.addEventListener("click",()=>{viewDate=new Date(chosen,month,1);selectedDate=dateKey(new Date(chosen,month,1));render();$("daySection").scrollIntoView({behavior:"smooth"});});
      els.yearGrid.append(tile);
    }
  }
  function editMemory(memory) {
    activeMemory=memory;els.modalImage.src=blobUrl(memory.image);els.captionInput.value=memory.caption||"";openModal(els.photoModal);
  }
  async function processFiles(fileList) {
    const files=[...fileList].filter(f=>f.type.startsWith("image/"));
    if(!files.length)return;
    let added=0;
    for(const file of files) {
      try {
        // Keep original image bytes. No artificial daily photo limit.
        await addMemory({date:selectedDate,image:file,caption:"",created:Date.now()+added});
        added++;
      } catch(err) {
        console.error(err);
        showToast("Storage is full or unavailable. Export a backup or free space.");
        break;
      }
    }
    await render();
    showToast(added?`${added} ${added===1?"photo":"photos"} added to your day`:"No photos added");
  }
  async function exportBackup() {
    try {
      const memories=await allMemories();
      const entries=[];
      for(const m of memories) entries.push({date:m.date,caption:m.caption||"",created:m.created,mime:m.image.type||"image/jpeg",data:await blobToDataURL(m.image)});
      const blob=new Blob([JSON.stringify({app:"met",version:1,exported:new Date().toISOString(),memories:entries})],{type:"application/json"});
      const url=URL.createObjectURL(blob), a=document.createElement("a");
      a.href=url;a.download=`met-backup-${dateKey(new Date())}.json`;a.click();URL.revokeObjectURL(url);
      showToast("Backup created");
    } catch(e) { console.error(e);showToast("Could not create backup"); }
  }
  function blobToDataURL(blob) {
    return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
  }
  async function restoreBackup(file) {
    try {
      const data=JSON.parse(await file.text());
      if(data.app!=="met"||!Array.isArray(data.memories))throw new Error("Not a met backup");
      let restored=0;
      for(const item of data.memories) {
        const response=await fetch(item.data);
        const image=await response.blob();
        await addMemory({date:item.date,image,caption:item.caption||"",created:item.created||Date.now()});
        restored++;
      }
      await render();showToast(`${restored} photos restored`);
    } catch(e) { console.error(e);showToast("That backup file could not be restored"); }
  }
  function today() { const d=new Date();viewDate=new Date(d.getFullYear(),d.getMonth(),1);selectedDate=dateKey(d);render(); }
  function initEvents() {
    $("prevMonth").addEventListener("click",()=>{viewDate.setMonth(viewDate.getMonth()-1);selectedDate=dateKey(new Date(viewDate.getFullYear(),viewDate.getMonth(),1));render();});
    $("nextMonth").addEventListener("click",()=>{viewDate.setMonth(viewDate.getMonth()+1);selectedDate=dateKey(new Date(viewDate.getFullYear(),viewDate.getMonth(),1));render();});
    $("todayBtn").addEventListener("click",today);
    $("addPhotoBtn").addEventListener("click",()=>openModal(els.addModal));
    $("heroAddBtn").addEventListener("click",()=>openModal(els.addModal));
    document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{
      document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));
      btn.classList.add("active");
      const target=btn.dataset.target;
      if(target==="top") window.scrollTo({top:0,behavior:"smooth"});
      else document.getElementById(target)?.scrollIntoView({behavior:"smooth",block:"start"});
    }));
    $("chooseCamera").addEventListener("click",()=>{closeModal(els.addModal);els.cameraInput.click();});
    $("chooseGallery").addEventListener("click",()=>{closeModal(els.addModal);els.galleryInput.click();});
    els.cameraInput.addEventListener("change",e=>{processFiles(e.target.files);e.target.value="";});
    els.galleryInput.addEventListener("change",e=>{processFiles(e.target.files);e.target.value="";});
    document.querySelectorAll(".close-modal").forEach(b=>b.addEventListener("click",()=>{closeModal(els.photoModal);closeModal(els.addModal);}));
    [els.photoModal,els.addModal].forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m);}));
    $("saveCaptionBtn").addEventListener("click",async()=>{if(!activeMemory)return;activeMemory.caption=els.captionInput.value.trim();await updateMemory(activeMemory);closeModal(els.photoModal);await render();showToast("Note saved");});
    $("deletePhotoBtn").addEventListener("click",async()=>{if(!activeMemory)return;if(confirm("Delete this photo and its caption?")){await removeMemory(activeMemory.id);activeMemory=null;closeModal(els.photoModal);await render();showToast("Photo deleted");}});
    $("backupBtn").addEventListener("click",exportBackup);
    $("yearSelect").addEventListener("change",render);
    $("restoreInput").addEventListener("change",e=>{if(e.target.files[0])restoreBackup(e.target.files[0]);e.target.value="";});
    $("footerYear").textContent=new Date().getFullYear();
    $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
    // Long-pressing backup button also offers restore.
    $("backupBtn").addEventListener("contextmenu",e=>{e.preventDefault();els.restoreInput.click();});
  }
  async function start() {
    try { db=await openDB();initEvents();await render(); }
    catch(e) { console.error(e);showToast("Your browser does not support local photo storage."); }
    if("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./service-worker.js").catch(console.warn);
    }
  }
  start();
})();