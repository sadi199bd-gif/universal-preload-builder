const $ = id => document.getElementById(id);
let boot = null, profile = null;

function humanSize(n){if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(2)+" MB"}
function addFact(label,value){return `<div class="fact"><small>${label}</small><strong>${escapeHtml(String(value))}</strong></div>`}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function setStatus(msg,kind="wait"){ $("status").innerHTML=`<span class="dot" style="background:${kind==="ok"?"#76e0c2":kind==="bad"?"#ff8d8d":"#f3c879"}"></span>${escapeHtml(msg)}` }
function renderBoot(){
  const b=boot;
  $("bootInfo").textContent=`${b.file.name} · ${humanSize(b.file.size)}`;
  $("bootFacts").innerHTML=
    addFact("File size",humanSize(b.file.size))+addFact("Boot magic",b.header)+
    addFact("Header format",b.version)+addFact("Page size",b.pageSize)+
    addFact("Kernel architecture",b.arch)+addFact("Kernel version",b.kernelVersion);
  renderReport();
}
function renderReport(){
  if(!boot){$("report").innerHTML='<div class="empty">Select a boot image to see the report.</div>';return}
  const b=boot;
  const rows=[
    ["Selected file",b.file.name],["File size",humanSize(b.file.size)],
    ["Android boot magic",b.header],["Header format",b.version],
    ["Page size",b.pageSize],["Kernel architecture",b.arch],
    ["Kernel version",b.kernelVersion],["Profile JSON",profile?profile.status:"Not provided"],
    ["Profile fields",profile?profile.keys.join(", ")||"No top-level keys":"—"],
    ["Analysis scope","Read-only metadata inspection"]
  ];
  $("report").innerHTML=rows.map(([k,v])=>`<div class="result-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(String(v))}</strong></div>`).join("");
}
function u32(view,offset){return offset+4<=view.byteLength?view.getUint32(offset,true):0}
async function readBoot(file){
  if(file.size<64){setStatus("File is too small to be a normal Android boot image.","bad");return}
  setStatus("Reading boot image metadata locally…");
  // Read only a bounded prefix; the selected file is never uploaded.
  const buf=await file.slice(0,Math.min(file.size,2*1024*1024)).arrayBuffer();
  const bytes=new Uint8Array(buf), view=new DataView(buf);
  const magicText=String.fromCharCode(...bytes.slice(0,8));
  const isAndroid=magicText==="ANDROID!";
  const magic=Array.from(bytes.slice(0,8)).map(x=>x.toString(16).padStart(2,"0")).join(" ");
  let version="Unrecognized", pageSize="Unknown", kernelOffset=0, kernelSize=0;
  if(isAndroid){
    // Legacy v0-v2 header fields.
    const legacyVersion=u32(view,40), legacyPage=u32(view,36), legacyKernel=u32(view,8);
    if(legacyPage>=512 && legacyPage<=65536 && (legacyPage&(legacyPage-1))===0 && legacyKernel>0){
      version=legacyVersion<=2?`Legacy header v${legacyVersion}`:"Legacy-style header (version field unusual)";
      pageSize=legacyPage+" bytes";kernelOffset=legacyPage;kernelSize=legacyKernel;
    }else{
      // Modern v3/v4 boot images use a 4096-byte header page.
      const modernKernel=u32(view,8);
      if(modernKernel>0){version="Modern header (v3/v4 family; exact version not inferred)";pageSize="4096 bytes (assumed)";kernelOffset=4096;kernelSize=modernKernel;}
      else {version="ANDROID! magic; header layout not recognized";}
    }
  }
  let arch="Not identified", kernelVersion="Not found in inspected bytes";
  if(kernelOffset>0 && kernelOffset<buf.byteLength){
    const k=bytes.slice(kernelOffset,Math.min(buf.byteLength,kernelOffset+Math.min(kernelSize||1024*1024,1024*1024)));
    // Linux arm64 Image header has the little-endian magic 'ARM\x64' at offset 0x38.
    if(k.length>=0x3c && k[0x38]===0x41 && k[0x39]===0x52 && k[0x3a]===0x4d && k[0x3b]===0x64) arch="ARM64 (Image signature detected)";
    const text=new TextDecoder("latin1").decode(k);
    const match=text.match(/Linux version\s+([0-9]+\.[0-9]+(?:\.[0-9]+)?[^\s]*)/);
    if(match)kernelVersion=match[1];
  }
  if(!isAndroid){version="Not an Android boot image (magic mismatch)";}
  boot={file,magic,header:isAndroid?"ANDROID! found":"ANDROID! not found",version,pageSize,arch,kernelVersion};
  renderBoot();
  setStatus(isAndroid?"Android boot magic found. Header and kernel metadata inspected where recognizable.":"File selected, but standard Android boot magic was not detected.",isAndroid?"ok":"bad");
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
function setupDrop(id,handler){
  const el=$(id);
  ["dragenter","dragover"].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.add("drag")}));
  ["dragleave","drop"].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.remove("drag")}));
  el.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)handler(f)});
}
setupDrop("bootDrop",f=>readBoot(f));
setupDrop("profileDrop",f=>readProfile(f));
$("resetBtn").addEventListener("click",()=>{
  boot=profile=null;$("bootFile").value="";$("profileFile").value="";
  $("bootInfo").textContent="No boot image selected";$("profileInfo").textContent="No profile selected";
  $("profilePreview").textContent="Profile preview will appear here.";$("bootFacts").innerHTML="";
  $("profileInfo").style.color="";$("report").innerHTML='<div class="empty">Your analysis results will appear here.</div>';
  setStatus("Select a boot image to begin analysis.");
});
