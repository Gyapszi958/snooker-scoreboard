const statKeys=["best_break","pot_success","missed_pots","positional_success","positional_attempts","safety_success","safety_attempts","live_pot_success","live_pot_attempts","balls_potted","total_points"];
function captureFrameBaseline(){const out={};for(const k of statKeys)out[k]=[...(g[k]||[0,0])];return out}
function restoreFrameBaseline(){if(!g.frame_stats_baseline)return;for(const k of statKeys)g[k]=[...(g.frame_stats_baseline[k]||[0,0])];}
const init=(p=["Player 1","Player 2"],reds=15)=>({players:p,scores:[0,0],frames:[0,0],starter:0,current_player:0,current_break:0,best_break:[0,0],starting_reds:reds,reds_remaining:reds,next_ball:"red",clearance_started:false,pot_success:[0,0],missed_pots:[0,0],positional_success:[0,0],positional_attempts:[0,0],pending_position_player:null,free_ball_pending:false,free_ball_target:null,frame_number:1,frame_started:false,safety_success:[0,0],safety_attempts:[0,0],pending_safety_player:null,live_pot_success:[0,0],live_pot_attempts:[0,0],balls_potted:[0,0],total_points:[0,0],frame_stats_baseline:null});
const savedState=localStorage.getItem("snooker-v2");
let g;try{g=savedState?JSON.parse(savedState):init()}catch{g=init()}
g.starting_reds=g.starting_reds||15;
let hist=[],msg="Match started!",fallenCount=0,foulReplay=null;
g.frame_started=!!g.frame_started;g.safety_success=g.safety_success||[0,0];g.safety_attempts=g.safety_attempts||[0,0];g.pending_safety_player=g.pending_safety_player??null;g.live_pot_success=g.live_pot_success||[0,0];g.live_pot_attempts=g.live_pot_attempts||[0,0];g.balls_potted=g.balls_potted||[0,0];g.total_points=g.total_points||[0,0];g.frame_stats_baseline=g.frame_stats_baseline||captureFrameBaseline();
const $=x=>document.getElementById(x);
function persist(){localStorage.setItem("snooker-v2",JSON.stringify(g))}
function resolveSafety(result){if(g.pending_safety_player!==null){const p=g.pending_safety_player;g.safety_attempts[p]++;if(result==="success")g.safety_success[p]++;g.pending_safety_player=null}}
function snap(){hist.push(JSON.stringify({game:g,replay:foulReplay}));if(hist.length>150)hist.shift()}
function endBreak(){let p=g.current_player;g.best_break[p]=Math.max(g.best_break[p],g.current_break);g.current_break=0}
function decided(){return g.reds_remaining===0&&g.next_ball===7&&Math.abs(g.scores[0]-g.scores[1])>7}
function closeFrame(){endBreak();let w=g.scores[0]>g.scores[1]?0:1,n=1-g.starter;msg=`Frame winner: ${g.players[w]} (${g.scores[0]}–${g.scores[1]}). Next break-off: ${g.players[n]}`;g.frames[w]++;Object.assign(g,{scores:[0,0],current_break:0,reds_remaining:g.starting_reds||15,next_ball:"red",clearance_started:false,pending_position_player:null,free_ball_pending:false,free_ball_target:null,starter:n,current_player:n,frame_number:g.frame_number+1,frame_started:false,pending_safety_player:null});g.frame_stats_baseline=captureFrameBaseline();foulReplay=null}
function pct(a,b){return b?Math.round(a/b*1000)/10:0}
function pointsOnTable(){
  if(g.reds_remaining>0)return g.reds_remaining*8+27;
  if(g.clearance_started&&Number.isInteger(g.next_ball))return Array.from({length:8-g.next_ball},(_,i)=>g.next_ball+i).reduce((a,b)=>a+b,0);
  return 27;
}
function livePotEligible(){const diff=g.scores[g.current_player]-g.scores[1-g.current_player];return diff<=pointsOnTable()}
function objectBallEnglish(){
  if(g.free_ball_pending)return "Free ball";
  if(g.next_ball==="red")return "Red";
  if(g.next_ball==="color")return "Colour";
  return ({2:"Yellow",3:"Green",4:"Brown",5:"Blue",6:"Pink",7:"Black",done:"Frame over"})[g.next_ball]||"—";
}
function playerOutOfReach(i){return g.scores[i]<g.scores[1-i]&&g.scores[1-i]-g.scores[i]>pointsOnTable()}
function target(){if(g.free_ball_pending)return"FREE BALL";if(g.next_ball==="red")return"PIROS";if(g.next_ball==="color")return"SZÍNES";return({2:"SÁRGA",3:"ZÖLD",4:"BARNA",5:"KÉK",6:"RÓZSASZÍN",7:"FEKETE",done:"FRAME VÉGE"})[g.next_ball]||"—"}
function legal(p){if(g.free_ball_pending){if(g.free_ball_target==="post-red-color")return p>=3&&p<=7;return Number.isInteger(g.free_ball_target)?p>g.free_ball_target:true}return(g.next_ball==="red"&&p===1)||(g.next_ball==="color"&&(p===1||p>=2&&p<=7))||(Number.isInteger(g.next_ball)&&p===g.next_ball)}
const cols=["#e53935","#fdd835","#43a047","#795548","#1976d2","#ec8bb5","#111"];
function render(){
  const remain=pointsOnTable(),diff=g.scores[g.current_player]-g.scores[1-g.current_player],situation=diff>0?`${esc(g.players[g.current_player])}: ${diff} ahead`:diff<0?`${esc(g.players[g.current_player])}: ${Math.abs(diff)} behind`:`${esc(g.players[g.current_player])}: level`;
  $("frame").innerHTML=`<div class="frame-title">FRAME ${g.frame_number}</div><div class="frame-score">${g.frames[0]} : ${g.frames[1]}</div><div class="frame-detail">Reds: ${g.reds_remaining}/${g.starting_reds||15}<br>Object ball: ${objectBallEnglish()}<br>Points remaining: ${remain}<br>${situation}</div>`;
  $("desktopScoreboard").innerHTML=`<div class="desktop-side ${playerOutOfReach(0)?"out-of-reach":""} ${g.current_player===0?"active-side":""}"><div class="desktop-name">${esc(g.players[0])}</div><div class="desktop-points">${g.scores[0]}</div><div class="desktop-break">Break: <strong>${g.current_player===0?g.current_break:0}</strong><br>Highest: <strong>${g.best_break[0]}</strong></div></div><div class="desktop-center"><div class="desktop-frame-label">FRAME ${g.frame_number}</div><div class="desktop-frames">${g.frames[0]} : ${g.frames[1]}</div><div class="desktop-detail">Reds: ${g.reds_remaining}/${g.starting_reds||15}<br>Object ball: ${objectBallEnglish()}<br>Points remaining: ${remain}<br>${situation}</div></div><div class="desktop-side right ${playerOutOfReach(1)?"out-of-reach":""} ${g.current_player===1?"active-side":""}"><div class="desktop-name">${esc(g.players[1])}</div><div class="desktop-points">${g.scores[1]}</div><div class="desktop-break">Break: <strong>${g.current_player===1?g.current_break:0}</strong><br>Highest: <strong>${g.best_break[1]}</strong></div></div>`;
  const playerCards=g.players.map((n,i)=>`<article class="player ${playerOutOfReach(i)?"out-of-reach":""} ${i===g.current_player?"active":""}"><div class="name">${esc(n)}</div><div class="score">${g.scores[i]}</div><div class="stats">Aktuális break: ${i===g.current_player?g.current_break:0}<br>Highest break: ${g.best_break[i]}</div></article>`);
  const matchStats=`<div class="match-stats"><b>Stats</b>${g.players.map((n,i)=>`<div class="mini-stat"><strong>${esc(n)}</strong><br>Pot success: ${g.pot_success[i]}/${g.pot_success[i]+g.missed_pots[i]} (${pct(g.pot_success[i],g.pot_success[i]+g.missed_pots[i])}%)<br>Positional success: ${g.positional_success[i]}/${g.positional_attempts[i]} (${pct(g.positional_success[i],g.positional_attempts[i])}%)<br>Live pot success: ${g.live_pot_success[i]}/${g.live_pot_attempts[i]} (${pct(g.live_pot_success[i],g.live_pot_attempts[i])}%)<br>Safety success: ${g.safety_success[i]}/${g.safety_attempts[i]} (${pct(g.safety_success[i],g.safety_attempts[i])}%)<br>Balls potted: ${g.balls_potted[i]}<br>Total points: ${g.total_points[i]}</div>`).join("")}</div>`;
  $("players").innerHTML=playerCards[0]+matchStats+playerCards[1];
  $("desktopStats").innerHTML=matchStats;
  $("balls").innerHTML=cols.map((c,i)=>`<button class="ball" data-p="${i+1}" ${legal(i+1)?"":"disabled"} style="background:${c};color:${i===1||i===5?"#111":"white"}">${i+1}</button>`).join("");
  $("switch").textContent=foulReplay?(foulReplay.miss?"Replace balls":"Play Again"):(g.frame_started?"Change Player":"Break-off");$("undo").disabled=hist.length===0;$("finish").disabled=g.scores[0]===g.scores[1];
  $("msg").textContent=msg;persist();
}
function score(p){if(!legal(p)){msg="That ball is not a legal target.";return render()}let close=decided();snap();foulReplay=null;let who=g.current_player,pending=g.pending_position_player;g.frame_started=true;resolveSafety("fail");if(pending!==null){g.positional_attempts[pending]++;g.positional_success[pending]++}g.pending_position_player=who;g.pot_success[who]++;if(livePotEligible()){g.live_pot_attempts[who]++;g.live_pot_success[who]++;}
  if(g.free_ball_pending){let t=g.free_ball_target,postRedColor=t==="post-red-color",pts=postRedColor?2:t==="red"?1:Number.isInteger(t)?t:p;g.scores[who]+=pts;g.total_points[who]+=pts;g.balls_potted[who]++;g.current_break+=pts;g.free_ball_pending=false;g.free_ball_target=null;if(postRedColor)g.clearance_started=true;g.next_ball=postRedColor?2:t==="red"?"color":t==="color"?(g.reds_remaining>0?"red":"color"):t;msg=postRedColor?`Free ball: ${g.players[who]} +2 points. Yellow is next.`:`Free ball: ${g.players[who]} +${pts} points.`;if(close||g.next_ball==="done")closeFrame();return render()}
  g.scores[who]+=p;g.total_points[who]+=p;g.balls_potted[who]++;g.current_break+=p;if(p===1){g.reds_remaining=Math.max(0,g.reds_remaining-1);g.next_ball="color";msg=`${g.players[who]} +1 point. Reds remaining: ${g.reds_remaining}.`}else if(g.reds_remaining>0){g.next_ball="red";msg=`${g.players[who]} +${p} points — red is next.`}else if(!g.clearance_started){g.clearance_started=true;g.next_ball=2;msg="Last colour potted. Yellow is next."}else if(p===7){g.next_ball="done";msg="All balls have been potted."}else{g.next_ball=p+1;msg=`${g.players[who]} +${p} points — next colour: ${objectBallEnglish()}.`}if(close||g.next_ball==="done")closeFrame();render()}
