// Spela upp rörelser med fasta tidssteg, även vid långsam mjukvarurendering.
function prepare(stage){
  if(stage===3){
    P.teleport(W.home.dummy.clone().add(V(0,0,1.65)));P.facing=Math.PI;step(5);
    window.action=n=>r.tick(1/60,{attack:[8,18,32,74,97,125].includes(n)});
    window.view=(a)=>[a.add(V(0,0,-.7)),V(3.9,.45,1.2)];return;
  }
  window.action=n=>r.tick(1/60,{moveY:n<45?1:n<64?-1:1,jump:n===71,jumpHeld:n>=71&&n<114,dodge:n===105});
}
