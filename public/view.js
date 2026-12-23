const id=location.pathname.split("/").filter(Boolean).pop();
const $=id=>document.getElementById(id);
(async()=>{
 try{
  const res=await fetch(`/api/letters/${encodeURIComponent(id)}`); if(!res.ok) throw new Error("This letter may have been removed or the link is incorrect.");
  const letter=await res.json();
  $("readerTo").textContent=`Dear ${letter.recipient},`;
  $("readerMessage").textContent=letter.message;
  $("readerFrom").textContent=letter.sender?`With love, ${letter.sender}`:"With love";
  const paper=document.querySelector(".reader-paper");
  paper.style.background=({blush:"#fffdf8",classic:"#fff8e9",lavender:"#fbf8ff",night:"#f0eafa"})[letter.template]||"#fffdf8";
  paper.style.setProperty("--accent",letter.color||"#b85c75");
  if(letter.font==="script") $("readerMessage").style.fontFamily="'Dancing Script',cursive";
  if(letter.font==="clean") $("readerMessage").style.fontFamily="'DM Sans',sans-serif";
  (letter.photos||[]).forEach(src=>{const img=document.createElement("img");img.src=src;img.alt="A photo included with this letter";$("readerPhotos").appendChild(img)});
  if(letter.music){const audio=$("audio");audio.src=letter.music;audio.hidden=false;audio.style.display="block";audio.style.width="100%";audio.style.maxWidth="320px";audio.style.margin="22px auto 0"}
  $("openButton").addEventListener("click",()=>{
    $("readerEnvelope").classList.add("open"); $("openButton").textContent="A little note, just for you ♥"; $("openButton").disabled=true;
    const audio=$("audio");if(audio.src)audio.play().catch(()=>{});
    $("readerHint").textContent="Take your time. These words are yours.";
  });
 }catch(e){$("readerTo").textContent="A little note is missing";$("readerMessage").textContent=e.message;$("openButton").hidden=true}
})();
