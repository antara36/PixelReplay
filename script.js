(() => {
"use strict";
const N=16, KEY="pixelReplay.studio.v1", DEFAULT="#F26B5B", INTERVAL=110;
const $=id=>document.getElementById(id), grid=$("pixelGrid");
let board=Array(N*N).fill(null), undoStack=[], redoStack=[], actionLog=[];
let color=DEFAULT, tool="brush", stroke=null, visited=null, replaying=false;
let timer=null, token=0, speed=1, replayIndex=0, toastTimer=null, replaySnapshot=null, cells=[];

function makeGrid(){const f=document.createDocumentFragment();cells=[];for(let r=0;r<N;r++){const row=document.createElement("div");row.className="pixel-row";row.setAttribute("role","row");for(let col=0;col<N;col++){const i=r*N+col;const c=document.createElement("div");c.className="pixel";c.dataset.index=i;c.setAttribute("role","gridcell");c.setAttribute("aria-label",`Row ${r+1}, column ${col+1}, blank`);c.draggable=false;cells[i]=c;row.append(c)}f.append(row)}grid.replaceChildren(f)}
function paint(i,v){board[i]=v;const c=cells[i];if(c){c.style.backgroundColor=v||"";c.setAttribute("aria-label",`Row ${Math.floor(i/N)+1}, column ${i%N+1}, ${v||"blank"}`)}}
function render(){board.forEach((v,i)=>paint(i,v));stats()}
function stats(){ $("pixelCount").textContent=`${board.filter(Boolean).length} / 256 COLORED PIXELS`; $("historyCount").textContent=`${undoStack.length} edits`; $("undoButton").disabled=replaying||!undoStack.length;$("redoButton").disabled=replaying||!redoStack.length;$("clearButton").disabled=replaying||!board.some(Boolean);$("replayButton").disabled=replaying||!actionLog.length;$("exportButton").disabled=replaying}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2100)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({version:1,board,undoStack,redoStack,actionLog}))}catch(e){toast("Couldn't save artwork in this browser.");console.error("PixelReplay save failed",e)}}
function validAction(a){return a&&Array.isArray(a.changes)&&a.changes.every(c=>Number.isInteger(c.index)&&c.index>=0&&c.index<N*N&&(c.before===null||/^#[0-9a-f]{6}$/i.test(c.before))&&(c.after===null||/^#[0-9a-f]{6}$/i.test(c.after)))}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(!s||s.version!==1||!Array.isArray(s.board)||s.board.length!==N*N)return;board=s.board.map(v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:null);undoStack=Array.isArray(s.undoStack)?s.undoStack.filter(validAction):[];redoStack=Array.isArray(s.redoStack)?s.redoStack.filter(validAction):[];actionLog=Array.isArray(s.actionLog)?s.actionLog.filter(validAction):[]}catch(e){console.warn("Saved artwork could not be loaded",e)}}
function record(a){if(!a.changes.length)return;undoStack.push(a);redoStack=[];actionLog.push(a);stats();persist()}
function indexOf(target){const c=target.closest(".pixel");return c&&grid.contains(c)?Number(c.dataset.index):-1}
function chosen(){return tool==="eraser"?null:color}
function visit(i){if(!stroke||i<0||i>=board.length||visited.has(i))return;visited.add(i);const before=board[i],after=stroke.color;if(before===after)return;stroke.changes.push({index:i,before,after});paint(i,after);stats()}
function start(i,pid){if(replaying||i<0)return;stroke={color:chosen(),changes:[],pointerId:pid};visited=new Set();visit(i);try{grid.setPointerCapture(pid)}catch(_){}}
function finish(){if(!stroke)return;const a={type:"stroke",changes:stroke.changes.map(c=>({...c}))};stroke=null;visited=null;if(a.changes.length)record(a);else stats()}
grid.addEventListener("pointerdown",e=>{if(e.button!==0||replaying)return;const i=indexOf(e.target);if(i<0)return;e.preventDefault();start(i,e.pointerId)});
grid.addEventListener("pointermove",e=>{if(!stroke||stroke.pointerId!==e.pointerId||replaying)return;const el=document.elementFromPoint(e.clientX,e.clientY);if(el)visit(indexOf(el))});
grid.addEventListener("pointerup",e=>{if(stroke&&stroke.pointerId===e.pointerId)finish()});
grid.addEventListener("pointercancel",e=>{if(stroke&&stroke.pointerId===e.pointerId)finish()});
grid.addEventListener("lostpointercapture",()=>{if(stroke)finish()});
window.addEventListener("pointerup",()=>{if(stroke)finish()});
function inverseOf(a){return {type:"undo",changes:a.changes.map(c=>({index:c.index,before:c.after,after:c.before}))}}
function undo(){if(replaying||!undoStack.length)return;const a=undoStack.pop();a.changes.forEach(c=>paint(c.index,c.before));redoStack.push(a);actionLog.push(inverseOf(a));stats();persist()}
function redo(){if(replaying||!redoStack.length)return;const a=redoStack.pop();a.changes.forEach(c=>paint(c.index,c.after));undoStack.push(a);actionLog.push(a);stats();persist()}
$("undoButton").addEventListener("click",undo);$("redoButton").addEventListener("click",redo);
document.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==="z"){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&k==="y"){e.preventDefault();redo()}else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&k==="b"){tool="brush";tools()}else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&k==="e"){tool="eraser";tools()}});
function tools(){document.querySelectorAll("[data-tool]").forEach(b=>{const on=b.dataset.tool===tool;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});$("activeToolLabel").textContent=tool.toUpperCase()+" TOOL"}
document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>{if(replaying)return;tool=b.dataset.tool;tools()}));
$("palette").addEventListener("click",e=>{const b=e.target.closest(".swatch");if(!b||replaying)return;color=b.dataset.color;$("customColor").value=color;$("selectedHex").textContent=color;document.querySelectorAll(".swatch").forEach(s=>s.classList.toggle("selected",s===b));tool="brush";tools()});
$("customColor").addEventListener("input",e=>{if(replaying)return;color=e.target.value.toUpperCase();$("selectedHex").textContent=color;document.querySelectorAll(".swatch").forEach(s=>s.classList.remove("selected"));tool="brush";tools()});
function stopReplay(message="Replay stopped."){if(!replaying)return;replaying=false;token++;clearTimeout(timer);timer=null;if(replaySnapshot){board=replaySnapshot;replaySnapshot=null;render()}grid.classList.remove("locked");$("stopReplayButton").disabled=true;$("progressText").textContent="STOPPED";$("replayMessage").textContent=message;stats()}
function step(t){if(!replaying||t!==token)return;if(replayIndex>=actionLog.length){replaying=false;timer=null;replaySnapshot=null;grid.classList.remove("locked");$("stopReplayButton").disabled=true;$("progressText").textContent="COMPLETE";$("progressBar").style.width="100%";$("replayMessage").textContent="Replay complete — your artwork has been rebuilt.";stats();return}actionLog[replayIndex].changes.forEach(c=>paint(c.index,c.after));replayIndex++;$("progressBar").style.width=`${replayIndex/actionLog.length*100}%`;$("progressText").textContent=`${replayIndex} / ${actionLog.length}`;$("replayMessage").textContent=`Replaying stroke ${replayIndex} of ${actionLog.length}…`;timer=setTimeout(()=>step(t),INTERVAL/speed)}
function replay(){if(replaying||!actionLog.length)return;finish();replaying=true;const t=++token;replayIndex=0;replaySnapshot=board.slice();board=Array(N*N).fill(null);render();grid.classList.add("locked");$("stopReplayButton").disabled=false;$("progressBar").style.width="0%";$("progressText").textContent=`0 / ${actionLog.length}`;$("replayMessage").textContent="Rebuilding your artwork…";stats();step(t)}
$("replayButton").addEventListener("click",replay);$("stopReplayButton").addEventListener("click",()=>stopReplay());
document.querySelectorAll("[data-speed]").forEach(b=>b.addEventListener("click",()=>{speed=Number(b.dataset.speed);document.querySelectorAll("[data-speed]").forEach(x=>{const on=x===b;x.classList.toggle("active",on);x.setAttribute("aria-pressed",String(on))});$("speedLabel").textContent=speed+"×";if(replaying){clearTimeout(timer);const current=token;timer=setTimeout(()=>step(current),INTERVAL/speed)}}));
$("clearButton").addEventListener("click",()=>{if(replaying)return;finish();const changes=[];board.forEach((v,i)=>{if(v)changes.push({index:i,before:v,after:null})});if(!changes.length)return;board=Array(N*N).fill(null);render();record({type:"clear",changes});toast("Board cleared. You can undo this action.")});
$("exportButton").addEventListener("click",()=>{const scale=24,c=document.createElement("canvas");c.width=c.height=N*scale;const x=c.getContext("2d");if(!x){toast("PNG export is unavailable.");return}board.forEach((v,i)=>{if(v){x.fillStyle=v;x.fillRect(i%N*scale,Math.floor(i/N)*scale,scale,scale)}});const a=document.createElement("a");a.download="pixelreplay-artwork.png";a.href=c.toDataURL("image/png");a.click()});
makeGrid();load();render();tools();persist();
})();