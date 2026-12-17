const $ = id => document.getElementById(id);
let boot = null, profile = null;

function humanSize(n){if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(2)+" MB"}
function addFact(label,value){return `<div class="fact"><small>${label}</small><strong>${value}</strong></div>`}
function setStatus(msg,kind="wait"){ $("status").innerHTML=`<span class="dot" style="background:${kind==="ok"?"#76e0c2":kind==="bad"?"#ff8d8d":"#f3c879"}"></span>${msg}` }
function renderBoot(){
  const b=boot;
  $("bootInfo").textContent=`${b.file.name} · ${humanSize(b.file.size)}`;
  $("bootFacts").innerHTML=addFact("File size",humanSize(b.file.size))+addFact("Magic",b.magic)+addFact("Android boot header",b.header)+addFact("Header version",b.version);
  renderReport();
}
function renderReport(){
  if(!boot){$("report").innerHTML='<div class="empty">Select a boot image to see the report.</div>';return}
  const b=boot;
  const rows=[
    ["Selected file",b.file.name],["File size",humanSize(b.file.size)],
    ["First 8 bytes",b.magic],["Android boot magic",b.header],
    ["Detected header version",b.version],["Profile JSON",profile?profile.status:"Not provided"],
    ["Profile fields",profile?profile.keys.join(", ")||"No top-level keys":"—"],
    ["Analysis scope","Metadata only"]
  ];
  $("report").innerHTML=rows.map(([k,v])=>`<div class="result-row"><span>${k}</span><strong>${v}</strong></div>`).join("");
}
async function readBoot(file){
  const buf=await file.slice(0,4096).arrayBuffer(), bytes=new Uint8Array(buf);
  const ascii=Array.from(bytes.slice(0,8)).map(x=>x>=32&&x<=126?String.fromCharCode(x):".").join("");
  const magic=Array.from(bytes.slice(0,8)).map(x=>x.toString(16).padStart(2,"0")).join(" ");
  const header=ascii.startsWith("ANDROID!")?"ANDROID! magic found":"ANDROID! magic not found";
  let version="Unknown / not parsed";
  if(ascii.startsWith("ANDROID!")){
    const u=new DataView(buf);
    const v=u.getUint32(40,true);
    version=v<=4?`Possible v${v} (header field heuristic)`:"Unknown";
  }
  boot={file,magic,header,version};
  renderBoot();
  setStatus(ascii.startsWith("ANDROID!")?"Boot image magic detected. Metadata inspection complete.":"File selected, but standard Android boot magic was not detected.",ascii.startsWith("ANDROID!")?"ok":"bad");
}
async function readProfile(file){
  try{
    const raw=await file.text(), data=JSON.parse(raw);
    if(!data||Array.isArray(data)||typeof data!=="object")throw new Error("Top-level JSON must be an object.");
    profile={status:"Valid JSON object",keys:Object.keys(data)};
    $("profileInfo").textContent=`${file.name} · ${humanSize(file.size)} · Valid JSON`;
    $("profilePreview").textContent=JSON.stringify(data,null,2).slice(0,2500);
    $("profileInfo").style.color="#76e0c2";
  }catch(e){
    profile={status:"Invalid JSON: "+e.message,keys:[]};
    $("profileInfo").textContent=`${file.name} · Invalid JSON`;
    $("profileInfo").style.color="#ff9e9e";
    $("profilePreview").textContent=e.message;
  }
  renderReport();
}
$("bootFile").addEventListener("change",e=>{if(e.target.files[0])readBoot(e.target.files[0])});
$("profileFile").addEventListener("change",e=>{if(e.target.files[0])readProfile(e.target.files[0])});
function setupDrop(id,inputId,handler){
  const el=$(id);
  ["dragenter","dragover"].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.add("drag")}));
  ["dragleave","drop"].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.remove("drag")}));
  el.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)handler(f)});
}
setupDrop("bootDrop","bootFile",f=>readBoot(f));
setupDrop("profileDrop","profileFile",f=>readProfile(f));
$("resetBtn").addEventListener("click",()=>{
  boot=profile=null;$("bootFile").value="";$("profileFile").value="";
  $("bootInfo").textContent="No boot image selected";$("profileInfo").textContent="No profile selected";
  $("profilePreview").textContent="Profile preview will appear here.";$("bootFacts").innerHTML="";
  $("profileInfo").style.color="";$("report").innerHTML='<div class="empty">Your analysis results will appear here.</div>';
  setStatus("Select a boot image to begin analysis.");
});
