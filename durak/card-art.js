// Original, double-ended engraved court cards, drawn specifically for Durak.
const palette={
 "♠":{coat:"#284652",trim:"#b58b3e",accent:"#a64539",shadow:"#122f3a"},
 "♣":{coat:"#31594d",trim:"#b69348",accent:"#a64e38",shadow:"#1a3b33"},
 "♥":{coat:"#8d3442",trim:"#c7a04d",accent:"#36576b",shadow:"#532638"},
 "♦":{coat:"#a14c35",trim:"#cea756",accent:"#364f6b",shadow:"#653327"}
};
const ink="#332c25",skin="#efc49a",gold="#d7ae5b";
function royalHalf(rank,suit){
 const p=palette[suit],queen=rank===12,king=rank===13;
 const head=king
 ?'<path d="M37 9L40 2L45 8L51 1L58 8L63 3L67 13L64 17H38Z" fill="#d9b45f"/><path d="M39 11L65 11" stroke="#f8dfa2" stroke-width="1.5"/><path d="M43 7l3 2-3 2-3-2zm8-1 3 2-3 2-3-2zm8 1 3 2-3 2-3-2z" fill="#a9453d"/><path d="M39 17Q35 26 39 34Q45 41 52 38Q59 35 62 25L63 16" fill="#53392b"/><path d="M44 21Q39 28 45 34L49 39L57 34L61 25L57 18Z" fill="'+skin+'"/><path d="M43 29Q48 31 51 35Q55 30 59 29L59 37L52 43L46 39Z" fill="#614332"/><path d="M46 34l5 4 5-4M47 36l4 4 4-4" stroke="#d09c64" fill="none" stroke-width=".8"/>'
 :queen
 ?'<path d="M37 15Q37 4 51 3Q64 4 65 15L69 34Q63 43 56 39L43 39Q32 37 34 29Z" fill="#584139"/><path d="M38 14L42 5L49 9L52 1L58 9L65 5L65 16Z" fill="#d4ae5e"/><path d="M41 12H63" stroke="#eedb91" stroke-width="2"/><path d="M44 8l3 3-3 3-3-3zm8-3 3 5-3 3-3-3zm8 3 3 3-3 3-3-3z" fill="#9c3544"/><path d="M43 18Q38 22 42 32Q45 38 52 38Q59 34 61 24L61 17Z" fill="'+skin+'"/><path d="M39 19Q35 30 40 34M64 17Q68 29 62 36" stroke="#d3a66b" fill="none" stroke-width="1.2"/><circle cx="40" cy="31" r="2" fill="#d6b458"/><circle cx="63" cy="31" r="2" fill="#d6b458"/>'
 :'<path d="M36 17Q42 2 58 7L65 17L59 23L38 22Z" fill="'+p.coat+'"/><path d="M40 11Q43 4 51 5Q42 1 39 1Q35 8 40 11" fill="#c8a05a"/><path d="M38 19L65 18L63 21L39 23Z" fill="#d5aa59"/><path d="M43 23Q39 29 44 36Q49 40 55 37L61 28L60 22Z" fill="'+skin+'"/><path d="M40 24L43 28L45 23M60 26L63 22" fill="#5b4234" stroke-width=".9"/><path d="M40 31Q39 36 42 38" fill="none" stroke="#65412d" stroke-width="1.1"/>';
 const prop=king
 ?'<path d="M73 8L75 55L70 61L67 55L69 9Z" fill="#d0a54b"/><path d="M66 10L78 10L78 15L66 15Z" fill="#d6ad61"/><path d="M69 4L72 0L75 4L75 10L69 10Z" fill="#ead18a"/><path d="M71 30L74 30L74 49L71 49" stroke="#f6db85" fill="none" stroke-width=".8"/>'
 :queen
 ?'<path d="M70 45Q76 28 72 12" fill="none" stroke="#345447" stroke-width="2"/><path d="M73 28Q63 28 63 21Q73 21 73 28M74 33Q82 22 84 26Q84 32 74 33" fill="#54795b"/><path d="M72 12Q65 15 64 9Q64 5 69 5Q68 0 73 0Q78 0 77 5Q83 5 82 10Q79 15 72 12Z" fill="#b8484b"/><circle cx="73" cy="7" r="2" fill="#efd183"/>'
 :'<path d="M70 2L76 5L76 27L74 50L71 52L68 49L70 27Z" fill="#aeb6b0"/><path d="M73 6L73 46" stroke="#f6efdb" stroke-width="1.2"/><path d="M65 42H80V46H65Z" fill="#d9b566"/><path d="M70 46H75V59H70Z" fill="#65412b"/>';
 return '<g stroke="'+ink+'" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">'+
 '<path d="M11 70L14 44Q25 37 39 36L64 37Q78 41 86 55L86 70Z" fill="'+p.coat+'"/><path d="M12 69L18 48L29 45L33 69Z" fill="'+p.shadow+'"/><path d="M77 46L86 55L86 69L65 69L67 51Z" fill="'+p.accent+'"/>'+
 '<path d="M27 44L38 37L50 45L62 37L72 43L63 51L50 59L36 51Z" fill="#ecd7ad"/><path d="M38 37L50 45L62 37L63 44L50 53L37 44Z" fill="'+p.trim+'"/><path d="M31 50L43 58L36 70H23Z" fill="'+p.accent+'"/><path d="M51 58L64 49L72 69H58Z" fill="'+p.shadow+'"/>'+
 '<path d="M20 50Q26 57 29 69M77 52Q71 57 69 69M42 59L38 69M57 60L61 69" stroke="#c29855" fill="none" stroke-width="1.7"/>'+
 '<path d="M16 58L28 63L20 68L15 63ZM34 58L41 63L34 68L28 63ZM65 57L72 62L65 67L58 62ZM77 57L84 62L77 67L71 62Z" fill="none" stroke="#e0b56d" stroke-width=".8"/>'+
 '<path d="M46 38L46 43L55 43L58 36" fill="'+skin+'"/>'+head+
 '<path d="M45 25L48 24M53 24L56 25M50 25L49 29L52 29M48 32Q52 33 55 31" fill="none" stroke-width=".9"/><circle cx="47" cy="26" r=".7"/><circle cx="55" cy="26" r=".7"/>'+
 '<path d="M62 50Q64 45 70 42L76 43L77 48L71 52Q65 55 62 50Z" fill="'+skin+'"/><path d="M68 45L74 44M67 47L74 46" stroke-width=".65"/>'+prop+
 '<path d="M16 68H86" stroke="#d1a256" stroke-width="2"/><path d="M15 66H86" stroke="#5b452d" stroke-width=".5"/>'+
 '</g>';
}
export function royalCourt(rank,suit,suitPath){
 const p=palette[suit],half=royalHalf(rank,suit);
 return '<svg class="court-art court-engraving" viewBox="0 0 100 142" aria-hidden="true"><rect x="2" y="2" width="96" height="138" rx="4" fill="#f3e5c6" stroke="#b48b4e" stroke-width="2"/><rect x="6" y="6" width="88" height="130" rx="2" fill="none" stroke="#87633c" stroke-width=".65"/><path d="M9 10Q16 22 10 34Q21 39 11 49Q19 58 10 68M91 132Q84 120 90 108Q79 103 89 93Q81 84 90 74" fill="none" stroke="#b38b4e" stroke-width="1.2"/><path d="M8 6L18 6L8 16M92 136H82L92 126" fill="'+p.trim+'"/><g transform="translate(0 1)">'+half+'</g><g transform="translate(100 141) rotate(180)">'+half+'</g><path d="M10 71H90" stroke="#d5aa60" stroke-width="1.4"/><path fill="'+p.coat+'" d="'+suitPath+'" transform="translate(9 11) scale(.14)"/><path fill="'+p.coat+'" d="'+suitPath+'" transform="translate(91 131) rotate(180) scale(.14)"/></svg>';
}
export function engravedAce(suitPath){
 return '<svg class="ace-engraving" viewBox="0 0 100 130" aria-hidden="true"><path d="M50 4L57 14L50 22L43 14ZM50 126L57 116L50 108L43 116Z" fill="#bea171"/><g fill="none" stroke="#bda37b" stroke-width="1.4"><path d="M50 20C21 20 9 44 9 65S21 110 50 110 91 86 91 65 79 20 50 20Z"/><path d="M5 65Q2 42 17 30Q4 54 21 42M95 65Q98 88 83 100Q96 76 79 88M8 72Q2 93 23 99M92 58Q98 37 77 31"/><path d="M25 25Q10 10 8 24Q7 35 19 29M75 105Q90 120 92 106Q93 95 81 101"/></g><path d="'+suitPath+'" transform="translate(18 32) scale(.64)" fill="currentColor"/><circle cx="50" cy="25" r="2" fill="#d3b47f"/><circle cx="50" cy="105" r="2" fill="#d3b47f"/></svg>';
}