function minFoul(){return Math.max(4,Number.isInteger(g.next_ball)?g.next_ball:4)}
function openFoul(){fallenCount=0;$("fallenCount").textContent="0";$ ("foulMiss").checked=false;$ ("free").checked=false;const min=minFoul();document.querySelectorAll("[data-foul-points]").forEach(b=>b.disabled=+b.dataset.foulPoints<min||g.next_ball==="done");$("fallenMinus").disabled=true;$("fallenPlus").disabled=g.reds_remaining===0;$("dialog").style.display="flex"}
function updateFallen(delta){fallenCount=Math.max(0,Math.min(g.reds_remaining,fallenCount+delta));$("fallenCount").textContent=String(fallenCount);$("fallenMinus").disabled=fallenCount===0;$("fallenPlus").disabled=fallenCount>=g.reds_remaining}
function foul(f){let liveAttempt=livePotEligible(),fallen=fallenCount,free=$("free").checked,miss=$("foulMiss").checked,t=g.free_ball_pending?g.free_ball_target:g.next_ball,min=minFoul();if(f<min||f>7){msg=`The minimum foul value for this ball is ${min}.`;$ ("dialog").style.display="none";return render()}if(fallen>g.reds_remaining)return;snap();if(g.free_ball_pending){if(t==="post-red-color")t=2;g.free_ball_pending=false;g.free_ball_target=null;g.next_ball=t;}g.frame_started=true;resolveSafety("success");let old=g.current_player,opp=1-old;const before={reds:g.reds_remaining,nextBall:g.next_ball,clearance:g.clearance_started,freeBall:g.free_ball_pending,freeTarget:g.free_ball_target};endBreak();g.reds_remaining-=fallen;g.scores[opp]+=f;g.total_points[opp]+=f;g.current_player=opp;if(miss){g.missed_pots[old]++;if(liveAttempt)g.live_pot_attempts[old]++;}
  // Determine the ordinary next target first; a free ball temporarily overrides it.
  let normalNext,normalClearance=g.clearance_started;
  if(g.reds_remaining>0)normalNext="red";
  else if(t==="red")normalNext="color";
  else if(t==="color"){normalClearance=true;normalNext=2;}
  else if(Number.isInteger(t))normalNext=t;
  else normalNext=t;
  g.clearance_started=normalClearance;g.next_ball=normalNext;
  if(free){g.free_ball_pending=true;g.free_ball_target=t==="color"&&g.reds_remaining===0?"post-red-color":t==="color"&&g.reds_remaining>0?"red":t;g.next_ball=g.free_ball_target;}
  foulReplay={player:old,miss,before,normal:{reds:g.reds_remaining,nextBall:normalNext,clearance:normalClearance},replayTarget:(t==="red"&&g.reds_remaining===0?"color":t),replayClearance:(before.clearance||(t==="color"&&g.reds_remaining===0))};
  msg=`Foul: ${g.players[old]} conceded ${f} points to ${g.players[opp]}. Reds removed: ${fallen}.${miss?" Miss called.":""}${free?" Free ball available.":""}`;$("dialog").style.display="none";render()}
