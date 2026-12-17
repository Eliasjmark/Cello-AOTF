// Spela upp rörelser med fasta tidssteg, även vid långsam mjukvarurendering.
function prepare(stage){
  window.action=n=>r.tick(1/60,{moveY:n<45?1:n<64?-1:1,jump:n===71,jumpHeld:n>=71&&n<114,dodge:n===105});
}
