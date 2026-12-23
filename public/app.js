const $ = id => document.getElementById(id);
let template = "blush";
const form = $("letterForm");
const fields = ["recipient","sender","message","color","font"];
function updatePreview(){
  $("previewTo").textContent = $("recipient").value || "Someone special";
  $("previewMessage").textContent = $("message").value || "Your words will appear here, just as they will in the finished letter.";
  $("previewFrom").textContent = $("sender").value ? `With love, ${$("sender").value}` : "With love,";
  $("paper").style.setProperty("--accent", $("color").value);
  const font = $("font").value;
  $("paper").style.fontFamily = font==="script" ? "'Dancing Script',cursive" : font==="clean" ? "'DM Sans',sans-serif" : "'Playfair Display',serif";
  $("paper").style.background = ({blush:"#fffdf8",classic:"#fff8e9",lavender:"#fbf8ff",night:"#f0eafa"})[template];
  $("paper").style.color = template==="night" ? "#4b405e" : "#68545a";
  document.documentElement.style.setProperty("--accent",$("color").value);
}
fields.forEach(id => $(id).addEventListener("input", updatePreview));
document.querySelectorAll(".template").forEach(btn => btn.addEventListener("click",()=>{
  document.querySelectorAll(".template").forEach(b=>b.classList.remove("selected"));
  btn.classList.add("selected"); template=btn.dataset.template; updatePreview();
}));
function listFiles(){
  const photos=[...$("photos").files].map(f=>f.name);
  const music=$("music").files[0]?.name;
  $("uploadNames").textContent=[...photos,music].filter(Boolean).join(" · ");
}
$("photos").addEventListener("change",listFiles); $("music").addEventListener("change",listFiles);
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const btn=$("publish"); btn.disabled=true; btn.textContent="Sealing your letter…";
  try{
    const fd=new FormData();
    fd.append("letter",JSON.stringify({recipient:$("recipient").value,sender:$("sender").value,message:$("message").value,template,color:$("color").value,font:$("font").value}));
    [...$("photos").files].slice(0,6).forEach(f=>fd.append("files",f));
    if($("music").files[0]) fd.append("files",$("music").files[0]);
    const response=await fetch("/api/letters",{method:"POST",body:fd});
    const data=await response.json(); if(!response.ok) throw new Error(data.error||"Could not publish.");
    $("shareUrl").value=data.url; $("openLetter").href=data.url; $("qr").innerHTML="";
    if(window.QRCode) new QRCode($("qr"),{text:data.url,width:150,height:150,colorDark:"#503941",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});
    $("resultModal").classList.add("show"); $("resultModal").setAttribute("aria-hidden","false");
  }catch(err){alert(err.message)}
  finally{btn.disabled=false;btn.innerHTML='Seal my letter <span>♥</span>'}
});
$("copyLink").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("shareUrl").value);$("copyLink").textContent="Copied!";setTimeout(()=>$("copyLink").textContent="Copy",1600)}catch{ $("shareUrl").select(); document.execCommand("copy"); $("copyLink").textContent="Copied!"}});
$("closeModal").addEventListener("click",()=>{$("resultModal").classList.remove("show");$("resultModal").setAttribute("aria-hidden","true")});
$("resultModal").addEventListener("click",e=>{if(e.target===$("resultModal"))$("closeModal").click()});
updatePreview();