function turnover(kind){let close=decided();snap();foulReplay=null;let old=g.current_player;g.frame_started=true;if(kind==="Safety shot")resolveSafety("success");else resolveSafety("fail");endBreak();if(g.pending_position_player!==null){g.positional_attempts[g.pending_position_player]++;g.pending_position_player=null}if(kind==="Missed pot"){g.missed_pots[old]++;if(livePotEligible())g.live_pot_attempts[old]++;}if(kind==="Safety shot")g.pending_safety_player=old;if(g.free_ball_pending){const endedTarget=g.free_ball_target;g.free_ball_pending=false;g.free_ball_target=null;if(endedTarget==="post-red-color"){g.clearance_started=true;g.next_ball=2}else if(endedTarget!==null)g.next_ball=endedTarget;}else if(g.next_ball==="color"&&g.reds_remaining===0){g.clearance_started=true;g.next_ball=2}else if(g.next_ball==="color"&&g.reds_remaining>0)g.next_ball="red";g.current_player=1-old;msg=`${kind}: ${g.players[g.current_player]} is at the table.`;if(close)closeFrame();render()}
$("balls").onclick=e=>{let b=e.target.closest("[data-p]");if(b&&!b.disabled)score(+b.dataset.p)};
$("openFoul").onclick=openFoul;
$("foulChoices").onclick=e=>{let b=e.target.closest("[data-foul-points]");if(b&&!b.disabled)foul(+b.dataset.foulPoints)};
$("fallenMinus").onclick=()=>updateFallen(-1);$("fallenPlus").onclick=()=>updateFallen(1);
$("cancel").onclick=()=>$("dialog").style.display="none";
$("safety").onclick=()=>turnover("Safety shot");$("miss").onclick=()=>turnover("Missed pot");
$("switch").onclick=()=>{snap();if(foulReplay){const r=foulReplay;if(r.miss){g.reds_remaining=r.before.reds;g.next_ball=r.before.nextBall;g.clearance_started=r.before.clearance;}else{g.reds_remaining=r.normal.reds;g.next_ball=r.replayTarget;g.clearance_started=r.replayClearance;}g.free_ball_pending=false;g.free_ball_target=null;g.current_player=r.player;endBreak();foulReplay=null;g.frame_started=true;msg=`Play again: ${g.players[g.current_player]} must play the shot again.`;return render()}let close=decided(),old=g.current_player;endBreak();if(g.free_ball_pending){const endedTarget=g.free_ball_target;g.free_ball_pending=false;g.free_ball_target=null;if(endedTarget==="post-red-color"){g.clearance_started=true;g.next_ball=2}else if(endedTarget!==null)g.next_ball=endedTarget;}if(g.reds_remaining>0)g.next_ball="red";g.current_player=1-old;g.frame_started=true;msg=`${g.players[g.current_player]} is at the table.`;if(close)closeFrame();render()};
$("rerack").onclick=()=>{if(confirm("Are you sure you want to re-rack this frame? Frame points and statistics will be reset.")){snap();foulReplay=null;g.scores=[0,0];g.current_break=0;restoreFrameBaseline();g.reds_remaining=g.starting_reds||15;g.next_ball="red";g.clearance_started=false;g.pending_position_player=null;g.pending_safety_player=null;g.free_ball_pending=false;g.free_ball_target=null;g.current_player=g.starter;g.frame_started=false;msg="Re-rack: the frame has restarted.";render()}};
$("themeToggle").onclick=()=>{const green=document.body.dataset.theme!=="green";document.body.dataset.theme=green?"green":"original";localStorage.setItem("snooker-theme",document.body.dataset.theme);$("themeToggle").textContent=green?"☾":"☀";$("themeToggle").title=green?"Switch to original theme":"Switch to green theme"};
$("undo").onclick=()=>{if(!hist.length){msg="There is no action to undo.";return render()}const previous=JSON.parse(hist.pop());if(previous&&previous.game){g=previous.game;foulReplay=previous.replay||null}else{g=previous;foulReplay=null}msg="Last action undone.";render()};
$("finish").onclick=()=>{if(g.scores[0]===g.scores[1]){msg="The frame is tied and cannot be ended.";return render()}if(confirm("Are you sure you want to end this frame?")){snap();closeFrame();render()}};
function showMainMenu(){$("setupP1").value=g.players[0]||"Player 1";$("setupP2").value=g.players[1]||"Player 2";document.querySelectorAll('input[name="startingReds"]').forEach(r=>r.checked=+r.value===(g.starting_reds||15));$("gameScreen").hidden=true;$("mainMenu").hidden=false}
$("reset").onclick=()=>showMainMenu();
$("startMatch").onclick=()=>{let a=$("setupP1").value.trim(),b=$("setupP2").value.trim(),reds=+(document.querySelector('input[name="startingReds"]:checked')?.value||15);if(!a||!b){alert("Please enter both player names.");return}g=init([a.slice(0,30),b.slice(0,30)],reds);g.frame_stats_baseline=captureFrameBaseline();hist=[];foulReplay=null;msg="Match started!";$("mainMenu").hidden=true;$("gameScreen").hidden=false;render()};
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
document.onkeydown=e=>{
  if(e.key==="Escape"){$("dialog").style.display="none";return}
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const modalOpen=$("dialog").style.display==="flex";
  if(modalOpen){
    if(e.key.toLowerCase()==="m"){$("foulMiss").checked=!$("foulMiss").checked;e.preventDefault();return}
    if(e.key.toLowerCase()==="f"){$("free").checked=!$("free").checked;e.preventDefault();return}
    if(/^[4-7]$/.test(e.key)){const b=document.querySelector(`[data-foul-points="${e.key}"]`);if(b&&!b.disabled){e.preventDefault();foul(+e.key)}return}
    return;
  }
  if(["INPUT","SELECT","TEXTAREA"].includes(e.target.tagName))return;
  if(e.key==="9"){openFoul();e.preventDefault();return}
  if(/^[1-7]$/.test(e.key))score(+e.key);if(e.key==="0")turnover("Safety shot");if(e.key==="8")turnover("Missed pot");
};
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
document.body.dataset.theme=localStorage.getItem("snooker-theme")||"green";$("themeToggle").textContent=document.body.dataset.theme==="green"?"☾":"☀";$("themeToggle").title=document.body.dataset.theme==="green"?"Switch to original theme":"Switch to green theme";
render();
if(!savedState)showMainMenu();else{$("mainMenu").hidden=true;$("gameScreen").hidden=false;}
