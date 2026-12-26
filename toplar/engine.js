(function(root){
const N=9,S=N*N,COLORS=['red','blue','green','yellow','purple','cyan','brown'],POINTS={5:10,6:12,7:18,8:28,9:42};
const color=()=>COLORS[Math.floor(Math.random()*COLORS.length)];
const next=()=>Array.from({length:3},color);
const empty=(b)=>b.map((v,i)=>v===null?i:-1).filter(i=>i>=0);
function spawn(b,colors,rng=Math.random){const free=empty(b),ids=[];for(const c of colors){if(!free.length)break;const ix=Math.floor(rng()*free.length),i=free.splice(ix,1)[0];b[i]=c;ids.push(i)}return ids}
function newGame(){const board=Array(S).fill(null);spawn(board,Array.from({length:5},color));return{board,score:0,next:next(),finished:false,recorded:false}}
function path(b,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=S||to>=S||!b[from]||b[to])return null;const prev=Array(S).fill(-1),q=[from];prev[from]=from;for(let p=0;p<q.length;p++){const i=q[p],r=Math.floor(i/N),c=i%N;if(i===to){const route=[];for(let x=to;x!==from;x=prev[x])route.push(x);return route.reverse()}for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const rr=r+dr,cc=c+dc,j=rr*N+cc;if(rr<0||rr>=N||cc<0||cc>=N||prev[j]>=0||b[j])continue;prev[j]=i;q.push(j)}}return null}
function lines(b){const groups=[],cells=new Set();let score=0;for(let i=0;i<S;i++){const c=b[i];if(!c)continue;const r=Math.floor(i/N),col=i%N;for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){const pr=r-dr,pc=col-dc;if(pr>=0&&pr<N&&pc>=0&&pc<N&&b[pr*N+pc]===c)continue;const line=[];let rr=r,cc=col;while(rr>=0&&rr<N&&cc>=0&&cc<N&&b[rr*N+cc]===c){line.push(rr*N+cc);rr+=dr;cc+=dc}if(line.length>=5){groups.push(line);score+=POINTS[line.length];line.forEach(x=>cells.add(x))}}}return{groups,cells:[...cells],score}}
function clear(b,match){for(const i of match.cells)b[i]=null}
function valid(s){return s&&Array.isArray(s.board)&&s.board.length===S&&s.board.every(c=>c===null||COLORS.includes(c))&&Number.isInteger(s.score)&&s.score>=0&&Array.isArray(s.next)&&s.next.length===3&&s.next.every(c=>COLORS.includes(c))}
function top5(entries,name,score){return [...entries,{name:String(name).trim().slice(0,16)||'Misafir',score}].sort((a,b)=>b.score-a.score).slice(0,5)}
const api={N,S,COLORS,POINTS,color,next,empty,spawn,newGame,path,lines,clear,valid,top5};if(typeof module!=='undefined')module.exports=api;else root.Toplar=api;
})(typeof globalThis!=='undefined'?globalThis:this);
