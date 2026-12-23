/* Engine-independent hydraulic presentation model. Coordinates are normalized tile units. */
(function(global){
'use strict';
const D=[[0,-1],[1,0],[0,1],[-1,0]],clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const point=(d,r=.5)=>[D[d][0]*r,D[d][1]*r];
function dir(a,b,n){const dx=b%n-a%n,dy=Math.floor(b/n)-Math.floor(a/n);return D.findIndex(v=>v[0]===dx&&v[1]===dy)}
function makePath(points){let total=0,lens=[0];for(let j=1;j<points.length;j++){total+=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]);lens.push(total)}return {points,lens,total}}
function segment(a,b,kind){const port=['source','goal'].includes(kind),cap=kind==='cap';let A=a===null?(b===null?[0,0]:point(b,port?.28:0)):point(a),B=b===null?(a===null?[0,0]:point(a,port?.28:cap?.09:0)):point(b);
 if(a===null||b===null||((a+2)%4)===b)return makePath([A,B]);
 const P=point(a,.28),Q=point(b,.28),pts=[A,P];for(let j=1;j<=10;j++){let t=j/10,u=1-t;pts.push([u*u*P[0]+t*t*Q[0],u*u*P[1]+t*t*Q[1]])}pts.push(B);return makePath(pts)}
function pointAt(path,f){const d=clamp(f,0,1)*path.total;let i=1;while(i<path.lens.length-1&&path.lens[i]<d)i++;const from=path.points[i-1],to=path.points[i]||from,len=path.lens[i]-path.lens[i-1],t=len>0?(d-path.lens[i-1])/len:0;return[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t]}
function neighbors(edges){let adj=new Map();for(let[a,b] of edges){if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push(b);adj.get(b).push(a)}return adj}
function reachable(plan,blocked=()=>false){const seen=new Set(),depth=new Map();if(plan.source<0||blocked(plan.source))return{seen,depth};let q=[plan.source];seen.add(plan.source);depth.set(plan.source,0);for(let k=0;k<q.length;k++){let a=q[k];for(let b of plan.adj.get(a)||[]){if(seen.has(b)||blocked(b))continue;seen.add(b);depth.set(b,depth.get(a)+1);q.push(b)}}return{seen,depth}}
function build(board,n,analysis){
 return (analysis?.routes||[]).map(route=>{const source=board.findIndex(t=>t?.kind==='source'&&t.color===route.color),raw=route.edges||route.flowEdges||[],edges=raw.filter(([a,b])=>dir(a,b,n)>=0),adj=neighbors(edges),plan={source,adj,route,edges,leaks:route.leaks||[]},r=reachable(plan),nodes=new Map();
 for(let i of r.seen){let tile=board[i];if(tile)nodes.set(i,{index:i,tile,depth:r.depth.get(i)||0,in:new Set(),out:new Set(),leaks:new Set(),segments:[]})}
 const directed=[];for(let[a,b] of edges){if(!nodes.has(a)||!nodes.has(b))continue;if(r.depth.get(a)>r.depth.get(b)||(r.depth.get(a)===r.depth.get(b)&&a>b)){[a,b]=[b,a]}const d=dir(a,b,n);nodes.get(a).out.add(d);nodes.get(b).in.add((d+2)%4);directed.push([a,b,d]);}
 for(let l of plan.leaks){let t=nodes.get(l.index);if(t){t.leaks.add(l.dir);t.out.add(l.dir)}}
 for(let t of nodes.values()){let incoming=[...t.in],outgoing=[...t.out],kind=t.tile.kind;
 if(incoming.length===1&&outgoing.length===1&&kind!=='source'&&kind!=='goal'&&kind!=='cap'){t.segments.push({path:segment(incoming[0],outgoing[0],kind),a:incoming[0],b:outgoing[0]})}
 else{for(let a of incoming)t.segments.push({path:segment(a,null,kind),a,b:null});for(let b of outgoing)t.segments.push({path:segment(null,b,kind),a:null,b})}
 t.key=t.tile.uid+':'+t.index+':'+incoming.join('.')+'>'+outgoing.join('.')
 }
 plan.nodes=nodes;plan.directed=directed;return plan;
 });
}
const api={build,reachable,pointAt,segment,dir,D};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.PipeFlow=api;
})(typeof window!=='undefined'?window:globalThis);
