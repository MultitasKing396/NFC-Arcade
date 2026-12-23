const suits=[{s:'♠',c:'black'},{s:'♥',c:'red'},{s:'♦',c:'red'},{s:'♣',c:'black'}],labels={1:'A',11:'J',12:'Q',13:'K'};
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function makeDeck(rng=Math.random){const d=[];for(const suit of suits)for(let v=1;v<=13;v++)d.push({value:v,suit:suit.s,suitClass:suit.c,label:labels[v]||String(v),joker:false});d.push({joker:true,label:'JOKER'},{joker:true,label:'JOKER'});return shuffle(d,rng)}
export function cardName(c){return c.joker?'Joker':c.label+c.suit}
export function judge(current,next,mode,direction){if(next.joker)return null;if(mode==='color')return next.suitClass===direction;if(current.value===next.value)return null;return direction==='higher'?next.value>current.value:next.value<current.value}
