/*
 * Läster-Schwestern – Casa Candela / Kampagne V11
 *
 * Pure, UI-independent story engine. The only mutable object is state.story;
 * there are no timers, coins, reputation changes, tasks, or game-side effects.
 * Chapters are unlocked by the existing rank progression. Finale is unlocked
 * only when the explicit rank-10 completion flag is set at >= 380 reputation.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.CandelaStory=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const VERSION=1, FINALE_REPUTATION=380, FIRST_GOSSIP=3, GOSSIP_GAP=4;
  const NAMES={
    alp:'Alp',magdalena:'Magdalena',elif:'Elif',berfin:'Berfin',narrator:'Erzähler',
    'dona-rosa':'Doña Rosa',valentina:'Valentina',beto:'Beto',camila:'Camila',
    mateo:'Mateo',lucia:'Lucía',diego:'Diego',sofia:'Sofía',mara:'Mara',
    cem:'Cem',ines:'Inés',omar:'Omar',clara:'Clara',jonas:'Jonas',
    leyla:'Leyla',rafael:'Rafael',mina:'Mina'
  };
  const GUESTS=[
    {id:'dona-rosa',name:NAMES['dona-rosa'],unlockLevel:1,personality:'Warmherzige Dramaturgin: aus einem Blick macht sie gern eine Liebesgeschichte.',archive:'Hat ein waches Auge für heimliche Verabredungen und Blumensträuße.'},
    {id:'valentina',name:NAMES.valentina,unlockLevel:1,personality:'Elegant und spitzfindig; bemerkt jedes Detail an Kleidung und Auftreten.',archive:'Erkennt einen Flirt manchmal schon am Hemd, das sonst niemand trägt.'},
    {id:'beto',name:NAMES.beto,unlockLevel:1,personality:'Verschmitzt, aber bei eigenen Geheimnissen überraschend verlegen.',archive:'Will nicht, dass die halbe Stadt von seinem Tanzkurs erfährt.'},
    {id:'camila',name:NAMES.camila,unlockLevel:1,personality:'Neugierig, lebhaft und beim Klatsch meistens einen Schritt voraus.',archive:'Bemerkt sofort, wenn jemand eine Ausrede sucht, um mit ihr Zeit zu verbringen.'},
    {id:'mateo',name:NAMES.mateo,unlockLevel:1,personality:'Trockener Humor; spricht über Gefühle lieber in Küchenmetaphern.',archive:'Seine vermeintlichen kulinarischen Pläne geben den Gästen Anlass zu Spekulationen.'},
    {id:'lucia',name:NAMES.lucia,unlockLevel:1,personality:'Romantische Gerüchtesammlerin, die in jedem Zettel eine Romanze entdeckt.',archive:'Kann aus wenigen Worten auf einer Serviette eine ganze Geschichte spinnen.'},
    {id:'diego',name:NAMES.diego,unlockLevel:1,personality:'Erzählt gern augenzwinkernd, auch wenn er nur die Hälfte mitbekommen hat.',archive:'Bekommt beim Spazierengehen mehr mit, als er zugeben möchte.'},
    {id:'sofia',name:NAMES.sofia,unlockLevel:1,personality:'Schlagfertig; liebt Gerüchte, solange sie nicht ihr eigenes Herz betreffen.',archive:'Ein bestimmter Tanzpartner scheint sie neuerdings besonders zum Lächeln zu bringen.'},
    {id:'mara',name:NAMES.mara,unlockLevel:2,personality:'Die Friseurin mit einem feinen Gespür für Ausreden und heimliche Dates.',archive:'Wer sich bei ihr besonders schick machen lässt, liefert meist Gesprächsstoff.'},
    {id:'cem',name:NAMES.cem,unlockLevel:3,personality:'Trockener Skeptiker; zerlegt jedes dramatische Gerücht mit einer nüchternen Frage.',archive:'Hält sich für immun gegen Klatsch, hört aber erstaunlich genau zu.'},
    {id:'ines',name:NAMES.ines,unlockLevel:4,personality:'Die Floristin deutet Sträuße, kleine Botschaften und verliebte Blicke.',archive:'Kennt die romantische Sprache der Blumen und verschmitzte Kundenwünsche.'},
    {id:'omar',name:NAMES.omar,unlockLevel:5,personality:'Der Kurier erzählt gern, was ihm unterwegs wirklich aufgefallen ist.',archive:'Verdächtige Pakete und geheime Abholungen bringen ihn gelegentlich zum Grinsen.'},
    {id:'clara',name:NAMES.clara,unlockLevel:6,personality:'Detailorientiert; verbindet kleine Beobachtungen zu überraschenden Theorien.',archive:'Merkt sich, wer wann wo saß, und findet die lustigen Widersprüche.'},
    {id:'jonas',name:NAMES.jonas,unlockLevel:7,personality:'Sympathischer Verhörer; seine Missverständnisse werden manchmal zu Riesen-Gerüchten.',archive:'Aus einem falsch gehörten Satz wird bei ihm schnell ein völlig anderes Abenteuer.'},
    {id:'leyla',name:NAMES.leyla,unlockLevel:8,personality:'Boutiquebesitzerin; selbstbewusst und verspielt, bei eigenen Flirts etwas geheimnisvoll.',archive:'Hat für jede Begegnung das richtige Accessoire, aber nicht immer die richtigen Worte.'},
    {id:'rafael',name:NAMES.rafael,unlockLevel:9,personality:'Musiker; lässt Gefühle lieber in Andeutungen und Liedern durchblicken.',archive:'Ein neues Lied scheint für eine ganz bestimmte Person geschrieben zu sein.'},
    {id:'mina',name:NAMES.mina,unlockLevel:10,personality:'Studentin und freundliche Faktenprüferin: Sie trennt Beobachtungen von Spekulation.',archive:'Sammelt Gerüchte nicht nur, sondern findet heraus, was wirklich dahintersteckt.'}
  ];
  const guestById=new Map(GUESTS.map(g=>[g.id,g]));
  const l=(speakerId,text)=>({speaker:NAMES[speakerId]||speakerId,speakerId,text});
  const chapter=(n,title,lines)=>({id:'chapter-'+n,kind:'chapter',chapter:n,title,lines});
  const CHAPTERS=[
    chapter(1,'Ein Zufall mit Folgen',[
      l('narrator','Auf einem Spaziergang durch Heidelberg bleiben Alp und Magdalena gleichzeitig vor einer alten Tür stehen. Dahinter liegt das vernachlässigte Candela.'),
      l('magdalena','Der Ausblick ist wunderschön. Der Rest ... sagen wir, der Rest braucht ein bisschen Fantasie.'),
      l('alp','Gut, dass wir beide mehr Fantasie als Vernunft haben.'),
      l('elif','Ich bin Elif, das ist meine Tochter Berfin. Das Candela liegt uns am Herzen, aber gerade können wir uns nicht selbst darum kümmern.'),
      l('berfin','Ihr habt schon so viele Ideen. Wenn ihr Lust habt, vertrauen wir euch die Schlüssel an. Macht daraus wieder einen Ort, an dem Menschen gern zusammenkommen.'),
      l('magdalena','Was meinst du?'),
      l('alp','Zusammen? Immer. Also, wo fangen wir an?')
    ]),
    chapter(2,'Der erste kleine Erfolg',[
      l('narrator','Der erste Ausbauschritt verändert das alte Candela. Wo vorher nur Arbeit zu sehen war, entsteht langsam ein einladender Ort.'),
      l('alp','Wir haben wirklich schon etwas geschafft.'),
      l('magdalena','Und ich habe noch nicht einmal alle meine Ideen ausgepackt.'),
      l('alp','Das ist eine Drohung, oder?'),
      l('magdalena','Eine freundschaftliche Ankündigung. Komm, wir machen weiter!')
    ]),
    chapter(3,'Die Geschichten kommen zurück',[
      l('narrator','Auch die Gespräche am Tisch werden vertrauter. Mit jedem Gast kehrt ein Stück Leben ins Candela zurück. Und am Nachbartisch fängt man gleich mehrere Geschichten gleichzeitig auf.'),
      l('magdalena','Ist dir aufgefallen, dass manche Leute länger bleiben, als sie eigentlich vorhatten?'),
      l('alp','Natürlich. Bei uns bekommt man gutes Essen und eine Zugabe an Gesprächsstoff.'),
      l('magdalena','Und wir kriegen die besten Geschichten kostenlos dazu.'),
      l('alp','Stell dir vor, wir hören irgendwann die Fortsetzung von all diesen kleinen Romanzen. Dann lass uns dafür sorgen, dass sie gern wiederkommen.')
    ]),
    chapter(4,'Ein Besuch mit Erinnerung',[
      l('berfin','Ich wollte nur kurz vorbeischauen. Moment mal ... das fühlt sich ja schon ganz anders an!'),
      l('magdalena','Wir wollten unbedingt, dass das Candela seinen Charakter behält. Nur eben ohne die traurige Ausstrahlung.'),
      l('berfin','Hier, eine alte Aufnahme vom Restaurant. Ich liebe die warmen Farben darauf. Schön, wenn etwas davon wiederkommt.'),
      l('alp','Alte Erinnerungen und neue Ideen? Das passt zu uns.'),
      l('berfin','Ich vertraue euch. Ich muss wieder los, aber ich freue mich schon auf das nächste Wiedersehen.')
    ]),
    chapter(5,'Das Casa-Gefühl',[
      l('narrator','Das Candela wird zu einer kleinen Oase: warme Farben, vertraute Gesichter und immer neue kleine Geschichten.'),
      l('magdalena','Ein verdächtiger Blumenstrauß, ein Hemd für ein angebliches Date, ein geheimer Tanzkurs. Wenn das so weitergeht, heißt es bald: Da bei den Läster-Schwestern muss man mal hin.'),
      l('alp','Schwestern? Ich nehme den Titel trotzdem an.'),
      l('magdalena','Eben. Wir sind schließlich ein Team. Wir lieben die kleinen Geschichten, aber wir machen niemanden schlecht.'),
      l('alp','Mit gutem Essen als Beweis unserer seriösen Geschäftsführung.')
    ]),
    chapter(6,'Ein Lieblingsplatz',[
      l('alp','Früher war das hier ein stilles Restaurant. Jetzt hören wir jeden Tag Lachen.'),
      l('magdalena','Es gibt Leute, die kommen inzwischen nicht nur fürs Essen, sondern auch, um kurz Hallo zu sagen. Und manche kommen auffällig oft gleichzeitig.'),
      l('alp','Oh, du führst schon eine inoffizielle Flirt-Statistik? Das ist irgendwie ein schönes Kompliment fürs Candela.'),
      l('magdalena','Wir führen gar keine Statistik, wir hören nur gern zu. Dem Candela stehen die kleinen Verbesserungen gut. Lass uns die Atmosphäre bewahren, während wir größer denken.')
    ]),
    chapter(7,'Ein Treffpunkt für Heidelberg',[
      l('narrator','Das Candela ist in der Stadt angekommen. Manche Gäste entdecken es zufällig, andere empfehlen ihren Lieblingsplatz weiter.'),
      l('magdalena','Weißt du noch, als wir vor dieser alten Tür standen?'),
      l('alp','Klar. Du hattest schon Pläne, bevor die Tür überhaupt offen war. Und jetzt brauchen wir beinahe ein eigenes Kapitel für all die heimlichen Schwärmereien.'),
      l('magdalena','Und du warst sofort dabei.'),
      l('alp','Beste Entscheidung. Jetzt machen wir das Candela zu etwas, auf das Elif und Berfin richtig stolz sein können.')
    ]),
    chapter(8,'Vertrauen, das mitwächst',[
      l('elif','Ich habe euch Zeit gelassen, weil ich wusste, dass ihr euren eigenen Weg findet. Und jetzt sehe ich, wie gut das war.'),
      l('magdalena','Wir freuen uns wirklich, dass es dir gefällt. Uns ist wichtig, dass du dein Candela wiedererkennst.'),
      l('alp','Noch sind wir nicht fertig. Die letzten Schritte sollen besonders schön werden.'),
      l('elif','Macht ruhig weiter. Es fühlt sich an, als hätte das Restaurant sein Herz zurückbekommen.'),
      l('magdalena','Dann haben wir anscheinend die richtige Richtung eingeschlagen.')
    ]),
    chapter(9,'Fast am Ziel',[
      l('alp','Jetzt ist das Candela wirklich ein Restaurant, das man nicht mehr zufällig übersieht.'),
      l('magdalena','Stell dir Elifs und Berfins Gesichter vor, wenn sie das fertige Casa Candela sehen.'),
      l('alp','Freuen dürfen wir uns jetzt schon. Aber wir hören nicht auf halber Strecke auf.'),
      l('magdalena','Genau. Nicht einfach schnell fertig, sondern richtig schön fertig.')
    ]),
    chapter(10,'Das Glanzstück bekommt den letzten Schliff',[
      l('narrator','Die höchste Restaurantstufe ist erreicht. Casa Candela hat sich verwandelt, doch Alp und Magdalena wollen die letzten Kleinigkeiten noch vollenden.'),
      l('magdalena','Wir sind auf Stufe zehn! Aber das ist noch nicht unser ganzes Ziel.'),
      l('alp','Der letzte Feinschliff fehlt. Bei 380 Ruf können wir dann wirklich sagen: Das Glanzstück ist fertig.'),
      l('magdalena','Und erst dann laden wir Elif und Berfin zum großen Wiedersehen ein.'),
      l('alp','Zusammen angefangen, zusammen fertig gemacht.')
    ])
  ];
  const FINALE={
    id:'finale',kind:'finale',chapter:10,title:'Ein Zuhause, das bleibt',lines:[
      l('narrator','Das fertige Casa Candela strahlt. Elif und Berfin kommen durch die Tür, vor der die Geschichte von Alp und Magdalena begonnen hat.'),
      l('berfin','Wow! Es ist noch unser Candela ... und gleichzeitig so viel mehr.'),
      l('elif','Ihr habt aus einem alten Restaurant wieder einen Ort gemacht, an dem Menschen gern zusammenkommen. Danke, dass ihr euch so darum gekümmert habt.'),
      l('alp','Es war uns ein Vergnügen. Vor allem, weil wir es zusammen machen konnten.'),
      l('magdalena','Und jetzt freuen wir uns, euch die Schlüssel und die schönen neuen Erinnerungen zurückzugeben.'),
      l('berfin','Wir übernehmen sehr gern wieder. Und ihr kommt natürlich jederzeit vorbei!'),
      l('narrator','Draußen vor dem Restaurant schauen sich Alp und Magdalena an. Beide grinsen.'),
      l('alp','Also ... was machen wir als Nächstes?'),
      l('magdalena','Keine Ahnung. Aber langweilig wird es mit uns bestimmt nicht.'),
      l('narrator','Die beiden Freunde gehen gemeinsam weiter. Im Candela bleibt die Tür offen, die Geschichte darf weiterleben.')
    ]
  };
  // Each recurring guest has the same number of original guest scenes. Choices are
  // flavour only: no rewards, task counters, orders, or treatment of guests changes.
  const gossip=(guestId,title,lines,choices)=>({id:'guest-'+guestId,kind:'guest',guestId,title,lines,choices});
  const choice=(id,label,reply,echo=null)=>({id,label,reply,echo});
  const GOSSIP=[
    gossip('dona-rosa','Ein Strauß für wen?',[
      l('dona-rosa','Ihr Lieben, Mateo stand gestern mit Blumen vor dem Schaufenster. Dreimal hat er die Karte im Strauß umgedreht!'),
      l('magdalena','Dreimal? Das klingt nicht nach einem simplen Dankeschön.'),
      l('alp','Und Camila hat ihn heute auffällig oft angesehen. Wir brauchen keine Seifenoper mehr.'),
      l('dona-rosa','Ich behaupte natürlich nichts. Aber mein Verdacht hat inzwischen eine Lieblingsperson.')
    ],[
      choice('romance','Auf einen heimlichen Schwarm tippen.',[l('dona-rosa','Ich tippe auch auf Camila. Vielleicht traut er sich endlich!'),l('magdalena','Das wäre ganz schön süß.')],[l('dona-rosa','Die Blumen waren laut Inés tatsächlich für Camila. Jetzt darf unser Verdacht offiziell ein bisschen lächeln.'),l('alp','Endlich einmal ein Gerücht mit Happy End.')]),
      choice('wait','Die beiden selbst erzählen lassen.',[l('dona-rosa','Richtig. Ich beobachte nur sehr aufmerksam und sage gar nichts.'),l('alp','Das ist eine ausgesprochen große Leistung, Rosa.')],[l('dona-rosa','Camila hat sich später über Blumen gefreut. Mehr wollte ich gar nicht wissen.'),l('magdalena','Ein schöner kleiner Beweis reicht uns.')])
    ]),
    gossip('valentina','Das Hemd für zwei',[
      l('valentina','Beto kam mit frisch gebügeltem Hemd hierher und fragte nach einem Tisch für zwei. Ich habe ihn noch nie so nervös gesehen.'),
      l('alp','Das Hemd ist also unser erster Zeuge.'),
      l('magdalena','Und Sofía hat sich vorher erkundigt, ob er schon da ist. Interessant.'),
      l('valentina','Jemand hat sogar „heimliche Affäre“ geflüstert. Vielleicht ist es einfach ein erstes Date.')
    ],[
      choice('date','Das klingt nach einem Date.',[l('valentina','Genau! Aber ich gönne ihnen die Überraschung.'),l('magdalena','Wir bleiben ganz professionell unauffällig.')]),
      choice('investigate','Vielleicht gibt es eine andere Erklärung.',[l('valentina','Womöglich tanzen sie nur zusammen. Das Hemd war trotzdem eine Ansage.'),l('alp','Sehr überzeugender Einsatz der Abendgarderobe.')])
    ]),
    gossip('beto','Betos geheime Schritte',[
      l('beto','Also gut: Das mit dem Tisch für zwei war nach dem Tanzkurs. Sofía hat mich überredet, und ich wollte sie zum Essen einladen.'),
      l('magdalena','Und weshalb das Grinsen?'),
      l('beto','Ich hab sie einfach gern. Aber sagt ihr nicht, dass ich das gesagt habe!'),
      l('alp','Wir sehen gar nichts, hören gar nichts und freuen uns ein ganz kleines bisschen.')
    ],[
      choice('courage','Beto Mut machen, sie zu fragen.',[l('beto','Vielleicht frage ich sie nächstes Mal einfach direkt.'),l('magdalena','Ein ehrlicher Satz ist meistens besser als zehn Ausreden.')],[l('beto','Sie hat Ja gesagt! Wir gehen wieder essen. Diesmal ohne erfundene Ausrede.'),l('alp','Das freut uns für euch beide.')]),
      choice('slow','Den Dingen ihren eigenen Lauf lassen.',[l('beto','Stimmt. Wir haben ja noch ein paar Tanzstunden.'),l('alp','Eile wäre sowieso schlecht für die Schritte.')],[l('beto','Sofía hat mich selbst zum Essen eingeladen. Gut, dass ich nichts überstürzt habe.'),l('magdalena','Das Timing hätte kaum besser sein können.')])
    ]),
    gossip('camila','Mateos Markt-Ausrede',[
      l('camila','Mateo hat mich drei Mal gefragt, ob ich am Samstag auf den Markt gehe. Immer wegen eines angeblich besonders seltenen Gewürzes.'),
      l('magdalena','Welches Gewürz denn?'),
      l('camila','Das wusste er beim dritten Mal selbst nicht mehr.'),
      l('alp','Ich glaube, hier ist nicht das Gewürz die seltene Zutat.')
    ],[
      choice('invite','Camila soll ihn direkt einladen.',[l('camila','Ich frage ihn einfach, ob wir zusammen gehen. Ohne Gewürz-Alibi.'),l('magdalena','Das klingt sehr viel einfacher.')],[l('camila','Wir waren zusammen auf dem Markt. Das seltene Gewürz hieß übrigens Zimt. Zimt!'),l('alp','Der heimliche Plan war also ziemlich durchschaubar.')]),
      choice('tease','Die Gewürz-Ausrede liebevoll mitspielen.',[l('camila','Dann bringe ich ihm eine ganze Gewürzliste mit und frage, welches er meinte.'),l('alp','Eine charmante kleine Herausforderung.')],[l('camila','Er musste lachen und hat gestanden, dass er eigentlich nur mit mir spazieren wollte.'),l('magdalena','So gefällt uns die Auflösung.')])
    ]),
    gossip('mateo','Der Küchenzettel',[
      l('mateo','Camila hat einen Zettel bei meiner Bestellung gelassen: „Du bist gar nicht so kompliziert, wie du tust.“'),
      l('alp','Das ist entweder ein sehr ehrliches Kompliment oder der Beginn eines Flirts.'),
      l('mateo','Ich ... hätte da nichts dagegen. Aber ich will mich auch nicht blamieren.'),
      l('magdalena','Dann antworte einfach ebenso ehrlich.')
    ],[
      choice('note','Mateo soll eine kurze Nachricht zurückgeben.',[l('mateo','„Du machst es mir leicht.“ Wie klingt das?'),l('magdalena','Nach genau dem, was du sagen willst.')]),
      choice('coffee','Mateo soll Camila direkt einladen.',[l('mateo','Gut. Ein Kaffee, kein kompliziertes Menü.'),l('alp','Ein ausgesprochen vernünftiger erster Schritt.')])
    ]),
    gossip('lucia','Das Herz auf der Serviette',[
      l('lucia','Ich habe eine Serviette gefunden: ein rotes Herz und „Donnerstag, acht Uhr“. Wer plant da bitte ein heimliches Treffen?'),
      l('magdalena','Vielleicht hat jemand seinen eigenen kleinen Hochzeitstag notiert.'),
      l('alp','Oder eine Verabredung, die dringend vor dem Vergessen gerettet werden musste.'),
      l('lucia','Die Handschrift kam mir bekannt vor. Sofía? Oder Beto?')
    ],[
      choice('love','Den Zettel für eine romantische Einladung halten.',[l('lucia','Dann wünsche ich dieser unbekannten Person einen wunderschönen Donnerstag.'),l('magdalena','Und hoffentlich die richtige Uhrzeit.')]),
      choice('secret','Einen harmlosen Geheimcode vermuten.',[l('lucia','Vielleicht war es wirklich nur eine Erinnerung an den Tanzkurs.'),l('alp','Die Herzform war dann sehr dekorativ.')])
    ]),
    gossip('diego','Eine höchst verdächtige Umarmung',[
      l('diego','Ich habe Sofía und Beto auf der Straße gesehen. Er hat sie umarmt und dann plötzlich losgelacht.'),
      l('magdalena','Oh, die Geschichte mit dem Tisch für zwei geht offenbar weiter.'),
      l('diego','Das Lustige: Er trat ihr beim Tanzschritt auf den Fuß, mitten auf dem Gehweg!'),
      l('alp','Romantisch. Mit einem kleinen Verkehrshindernis.')
    ],[
      choice('sweet','Die beiden für ein süßes Paar halten.',[l('diego','Vielleicht werden sie eins. Das Lachen sah auf jeden Fall sehr vertraut aus.'),l('magdalena','Das ist doch das Schönste daran.')]),
      choice('dance','Nur die Tanzkunst kommentieren.',[l('diego','Dafür brauchen sie wohl noch ein paar Stunden.'),l('alp','Zum Glück kann man sich nach dem Tanzen bei uns ausruhen.')])
    ]),
    gossip('sofia','Sofías eigener kleiner Verdacht',[
      l('sofia','Ich glaube, Beto hat mich zum Tanzen eingeladen, obwohl ich dachte, ich hätte ihn eingeladen.'),
      l('alp','Ein gegenseitiger Einladungsirrtum ist eine sehr schöne Kategorie.'),
      l('sofia','Und das Essen danach war eindeutig das Beste daran. Er ist so süß, wenn er verlegen wird.'),
      l('magdalena','Na, dann weißt du ja schon, was du denkst.')
    ],[
      choice('ask','Sofía soll Beto nochmal einladen.',[l('sofia','Ich frage ihn einfach, ob er wieder mit mir essen geht.'),l('magdalena','Manchmal ist mutig sein gar nicht so kompliziert.')]),
      choice('smile','Die kleine Romanze langsam genießen.',[l('sofia','Ich freue mich einfach auf die nächsten Tanzstunden.'),l('alp','Und wir gönnen euch jeden Schritt.')])
    ]),
    gossip('mara','Der Termin mit besonderem Anlass',[
      l('mara','Bei mir im Salon wollte Beto plötzlich besonders gut aussehen. „Nur ein Essen“, sagte er. Mit dieser Betonung auf nur!'),
      l('magdalena','Das ist das verdächtigste „nur“, das ich heute gehört habe.'),
      l('mara','Leyla hat übrigens auch nach einem neuen Look gefragt. Sie hatte es langsam eilig, seit Rafael Musik für ihr Schaufenster ausgesucht hat.'),
      l('alp','Offenbar ist unser Viertel romantischer, als wir dachten.')
    ],[
      choice('date','Die auffälligen Termine liebevoll als Dates deuten.',[l('mara','Manchmal reicht ein neues Hemd, um eine sehr alte Frage zu beantworten.'),l('magdalena','Hauptsache, alle haben Freude daran.')],[l('mara','Beto hat mir verraten, dass sein Essen wunderschön war. Mein Salon war wohl nur Nebenrolle.'),l('alp','Aber eine sehr gelungene Nebenrolle.')]),
      choice('privacy','Die kleinen Geheimnisse lieber schützen.',[l('mara','Stimmt. Nicht jedes frisch gestylte Haar braucht eine Schlagzeile.'),l('alp','Dann behalten wir unser Grinsen für uns.')],[l('mara','Leyla kam wieder vorbei und hat gestrahlt. Ich habe nicht einmal nachgefragt.'),l('magdalena','Wir nehmen das strahlende Gesicht als Antwort.')])
    ]),
    gossip('cem','Die Theorie mit dem Paket',[
      l('cem','Jemand behauptet, Omar habe ein geheimes Geschenk für eine heimliche Geliebte geliefert. Weil auf dem Paket „nur persönlich übergeben“ stand.'),
      l('alp','Das ist mindestens eine dreiteilige Romanze.'),
      l('cem','Oder eine normale Zustellanweisung. Beweisstück: Fast alle Pakete können geheimnisvoll wirken.'),
      l('magdalena','Er hat leider recht. Aber für eine gute Geschichte ist das ein bisschen unpraktisch.')
    ],[
      choice('gossip','Cems Faktencheck als neue Klatschregel übernehmen.',[l('cem','Gut. Erst die Tatsachen, dann die dramatische Pause.'),l('alp','Wir beginnen mit der dramatischen Pause.')]),
      choice('mystery','Dem Paket ein kleines bisschen Rätsel gönnen.',[l('cem','Solange wir es nicht für eine tatsächliche Affäre ausgeben.'),l('magdalena','Abgemacht. Nur ein sehr rätselhaftes Paket.')])
    ]),
    gossip('ines','Die Blumen mit der kleinen Karte',[
      l('ines','Mateo wollte bei mir einen Strauß „für jemanden, der immer besser würzt als ich“. Er wurde dabei genauso rot wie die Blumen.'),
      l('magdalena','Camila. Ich sage einfach mal Camila.'),
      l('ines','Die Karte war sehr freundlich und ganz persönlich unterschrieben. Mehr verrate ich nicht.'),
      l('alp','Ganz klar ein Strauß mit einer besonders schönen Widmung.')
    ],[
      choice('flowers','Die beiden diskret zusammenbringen lassen.',[l('ines','Wenn sie sich mögen, finden sie ihren Weg schon selbst.'),l('magdalena','Und wir können einfach dafür sorgen, dass sie sich wohlfühlen.')],[l('ines','Camila kam später mit einem riesigen Lächeln an meinem Laden vorbei.'),l('alp','Manche Blumen haben eine sehr gute Wirkung.')]),
      choice('rumor','Rosas Blumen-Gerücht charmant auflösen.',[l('ines','Dann wissen wir zumindest, wie ein Teil der Geschichte wirklich war.'),l('alp','Ein weiterer Fall fürs Candela-Klatscharchiv.')],[l('ines','Rosa weiß inzwischen Bescheid. Sie hat so zufrieden genickt, als hätte sie es die ganze Zeit gewusst.'),l('magdalena','Natürlich hat sie das.')])
    ]),
    gossip('omar','Das geheimnisvolle Päckchen',[
      l('omar','Ich sollte ein Paket mit „Bitte erst nach der Probe öffnen“ abgeben. Bei Rafael hat mich das schon neugierig gemacht.'),
      l('alp','Probe klingt nach Musik. Aber woher kam das Paket?'),
      l('omar','Von Leylas Boutique. Und Rafael behauptete, es sei bloß Zubehör. Er hat allerdings ziemlich breit gegrinst.'),
      l('magdalena','Zubehör mit romantischer Ausstrahlung. Notiert.')
    ],[
      choice('gift','Auf ein persönliches Geschenk wetten.',[l('omar','Ein Geschenk wäre viel plausibler als irgendeine große Affären-Theorie.'),l('alp','Der Kurier löst den Fall mit gesundem Menschenverstand.')]),
      choice('music','Eine musikalische Überraschung vermuten.',[l('omar','Vielleicht etwas Schönes für seinen nächsten Auftritt.'),l('magdalena','In jedem Fall ist Vorfreude eine schöne Sache.')])
    ]),
    gossip('clara','Zwei Bestellungen, ein Zufall?',[
      l('clara','Leyla und Rafael haben unabhängig voneinander nach demselben Tisch gefragt. Beide wollen angeblich nur den guten Ausblick.'),
      l('magdalena','Na klar. Ausschließlich der berühmte Ausblick.'),
      l('clara','Und beide bestellen inzwischen dieselbe Kleinigkeit. Das sind schon auffällig viele Zufälle.'),
      l('alp','Aber ein sehr sympathischer Zufall.')
    ],[
      choice('flirt','Diese charmante Annäherung anerkennen.',[l('clara','Man kann sich auch ganz ohne große Worte näherkommen.'),l('magdalena','Das gefällt mir an dieser Geschichte.')]),
      choice('details','Die Theorie als Beobachtung stehen lassen.',[l('clara','Wir wissen nur, dass beide gern hier sind. Alles Weitere bleibt ihnen überlassen.'),l('alp','Wunderbar festgestellt.')])
    ]),
    gossip('jonas','Die angebliche Verlobung',[
      l('jonas','Rafael hat gesagt, er müsse noch etwas für die „Verlobung“ vorbereiten! Das hätte er uns aber mal erzählen können.'),
      l('magdalena','Warte. Meinst du vielleicht „Verlosung“? Oder „Vorstellung“?'),
      l('jonas','Er sprach von einer Musikprobe. Jetzt bin ich nicht mehr sicher.'),
      l('alp','Aus einer Musikprobe eine Verlobung machen: beeindruckendes Tempo.')
    ],[
      choice('correct','Den Verhörer sofort aufklären.',[l('jonas','Ich frage ihn lieber nochmal. Bevor ganz Heidelberg Hochzeitsgeschenke kauft.'),l('magdalena','Eine gute und kostensparende Idee.')],[l('jonas','Er sagte tatsächlich „Vorstellung“! Ich habe sehr viel hineininterpretiert.'),l('alp','Wir erklären die imaginäre Hochzeit für abgesagt.')]),
      choice('laugh','Über die unfreiwillige Seifenoper lachen.',[l('jonas','Ich habe es offenbar geschafft, ein ganzes Kapitel aus einem Wort zu machen.'),l('alp','Talent dazu hast du eindeutig.')],[l('jonas','Rafael hat mir den richtigen Satz gesagt. Wir mussten beide lachen.'),l('magdalena','Dann hat das Gerücht immerhin gute Laune gemacht.')])
    ]),
    gossip('leyla','Der Schal mit einem besonderen Empfänger',[
      l('leyla','Falls ihr etwas über ein geheimnisvolles Paket gehört habt: Es war ein Schal für Rafael. Ich habe ihn selbst ausgesucht.'),
      l('magdalena','Aha! Das klingt nach einer kleinen, sehr persönlichen Aufmerksamkeit.'),
      l('leyla','Ich mag ihn eben. Aber ich weiß nicht, ob er das genauso meint, wenn er mir immer neue Lieder zeigt.'),
      l('alp','Vielleicht sind das seine kleinen Aufmerksamkeiten an dich.')
    ],[
      choice('ask','Leyla Mut zu einem persönlichen Gespräch machen.',[l('leyla','Vielleicht sage ich ihm beim nächsten Treffen, dass ich die Lieder schön finde. Und ihn auch.'),l('magdalena','Das ist doch ein wunderbar ehrlicher Anfang.')]),
      choice('gentle','Dem Flirt seinen gemütlichen Rhythmus lassen.',[l('leyla','Dann genieße ich erst einmal unsere nächsten Gespräche.'),l('alp','Auch ein langsames Lied kann sehr schön sein.')])
    ]),
    gossip('rafael','Ein Lied mit einer kleinen Widmung',[
      l('rafael','Ich habe ein neues Lied geschrieben. Dabei musste ich meistens an Leyla denken. Sie ist übrigens die Einzige, die es noch nicht gehört hat.'),
      l('alp','Dann ist die Überraschung ja noch gerettet.'),
      l('magdalena','Zeig es ihr. Nicht als großer Auftritt, einfach ganz persönlich.'),
      l('rafael','Das klingt eigentlich nach genau dem, was ich mir wünsche.')
    ],[
      choice('song','Das Lied soll Leyla zuerst hören.',[l('rafael','Gut, ich spiele es ihr bei unserem nächsten Treffen vor.'),l('magdalena','Wir wünschen euch einen richtig schönen Moment.')]),
      choice('words','Erst ehrlich sagen, was das Lied bedeutet.',[l('rafael','Ich sage ihr, dass ich gern Zeit mit ihr verbringe. Dann hört sie das Lied vielleicht anders.'),l('alp','Das ist sehr schön ausgedrückt.')])
    ]),
    gossip('mina','Candela: Fakten gegen Seifenoper',[
      l('mina','Ich habe die neuesten Geschichten sortiert: Beto und Sofía haben Spaß beim Tanzen, Mateo und Camila gehen gemeinsam auf den Markt.'),
      l('alp','Und die berüchtigte Affäre mit dem geheimnisvollen Paket?'),
      l('mina','Ein Schal. Die große Verlobung? Jonas hat sich verhört. Leyla und Rafael mögen sich wirklich, aber das ist ihre Sache.'),
      l('magdalena','Das Candela hat eine wunderschöne kleine Seifenoper. Ganz ohne erfundene Katastrophen.')
    ],[
      choice('happy','Die kleinen Liebesgeschichten feiern.',[l('mina','Das Schöne ist: Die Wahrheit war mindestens genauso charmant wie die Gerüchte.'),l('alp','Ein sehr würdiges Fazit fürs Candela.')],[l('mina','Ich habe später Leyla und Rafael zusammen lachen sehen. Mehr Fakten brauche ich wirklich nicht.'),l('magdalena','Dann lassen wir es bei diesem schönen Ende.')]),
      choice('kind','Klatsch künftig mit einem Augenzwinkern genießen.',[l('mina','Beobachten, schmunzeln, nichts behaupten, was wir nicht wissen. Deal?'),l('magdalena','Deal. Mit gutem Essen und guter Laune.')],[l('mina','Bei der nächsten spektakulären Geschichte frage ich erst mal ganz freundlich nach.'),l('alp','Unser Candela bleibt der beste Ort für kleine, schöne Wahrheiten.')])
    ])
  ];
  const byGuest=new Map(GOSSIP.map(g=>[g.guestId,g]));
  const byId=new Map([...CHAPTERS,...GOSSIP,FINALE].map(s=>[s.id,s]));
  const echoId=id=>'echo-'+id;
  const known=id=>typeof id==='string'&&(byId.has(id)||(id.startsWith('echo-')&&byGuest.has(id.slice(5))&&byGuest.get(id.slice(5)).choices.some(c=>Array.isArray(c.echo))));
  const uniqueKnown=value=>Array.isArray(value)?[...new Set(value.filter(known))]:[];
  const integer=(value,fallback=0)=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):fallback;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const cloneLines=lines=>lines.map(x=>({...x}));

  function orderedNarrative(ids){
    // Repair corrupted arrival order without reordering independent guest conversations.
    const queuedChapters=ids.filter(id=>id.startsWith('chapter-')).sort((a,b)=>Number(a.slice(8))-Number(b.slice(8)));
    const ordered=ids.map(id=>id.startsWith('chapter-')?queuedChapters.shift():id);
    const finaleIndex=ordered.indexOf(FINALE.id),lastChapterIndex=ordered.reduce((last,id,i)=>id.startsWith('chapter-')?i:last,-1);
    if(finaleIndex>=0&&finaleIndex<lastChapterIndex){ordered.splice(finaleIndex,1);ordered.splice(lastChapterIndex,0,FINALE.id)}
    return ordered;
  }
  function create(saved){
    const src=saved&&typeof saved==='object'?saved:{};
    let unlocked=uniqueKnown(src.unlocked),read=uniqueKnown(src.read),pending=uniqueKnown(src.pending).filter(id=>!read.includes(id));
    for(const id of [...read,...pending])if(!unlocked.includes(id))unlocked.push(id);
    const choices={},echoes={},met={},servedCount=integer(src.served);
    for(const g of GOSSIP){
      const recorded=src.choices&&src.choices[g.id];
      if(g.choices.some(c=>c.id===recorded))choices[g.id]=recorded;
      const echo=src.echoes&&src.echoes[g.guestId],selected=g.choices.find(c=>c.id===choices[g.id]),eid=echoId(g.guestId);
      if(selected?.echo){
        // Repair interrupted/older saves that kept the answer but lost the scheduling entry.
        // An already discovered echo remains one-time, even if its flag vanished.
        echoes[g.guestId]={dueAt:echo?.dueAt==null?servedCount+5:integer(echo.dueAt,servedCount+5),queued:unlocked.includes(eid)};
      }else{
        // A malformed echo without its triggering answer must never be shown.
        unlocked=unlocked.filter(id=>id!==eid);read=read.filter(id=>id!==eid);pending=pending.filter(id=>id!==eid);
      }
      if(src.met&&src.met[g.guestId])met[g.guestId]=true;
      if(unlocked.includes(g.id)||choices[g.id])met[g.guestId]=true;
    }
    pending=orderedNarrative(pending);
    return {
      version:VERSION,served:servedCount,nextGuestAt:Math.max(FIRST_GOSSIP,integer(src.nextGuestAt,FIRST_GOSSIP)),
      unlocked,read,pending,choices,echoes,met,
      level:Math.min(10,Math.max(0,integer(src.level))),
      finaleUnlocked:unlocked.includes(FINALE.id),completed:read.includes(FINALE.id)||!!(src.completed&&unlocked.includes(FINALE.id)&&!pending.includes(FINALE.id))
    };
  }
  function enqueue(story,id){
    if(!known(id)||story.unlocked.includes(id))return false;
    story.unlocked.push(id);story.pending.push(id);return true;
  }
  function sync(story,progress={}){
    // Use the actual restaurant rank as authority. A repaired or migrated save
    // must not queue future chapters merely because a stale nested rank was higher.
    const level=Math.min(10,Math.max(1,integer(progress.level,story.level||1)));
    story.level=level;
    for(let n=1;n<=level;n++)enqueue(story,'chapter-'+n);
    // Never auto-finish on entering level 10, or just reaching the Ruf goal.
    const finalEligible=level===10&&integer(progress.reputation)>=FINALE_REPUTATION&&progress.campaignCompleted===true;
    if(finalEligible){enqueue(story,FINALE.id);story.finaleUnlocked=story.unlocked.includes(FINALE.id)}
    else if(Object.prototype.hasOwnProperty.call(progress,'campaignCompleted'))story.finaleUnlocked=false;
    story.pending=orderedNarrative(story.pending);
    // Keep historical archive entries rather than deleting players' read progress;
    // next/journal/replay suppress anything beyond the actual repaired rank.
    return story;
  }
  function served(story,progress={}){
    sync(story,progress);const g=guestById.get(progress.guestId);
    // Numerical guest indices are deliberately not accepted: core supplies stable IDs.
    // Unknown or locked guest IDs cannot introduce or advance narrative cadence.
    if(!g||g.unlockLevel>story.level)return story;
    story.served++;story.met[g.id]=true;
    // Free play after the one-time finale is still free: optional existing guest
    // conversations and their echoes remain discoverable, never new main chapters.
    // The UI queues them for voluntary reading; they do not create obligations.
    const echo=story.echoes[g.id],gossipId='guest-'+g.id;
    if(story.served<story.nextGuestAt)return story;
    // Echoes are rare, tied to the same returning guest and never interrupt a chapter.
    if(echo&&!echo.queued&&story.served>=echo.dueAt&&story.read.includes(gossipId)){
      if(enqueue(story,echoId(g.id))){echo.queued=true;story.nextGuestAt=story.served+GOSSIP_GAP;return story}
    }
    if(!story.unlocked.includes(gossipId)&&enqueue(story,gossipId))story.nextGuestAt=story.served+GOSSIP_GAP;
    return story;
  }
  function sceneDefinition(story,id){
    if(byId.has(id))return byId.get(id);
    if(typeof id==='string'&&id.startsWith('echo-')){
      const guestId=id.slice(5),scene=byGuest.get(guestId),chosen=scene&&scene.choices.find(c=>c.id===story.choices[scene.id]);
      if(chosen?.echo)return {id,kind:'echo',guestId,title:'Wiedersehen mit '+guestById.get(guestId).name,lines:chosen.echo};
    }
    return null;
  }
  function accessible(story,id){
    const def=sceneDefinition(story,id);if(!def)return false;
    if(def.kind==='finale')return story.finaleUnlocked;
    if(def.kind==='chapter')return def.chapter<=story.level;
    if(def.guestId)return (guestById.get(def.guestId)?.unlockLevel||99)<=story.level;
    return false;
  }
  function view(story,id){
    const def=sceneDefinition(story,id);if(!def)return null;
    const result={id:def.id,kind:def.kind,title:def.title,lines:cloneLines(def.lines),read:story.read.includes(id)};
    if(def.chapter!==undefined)result.chapter=def.chapter;
    if(def.guestId)result.guestId=def.guestId;
    if(def.choices){result.choices=def.choices.map(c=>({id:c.id,label:c.label}));const chosen=def.choices.find(c=>c.id===story.choices[id]);if(chosen){result.selectedChoice=chosen.id;result.reply=cloneLines(chosen.reply)}}
    return result;
  }
  function next(story){
    // Find the next unresolved scene, with chronological order preserved.
    const id=story.pending.find(id=>story.unlocked.includes(id)&&!story.read.includes(id)&&accessible(story,id));
    return id?view(story,id):null;
  }
  function choose(story,id,choiceId){
    if(!story.pending.includes(id)||!accessible(story,id))return null;
    const def=byId.get(id);if(def?.kind!=='guest')return null;
    const prior=story.choices[id],selected=def.choices.find(c=>c.id===(prior||choiceId));
    if(!selected)return null;
    // A resumed pending scene always returns the original immediate response,
    // even if another answer was tapped after reload.
    if(!prior){story.choices[id]=selected.id;if(selected.echo&&!story.echoes[def.guestId])story.echoes[def.guestId]={dueAt:story.served+5,queued:false}}
    return {choiceId:selected.id,lines:cloneLines(selected.reply)};
  }
  function markRead(story,id){
    if(!story.unlocked.includes(id)||!accessible(story,id))return false;
    if(!story.read.includes(id))story.read.push(id);story.pending=story.pending.filter(p=>p!==id);
    if(id===FINALE.id)story.completed=true;
    return true;
  }
  function finish(story,id){if(!story.pending.includes(id))return false;return markRead(story,id)}
  function skip(story,id){
    // Skipped scenes are still available in the journal and are NOT counted as read.
    if(!story.pending.includes(id)||!accessible(story,id))return false;
    story.pending=story.pending.filter(p=>p!==id);
    if(id===FINALE.id)story.completed=true;
    return true;
  }
  function replay(story,id){return story.unlocked.includes(id)&&accessible(story,id)?view(story,id):null}
  function journal(story){
    // Main plot remains in rank order; optional conversations retain arrival order.
    return orderedNarrative(story.unlocked.filter(id=>accessible(story,id))).map(id=>view(story,id)).filter(Boolean);
  }
  function guests(story,level=story.level){
    level=Math.min(10,Math.max(1,integer(level,story.level)));
    return GUESTS.map(g=>({...g,unlocked:g.unlockLevel<=level,met:!!story.met[g.id],
      sceneUnlocked:story.unlocked.includes('guest-'+g.id),sceneRead:story.read.includes('guest-'+g.id)}));
  }
  function pendingCount(story){return story.pending.filter(id=>!story.read.includes(id)&&accessible(story,id)).length}
  function remainingOptional(story,level=story.level){
    level=Math.min(10,Math.max(1,integer(level,story.level||1)));
    return GUESTS.filter(g=>g.unlockLevel<=level).reduce((count,g)=>{
      const guestId='guest-'+g.id,eid=echoId(g.id),echo=story.echoes[g.id];
      return count+(!story.unlocked.includes(guestId)?1:0)+(echo&&story.read.includes(guestId)&&!story.unlocked.includes(eid)?1:0);
    },0);
  }
  // Return independent copies for display data; state and internal definitions do not leak.
  return Object.freeze({VERSION,FINALE_REPUTATION,GUESTS:copy(GUESTS),CHAPTERS:copy(CHAPTERS),FINALE:copy(FINALE),create,sync,served,next,choose,finish,skip,markRead,replay,journal,guests,pendingCount,remainingOptional});
});
