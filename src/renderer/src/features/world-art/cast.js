// pokeHog's cast, drawn in code: overworld sprites (24 x 30 units, four ways, walk and idle) and portraits (40 units
// across, 80 x 80 at the old grid's 2) in moods. Everything is drawn on a grid of SC pixels to the unit: the game's
// 480 x 270 grid is 1.5 (art/grid.ts), and `withGrid` draws one piece finer (portraits, the fighters). Ray approved this cast on crankhog.app/draftwork/pet-battles/pokehog/cast/ (December
// 2026); this is the same drawing code as that page, as a module, so the page and the game never drift apart. It
// stays plain JavaScript (typed by cast.d.ts) while the art is still changing; it becomes TypeScript before it ships.
/* eslint-disable */
import { S } from './grid'
const NIGHT='#111d36',RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
/* a half pixel goes to the even side, so a sprite and its mirror image round alike (left and right tusks the same width) */
const R=v=>{const f=Math.floor(v),d=v-f;return d>.5+1e-9?f+1:d<.5-1e-9?f:(f%2===0?f:f+1)};
/* pixels to a unit for whatever is being drawn now */
let SC=S;
function withGrid(s,f){const was=SC;SC=s;try{return f()}finally{SC=was}}
function cv(w,h){const c=document.createElement('canvas');c.width=Math.round(w*SC);c.height=Math.round(h*SC);const g=c.getContext('2d');g.imageSmoothingEnabled=false;return [c,g]}
function outline(c,col=NIGHT){const g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h),a=d.data,[r,gg,b]=rgb(col);
 for(let i=3;i<a.length;i+=4)a[i]=a[i]>110?255:0;
 const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&a[(y*w+x)*4+3]===255,mark=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!solid(x,y)&&(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)))mark.push((y*w+x)*4);
 for(const i of mark){a[i]=r;a[i+1]=gg;a[i+2]=b;a[i+3]=255}g.putImageData(d,0,0);return c}
/* drawing kit on a unit grid u (1 for sprites, 2 for portraits), times SC, shifted by (ox, oy) units */
function kit(g,u=1,ox=0,oy=0){u=u*SC;const X0=ox*u,Y0=oy*u;g=shifted(g,X0,Y0);const K={
 r(x,y,w,h,c){g.fillStyle=c;const X=R(x*u),Y=R(y*u);g.fillRect(X,Y,Math.max(1,R((x+w)*u)-X),Math.max(1,R((y+h)*u)-Y))},
 /* a point: one pixel on the game's grid, more on a finer one (two thirds of a unit, never under a pixel) */
 p(x,y,c){g.fillStyle=c;const n=Math.max(1,R(u*2/3));g.fillRect(R(x*u),R(y*u),n,n)},
 e(cx,cy,rx,ry,c){g.fillStyle=c;const RY=Math.round(ry*u);for(let y=-RY;y<=RY;y++){const w=Math.round(rx*u*Math.sqrt(Math.max(0,1-(y*y)/(RY*RY||1))));g.fillRect(Math.round(cx*u-w),Math.round(cy*u+y),w*2+(u>1?0:1),1)}},
 d(cx,cy,rx,ry,c,l=.5){g.fillStyle=c;const RY=Math.round(ry*u);for(let y=-RY;y<=RY;y++){const w=Math.round(rx*u*Math.sqrt(Math.max(0,1-(y*y)/(RY*RY||1))));for(let x=-w;x<=w;x++){const X=Math.round(cx*u+x),Y=Math.round(cy*u+y);if(BAYER[(Y&3)*4+(X&3)]<l)g.fillRect(X,Y,1,1)}}},
 dr(x,y,w,h,c,l=.5){g.fillStyle=c;for(let Y=Math.round(y*u);Y<Math.round((y+h)*u);Y++)for(let X=Math.round(x*u);X<Math.round((x+w)*u);X++)if(BAYER[(Y&3)*4+(X&3)]<l)g.fillRect(X,Y,1,1)},
 s(cx,cy,rx,ry,base,sh,dk,th=.35){const RY=Math.round(ry*u);for(let y=-RY;y<=RY;y++){const w=Math.round(rx*u*Math.sqrt(Math.max(0,1-(y*y)/(RY*RY||1))));for(let x=-w;x<=w+(u>1?-1:0);x++){const X=Math.round(cx*u+x),Y=Math.round(cy*u+y);const v=(x/(rx*u)+y/(ry*u))*.72;let c=base;if(v>th+.42&&dk)c=dk;else if(v>th+.36&&dk&&BAYER[(Y&3)*4+(X&3)]<.5)c=dk;else if(v>th)c=sh;else if(v>th-.07&&BAYER[(Y&3)*4+(X&3)]<.5)c=sh;g.fillStyle=c;g.fillRect(X,Y,1,1)}}},
 /* a filled polygon, pixel by pixel: a pixel is in when its middle is, so edges stay hard */
 t(pts,c){g.fillStyle=c;const P=pts.map(q=>[q[0]*u,q[1]*u]);let y0=Infinity,y1=-Infinity;for(const q of P){y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
  for(let Y=Math.floor(y0);Y<Math.ceil(y1);Y++){const yc=Y+.5,xs=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[1]<=yc)!==(b[1]<=yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
   xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const X0=Math.ceil(xs[k]-.5),X1=Math.floor(xs[k+1]-.5);if(X1>=X0)g.fillRect(X0,Y,X1-X0+1,1)}}},
 /* a one-pixel frame round a box, and a one-pixel ring, at the grid's own pixel */
 o(x,y,w,h,c){g.fillStyle=c;const X=Math.round(x*u),Y=Math.round(y*u),W2=Math.round((x+w)*u)-X,H2=Math.round((y+h)*u)-Y;g.fillRect(X,Y,W2,1);g.fillRect(X,Y+H2-1,W2,1);g.fillRect(X,Y,1,H2);g.fillRect(X+W2-1,Y,1,H2)},
 ring(cx,cy,rad,c){g.fillStyle=c;const R=rad*u,n=Math.ceil(R*8);const seen=new Set();for(let i=0;i<n;i++){const a=i/n*Math.PI*2,X=Math.round(cx*u+Math.cos(a)*R),Y=Math.round(cy*u+Math.sin(a)*R),k=X+','+Y;if(!seen.has(k)){seen.add(k);g.fillRect(X,Y,1,1)}}},
 /* a size in units, in pixels */
 px(v){return Math.round(v*u)}};return K}
/* the kit's drawing, moved by whole pixels (the leader's portrait sits a little up and left) */
function shifted(g,X,Y){if(!X&&!Y)return g;X=Math.round(X);Y=Math.round(Y);return{set fillStyle(v){g.fillStyle=v},get fillStyle(){return g.fillStyle},fillRect(x,y,w,h){g.fillRect(x+X,y+Y,w,h)},beginPath(){g.beginPath()},moveTo(x,y){g.moveTo(x+X,y+Y)},lineTo(x,y){g.lineTo(x+X,y+Y)},closePath(){g.closePath()},fill(){g.fill()}}}

/* ---------------- the cast ---------------- */
const C={
 loin:{name:'Loin',role:'The middle child. Fifteen, loud, last in for supper. Tusks not in yet, his brother\'s old jersey, a crate on his bike.',
  hide:'#e9a2ab',sh:'#c8818d',dk:'#a86470',snout:'#f2b8bf',shirt:'#d7b24a',shirt2:'#b08f30',pants:'#3b4a6b',tusk:1,hair:'tuft',hairC:'#c8818d',scarf:'#be222a',size:1},
 tusker:{name:'Tusker',role:'The father. Best racer in the valley twenty years ago, and says so. Bad hip, a cane, an old racing cap, a great deal of swearing.',
  hide:'#a88a76',sh:'#7f6656',dk:'#5e4a3e',snout:'#b89a86',shirt:'#5d7044',shirt2:'#3e4b2e',pants:'#3a3a44',tusk:4,whisk:true,hat:'cap',hatC:'#be222a',braces:'#3a2a22',cane:true,size:1.1,heavy:true},
 marjoram:{name:'Marjoram',role:'The mother. Runs the farm, the house, the council and Tusker. Sharp, funny, tired. Never looks at the crate.',
  hide:'#d9a06a',sh:'#b07a40',dk:'#8a5a2c',snout:'#e6b484',shirt:'#7a5aa8',shirt2:'#5a3f80',pants:'#4a3a5a',tusk:0,hair:'bun',hairC:'#8a4a2a',apron:true,kerchief:'#e8c95a',size:1.02},
 barnaby:{name:'Barnaby',role:'The eldest. Quiet, serious, ferociously fast. Lowfield blue kit, a letter from Halden in his pocket. "Breathe out on climbs."',
  hide:'#b98f6c',sh:'#8f6a4c',dk:'#6a4c34',snout:'#c8a080',shirt:'#3b6ea8',shirt2:'#2a5080',pants:'#2e3448',tusk:2,hair:'short',hairC:'#5a3e2a',stripe:'#efe9dc',size:1.12,tall:true},
 hester:{name:'Hester',role:'The youngest. Nine, fierce, small, outrageously competitive. Pigtails, dungarees, freckles, and a pigeon she trained herself.',
  hide:'#e3c09a',sh:'#bf9a74',dk:'#9a7650',snout:'#eccaa8',shirt:'#efe9dc',shirt2:'#cfc6b2',pants:'#5a7ab0',tusk:0,hair:'tails',hairC:'#a0603a',ribbon:'#be222a',freckles:true,dungarees:'#5a7ab0',size:.82},
 coyle:{name:'Old Coyle',role:'The Lowfield bridge keeper. Has never once collected a toll. Keeps Hester\'s pigeon loft and a tricycle he built in his twenties.',
  hide:'#cdb8a6',sh:'#a8927e',dk:'#7e6a58',snout:'#dac6b4',shirt:'#8a6a4a',shirt2:'#6a4e34',pants:'#4a4a3a',tusk:3,whisk:true,brows:'#f4efe4',hat:'flat',hatC:'#5a5a4a',glasses:true,hunch:true,size:.95},
 brannock:{name:'Brannock',role:'Toll-rider at the Bramblecross bridge. A bully in Family black and gold, with a razorback on a chain he doesn\'t deserve.',
  hide:'#8a7464',sh:'#66544a',dk:'#4a3c34',snout:'#9a8474',shirt:'#24242c',shirt2:'#14141a',pants:'#2a2a30',tusk:5,scar:true,studs:'#d8b84a',band:'#d8b84a',size:1.22,heavy:true},
 collector:{name:'The collector',role:'A Family rider with a ledger. Crosses a line out of his book at the Lowfield gate and leaves with his hat in his hand.',
  hide:'#b8a8a0',sh:'#948078',dk:'#6e5c56',snout:'#c8b8b0',shirt:'#24242c',shirt2:'#14141a',pants:'#2a2a30',tusk:1,hat:'brim',hatC:'#1a1a20',band:'#d8b84a',ledger:true,thin:true,size:1.02},
 leader:{name:'The masked leader',size:1.3,role:'The main villain, a head taller than anyone. Comes up the lane on midsummer night. Speaks very softly. Takes his gloves off one finger at a time. Perfectly turned out under the mask: a long coat with a crimson lining, a polished steel mask etched in gold with the Hogfather\'s mark, and pale gloves he never seems to wear.',mask:true,lead:true,size:1.08,pants:'#0c0f18'},
 rider:{name:'A masked rider',role:'Twelve of them, in black, in the Hogfather\'s iron masks. No colours, no banners, no hurry.',mask:true,size:1.04,pants:'#0c0f18'},
};
const MOODS={loin:['Happy','Cheeky','Scared'],tusker:['Telling a story','Laughing','Furious'],marjoram:['Unimpressed','Fond','Steady'],barnaby:['Serious','Almost a smile','Cold'],hester:['Fierce','Triumphant','Sulking'],coyle:['Kind','Amused','Grieving'],brannock:['Sneer','Threat','Grin'],collector:['Polite','Reading','Ashamed'],leader:['Soft','Gloves off','Listening'],rider:['Still','Turned','Close']};
/* villagers: Lowfield and the Bramblecross market (Act I). One line each, the first thing they say. */
const NPCS=[
 ['wynn','Wynn Thatcher','Lowfield','Thatches every roof in the valley and swears the rain follows him from house to house.','"Mind the ladder. Mind it."',{hide:'#d8b08a',sh:'#b08a64',dk:'#8a6a48',snout:'#e4c0a0',shirt:'#8a6a3a',shirt2:'#6a5028',pants:'#4a4030',tusk:1,hat:'brim',hatC:'#e8c95a',band:'#8a6a3a',item:'sack'}],
 ['dot','Dot Ferris','Lowfield','Runs the bakery. Up before Marjoram, which nobody else manages.','"If it\'s warm, it\'s not for you."',{hide:'#e8b4a8',sh:'#c8908a',dk:'#a06c68',snout:'#f2c6bc',shirt:'#e8e2d2',shirt2:'#c8bfa8',pants:'#6a5a4a',tusk:0,hair:'bun',hairC:'#6a4a3a',kerchief:'#5a8ac8',apron:true,item:'bread',size:1.04,heavy:true}],
 ['sorrel','Sorrel','Lowfield','The farrier\'s apprentice. Soot to the elbows, a hammer always in hand.','"Shoes, wheels, gates. Not swords."',{hide:'#9a7a68',sh:'#7a5e4e',dk:'#5a443a',snout:'#ac8c7a',shirt:'#5a4a3a',shirt2:'#3a2e24',pants:'#3a3a44',tusk:2,hair:'short',hairC:'#2a2220',apron:true,apronC:'#6a4a2a',item:'hammer'}],
 ['pell','Gaffer Pell','Lowfield','Has ridden every Lowfield Fair for sixty years on the same hay bike. Never finished one.','"This is my year."',{hide:'#c8b4a4',sh:'#a8927e',dk:'#7e6a58',snout:'#d8c4b4',shirt:'#6a7a4a',shirt2:'#4a5a34',pants:'#5a4a3a',tusk:3,whisk:true,brows:'#f4efe4',hat:'brim',hatC:'#e8c95a',band:'#be222a',hunch:true,size:.95}],
 ['briar','Nan Briar','Lowfield','Keeps bees on the hill above the bridge and talks to them more than to people.','"They know when you\'re lying."',{hide:'#e0b898',sh:'#bc9470',dk:'#94704c',snout:'#ecc8a8',shirt:'#e8e2d2',shirt2:'#c8bfa8',pants:'#8a7a5a',tusk:0,hat:'veil',hatC:'#e8e2d2',band:'#8a7a5a',item:'jar',hunch:true}],
 ['ottery','Miss Ottery','Lowfield','The schoolteacher. Taught all three Lowfield children, and has opinions about each.','"Loin. Sit down. No, the other way."',{hide:'#eac0c4',sh:'#c89aa0',dk:'#a0747c',snout:'#f4ccd0',shirt:'#5a6a8a',shirt2:'#3e4a66',pants:'#3e4a66',tusk:0,hair:'bun',hairC:'#d8d0c8',glasses:true,scarf:'#8a4a6a',item:'book',tall:true,thin:true}],
 ['rufus','Rufus Crane','Lowfield','The miller. Flour in his whiskers, in his ears, in his tea.','"Grind\'s Thursday. Always was."',{hide:'#e0c8b8',sh:'#bca490',dk:'#948070',snout:'#ecd8c8',shirt:'#c8c0b0',shirt2:'#a8a090',pants:'#7a7266',tusk:2,whisk:true,hat:'cap',hatC:'#e8e2d2',item:'sack',size:1.1,heavy:true,dust:true}],
 ['bess','Bess Hollin','Lowfield','Keeps the Wheel and Plough. Knows every rider\'s drink and every rider\'s debts.','"Tusker\'s tab? Ask his wife."',{hide:'#d8988a',sh:'#b4746a',dk:'#8a544c',snout:'#e4aca0',shirt:'#8a2a3a',shirt2:'#641e2a',pants:'#3a2a32',tusk:0,hair:'tails',hairC:'#e8c95a',ribbon:'#8a2a3a',apron:true,item:'mug',heavy:true}],
 ['hob','Hob Danter','Lowfield','Heckles every race in the valley from the same wall. Has never once been on a bike.','"Pedal, you pudding!"',{hide:'#e8a0a0',sh:'#c47c7c',dk:'#9c5a5a',snout:'#d86a6a',shirt:'#6a5a7a',shirt2:'#4a3e58',pants:'#4a4a3a',tusk:1,hat:'flat',hatC:'#4a4a3a',item:'bottle',heavy:true}],
 ['mags','Mags Tolley','Lowfield','Makes the cheese the Fair is raced for. Takes it very seriously.','"Nineteen years. It\'s a good cheese."',{hide:'#d6b28c',sh:'#b28e68',dk:'#8a6a48',snout:'#e2c0a0',shirt:'#e8e2d2',shirt2:'#c8bfa8',pants:'#5a6a4a',tusk:0,hair:'short',hairC:'#8a6a4a',apron:true,apronC:'#5a8ac8',stripes:true,item:'cheese',size:1.04}],
 ['lark','Lark Ferris','Lowfield','Dot\'s girl, Hester\'s age, and her sworn enemy in the children\'s race.','"Hester cheats. Everyone knows."',{hide:'#f0c0b8',sh:'#cc9a92',dk:'#a4766e',snout:'#f6d0c8',shirt:'#e8c95a',shirt2:'#c8a83a',pants:'#8a5a9a',tusk:0,hair:'tails',hairC:'#3a2a22',ribbon:'#5a8ac8',size:.82}],
 ['tam','Tam and Tibb','Lowfield','Twin piglets who chase the hens, the goat and, given the chance, the post rider.','"We didn\'t!"',{hide:'#f2b0b8',sh:'#d08c96',dk:'#a86a74',snout:'#f8c4ca',shirt:'#5aa88a',shirt2:'#3e8a6e',pants:'#3b4a6b',tusk:0,hair:'tuft',hairC:'#d08c96',size:.8}],
 ['jory','Old Jory','Lowfield','Fishes off the bridge every morning. Has caught nothing since the spring of the flood.','"They\'re down there. I hear them."',{hide:'#b8a898',sh:'#98887a',dk:'#726458',snout:'#c8b8a8',shirt:'#4a6a7a',shirt2:'#34505e',pants:'#4a4a3a',tusk:3,whisk:true,hat:'flat',hatC:'#2e4a6a',item:'rod',hunch:true}],
 ['ebb','Brother Ebb','Lowfield','Keeps the little chapel by the waystone. Rings the bell for weddings, funerals and the Fair.','"Bless the road, and all who ride it."',{hide:'#c8b0a8',sh:'#a88e86',dk:'#806a64',snout:'#d6c0b8',shirt:'#3a3a44',shirt2:'#26262e',pants:'#3a3a44',tusk:1,robe:true,item:'bell',tall:true}],
 ['corin','Corin Vale','On the road','The Wardens\' post rider. Comes through Lowfield twice a week; he brought Barnaby\'s letter from Halden.','"Letter for Lowfield farm. Big one."',{hide:'#d8b0a0',sh:'#b48c7c',dk:'#8a6a5c',snout:'#e4c0b0',shirt:'#2a5080',shirt2:'#1e3a60',pants:'#2e3448',tusk:2,hat:'cap',hatC:'#2a5080',stripe:'#d8b84a',item:'satchel'}],
 ['ama','Ama Penn','Bramblecross','Sells cloth at the Bramblecross market. Has measured every rider in the valley for kit at least once.','"Arms out. No, out."',{hide:'#b88a6a',sh:'#94684c',dk:'#6e4c34',snout:'#c89c7c',shirt:'#c8582a',shirt2:'#a03e1a',pants:'#5a3a6a',tusk:0,hair:'bun',hairC:'#2a1a14',kerchief:'#e8c95a',item:'cloth'}],
 ['quill','Tobias Quill','Bramblecross','The toll clerk at the Bramblecross bridge. Writes down what Brannock takes. Hates it.','"I only write it down."',{hide:'#c0b0b8',sh:'#9c8c94',dk:'#766870',snout:'#d0c0c8',shirt:'#3a3a4a',shirt2:'#26262e',pants:'#2a2a30',tusk:0,glasses:true,hair:'short',hairC:'#5a5a5a',band:'#d8b84a',item:'book',thin:true}],
 ['ned','Ned Barrow','Bramblecross','Sells apples and pears from a cart. Gives Loin one every market day and tells him not to tell Barnaby.','"Go on. Quick, before he looks."',{hide:'#e0a890',sh:'#bc846e',dk:'#94644e',snout:'#ecbca6',shirt:'#5a7a3a',shirt2:'#3e5a26',pants:'#5a4a3a',tusk:2,hat:'cap',hatC:'#5a7a3a',apron:true,item:'apple',heavy:true}],
 ['warden','Sergeant Hollis','Bramblecross','Runs the Wardens\' post at Bramblecross, which is mostly shut. Has been told where the Family drinks, and has never once gone in.','"Post\'s shut to callers."',{hide:'#c4a890',sh:'#a08670',dk:'#7a6450',snout:'#d4b8a0',shirt:'#2a5080',shirt2:'#1e3a60',pants:'#2e3448',tusk:3,whisk:true,hat:'cap',hatC:'#2a5080',stripe:'#d8b84a',heavy:true}],
 ['tollrider','Family toll-rider','Bramblecross','One of Brannock\'s riders on the bridge. Black and gold, young, laughs too much.','"Penny a wheel."',{hide:'#a8907e',sh:'#86705e',dk:'#644e40',snout:'#b8a08e',shirt:'#24242c',shirt2:'#14141a',pants:'#2a2a30',tusk:2,band:'#d8b84a',hat:'cap',hatC:'#1a1a20',hair:'tuft',hairC:'#2a2220'}],
 ['doorguard','The door guard','Bramblecross','Stands in front of the Family\'s counting house and is wider than the door.','"Hop it."',{hide:'#94806e',sh:'#74604e',dk:'#544438',snout:'#a4907e',shirt:'#24242c',shirt2:'#14141a',pants:'#2a2a30',tusk:4,scar:true,band:'#d8b84a',hat:'brim',hatC:'#1a1a20',heavy:true,tall:true,size:1.12}],
 ['fell','Tobin Fell','Bramblecross','The Family\'s bookkeeper. A small exact man with reading glasses on a chain. Knows where every penny in the valley went.','"To the penny."',{hide:'#d4c4b8',sh:'#b0a094',dk:'#887a70',snout:'#e0d2c6',shirt:'#4a4a52',shirt2:'#34343a',pants:'#2a2a30',tusk:0,glasses:true,hair:'short',hairC:'#8a8a8a',band:'#d8b84a',item:'book',thin:true,size:.92}],
 ['bryn','Bryn Ashby','Bramblecross','Bakes for the market. Floury to the elbow, and gives away more than she sells.','"If it\'s warm, eat it."',{hide:'#e4b0a0',sh:'#c08c7c',dk:'#9a6a5c',snout:'#f0c2b2',shirt:'#c8a06a',shirt2:'#a07e4a',pants:'#5a4a3a',tusk:0,hair:'bun',hairC:'#8a5a2a',kerchief:'#be222a',apron:true,item:'bread',heavy:true}],
 ['pim','Pim','Bramblecross','A market kid who follows the toll-riders round and wants to be one. Not for much longer.','"Is that the Family\'s?"',{hide:'#e8b49a',sh:'#c69078',dk:'#a06e58',snout:'#f4c6ae',shirt:'#5a8ac8',shirt2:'#3e6aa0',pants:'#6a5a3a',tusk:0,hair:'tuft',hairC:'#6a3a1a',freckles:true,size:.8,legs:true}],
 ['wenna','Wenna Hale','Bramblecross','Keeps the Toll Gate inn. Has heard every story in the valley twice and believes about half.','"Stew\'s a penny."',{hide:'#d0a090',sh:'#ac7c6c',dk:'#865c4e',snout:'#dcb2a2',shirt:'#6a3a5a',shirt2:'#4a2840',pants:'#3a3040',tusk:1,hair:'bun',hairC:'#3a2a2a',kerchief:'#e8c95a',apron:true,apronC:'#e8e2d2'}],
 ['jem','Jem Coker','On the road','A drover. Has walked cattle past every farm in the valley for twenty years, and drinks at the Toll Gate in between.','"Best beans in the valley."',{hide:'#b8907a',sh:'#946e5a',dk:'#6e5040',snout:'#c8a08a',shirt:'#6a5a3a',shirt2:'#4a3e26',pants:'#4a4030',tusk:3,whisk:true,hat:'brim',hatC:'#5a4a30',band:'#3a2a1a',heavy:true}],
 ['agathe','Mother Agathe','The Sawtooth','Keeps a farm at the top of the Sawtooth with two old dogs. Everyone in the valley says the Family\'s money goes up the mountain to her.','"Sit down before you fall down."',{hide:'#c8a08a',sh:'#a07a66',dk:'#7a5a4a',snout:'#d8b4a0',shirt:'#5a6a4a',shirt2:'#3e4a32',pants:'#3a3a32',tusk:2,hair:'bun',hairC:'#b8b4ac',apron:true,apronC:'#d8d0bc',item:'spoon',size:1.28,heavy:true,big:true}],
 ['sable','Sable','Gloamwood','Keeps the gates of Gloamwood for the Family and lets riders in at dusk, one at a time, by the sound of their freewheel. Nobody can say how old she is.','"Wheel."',{hide:'#9a8a86',sh:'#7a6a68',dk:'#5a4c4c',snout:'#a89894',shirt:'#22242e',shirt2:'#14161c',pants:'#1a1c24',tusk:0,robe:true,hat:'hood',hatC:'#262834',band:'#262834',item:'lantern',itemBack:true,thin:true,tall:true,sleeve:'#2c2e3a',robeC:'#14161c'}],
 ['nightrider','Family night rider','Gloamwood','Rides Gloamwood with no light. Waits in the dark for anyone the Family wants stopped, and hits them once, hard.','"Lights off."',{hide:'#8a7a6e',sh:'#6a5a50',dk:'#4a3e36',snout:'#9a8a7e',shirt:'#16161c',shirt2:'#0c0c10',pants:'#16161c',tusk:2,hat:'cap',hatC:'#0e0e12',capBand:'#1e1e26',hair:'tuft',hairC:'#1a1614',scar:true,scarC:'#5a2a26'}],
 ['isolde','Dame Isolde Varr','The heath','A captain of the Wardens\' road company. Silver hair cropped short, a face like the edge of a slate, and she writes down every second of every ride she sits in on.','"First light."',{hide:'#c8aca0',sh:'#a48a7e',dk:'#7e665c',snout:'#d8bcb0',shirt:'#2a5080',shirt2:'#1e3a60',pants:'#2e3448',tusk:1,hair:'short',hairC:'#d4d4da',tabard:'#d8b84a',tall:true,thin:true,scar:true,scarC:'#8a6a60'}],
 ['wren','Wren','The heath','Isolde\'s squire, a courier from Bridgewater. Faster than Loin and happy to say so. Talks to him as if he were anybody.','"Off my line."',{hide:'#d8b098',sh:'#b48c74',dk:'#8e6a56',snout:'#e4c2aa',shirt:'#2a5080',shirt2:'#1e3a60',pants:'#4a4030',tusk:0,hair:'tails',hairC:'#8a4a24',freckles:true,item:'satchel',thin:true}],
 ['squire','Hask','The heath','A squire in the road company a year longer than Loin. Does the banners. Wants Gristle on a chain.','"I do the banners."',{hide:'#e0b8a4',sh:'#bc9480',dk:'#967060',snout:'#ecc8b4',shirt:'#2a5080',shirt2:'#1e3a60',pants:'#2e3448',tusk:1,hair:'flop',hairC:'#c8a05a',stripe:'#d8b84a'}],
 ['carter','Warden carter','The heath','Drives a supply cart for the Wardens. Oats, rope, Halden stores. Has been held up before.','"It\'s oats."',{hide:'#bc9884',sh:'#987460',dk:'#72544a',snout:'#ccaa94',shirt:'#3e5a7a',shirt2:'#2a3e58',pants:'#4a4030',tusk:2,hat:'brim',hatC:'#5a4a30',band:'#2a5080',heavy:true}],
 ['ivo','Ivo Dacre','The Pan','Runs the drag races on the Pan every full moon, takes the bets, writes everything in his book and never stops talking. Fenn\'s twin.','"Nobody remembers the names."',{hide:'#b4948a',sh:'#90706a',dk:'#6a504c',snout:'#c4a49a',shirt:'#7a2a4a',shirt2:'#5a1a34',pants:'#24242c',tusk:2,whisk:true,hat:'flat',hatC:'#2a2a30',band:'#d8b84a',stripe:'#d8b84a',item:'book',heavy:true}],
 ['fenn','Fenn Dacre','The Pan','Ivo\'s twin, and nothing like him. Nine years unbeaten in the Pan\'s final. Doesn\'t talk.','"I don\'t do the talking."',{hide:'#b4948a',sh:'#90706a',dk:'#6a504c',snout:'#c4a49a',shirt:'#24242c',shirt2:'#14141a',pants:'#2a2a30',tusk:2,band:'#d8b84a',hair:'short',hairC:'#2a2220',thin:true,tall:true,oil:true}],
 /* (Chapter 9) Bridgewater */
 ['vey','Baron Lucan Vey','Bridgewater','Owns all eleven bridges of Bridgewater, and rides every one of them himself. Sixty-one, tall, gold and crimson to the shoes, and the best rider in the city on a short bridge for forty years.','"How lovely."',{hide:'#d0b4a4',sh:'#ac9080',dk:'#866c5e',snout:'#dcc2b2',shirt:'#8a1e2a',shirt2:'#5e1220',pants:'#2a1a20',tusk:2,whisk:true,brows:'#e8e4dc',hair:'short',hairC:'#e8e4dc',tabard:'#d8b84a',stripe:'#d8b84a',tall:true,thin:true,size:1.1}],
 ['vey.rider','The Baron\'s toll-rider','Bridgewater','Keeps the toll-house at Bridge One. Gold where the Family\'s riders are black, and very polite about it.','"It\'s an honour."',{hide:'#c8a490',sh:'#a48270',dk:'#7e6252',snout:'#d8b4a0',shirt:'#8a1e2a',shirt2:'#5e1220',pants:'#2a2a30',tusk:1,band:'#d8b84a',hat:'cap',hatC:'#d8b84a',capBand:'#8a1e2a',hair:'tuft',hairC:'#4a3020'}],
 ['painter','Abel Tarrant','Bridgewater','Paints the bridges gold, all eleven, one after another, for forty years. By the time he gets to the last the first wants doing again.','"Mind the rail."',{hide:'#d8bca8',sh:'#b49884',dk:'#8e7464',snout:'#e4ccb8',shirt:'#e8e2d2',shirt2:'#c8bfa8',pants:'#5a4a3a',tusk:1,whisk:true,hat:'flat',hatC:'#d8b84a',apron:true,apronC:'#d8b84a',item:'hammer',hunch:true}],
 ['edda','Edda','Bridgewater','The apothecary on the east bank. Fevers and boils. Nothing for the legs.','"Not for the legs."',{hide:'#c8a8a0',sh:'#a4847c',dk:'#7e625c',snout:'#d8b8b0',shirt:'#4a6a5a',shirt2:'#344e40',pants:'#3a3a32',tusk:0,hair:'bun',hairC:'#a8a4a0',glasses:true,apron:true,apronC:'#e8e2d2',item:'jar'}],
 ['bw.woman','A Bridgewater woman','Bridgewater','Has a shilling on the race, and a husband with a shilling on the other side.','"Oh, love."',{hide:'#e0b0a0',sh:'#bc8c7c',dk:'#966a5c',snout:'#ecc2b2',shirt:'#5a3a7a',shirt2:'#3e2858',pants:'#3a3040',tusk:0,hair:'bun',hairC:'#6a3a2a',kerchief:'#d8b84a',item:'bread'}],
 ['bw.woman.2','A Bridgewater woman','Bridgewater','Saw the Baron ride the bridges in forty years ago.','"Forty years."',{hide:'#c8a490',sh:'#a48270',dk:'#7e6252',snout:'#d8b4a0',shirt:'#3a6a7a',shirt2:'#2a4e5a',pants:'#3a3a44',tusk:0,hair:'tails',hairC:'#d8d0c8',hunch:true}],
 ['bw.man','A Bridgewater man','Bridgewater','Has paid the Baron a penny a wheel every day for thirty years.','"A lot of pennies."',{hide:'#bc9480',sh:'#98705e',dk:'#72544a',snout:'#cca490',shirt:'#6a5a3a',shirt2:'#4a3e26',pants:'#3a3a44',tusk:2,hat:'flat',hatC:'#3a3a44',heavy:true}],
 ['bw.man.2','A carter','Bridgewater','Needs four bridges to get to work.','"Eight pennies."',{hide:'#d0a890',sh:'#ac846e',dk:'#86644e',snout:'#dcb8a0',shirt:'#7a4a2a',shirt2:'#5a321a',pants:'#4a4030',tusk:3,whisk:true,hat:'brim',hatC:'#5a4a30',band:'#3a2a1a'}],
 ['bw.boy','A Bridgewater boy','Bridgewater','Wants to be a squire. Wants to be a pig.','"Is that the pig?"',{hide:'#ecb8a4',sh:'#c8947e',dk:'#a07260',snout:'#f6c8b4',shirt:'#d8b84a',shirt2:'#b0942e',pants:'#5a4a3a',tusk:0,hair:'tuft',hairC:'#3a2a1a',freckles:true,size:.8,legs:true}],
];
C['brannock.down']=Object.assign({},C.brannock,{hurt:true,after:true});MOODS['brannock.down']=['Beaten','Crying','Begging'];
for(const [id,name,place,role,line,o] of NPCS){C[id]=Object.assign({name,role:`${place}. ${role}`},o);MOODS[id]=[line]}
/* (Chapter 9) the Baron and his painter talk in more than one mood */
MOODS.vey=['Gracious','Showman','Low'];MOODS.painter=['Busy','Pleased','Fed up']
/* (Chapter 8 round 1) the road company's other Wardens, so the camp and the raid have people in them; and Wren on the
   Pan in a black-and-gold cap she got from somewhere (the toll-riders' black cap with its gold band) */
C.company=Object.assign({},C.squire,{name:'A Warden',role:'The heath. One of Isolde\'s road company: blue and gold, a clean chain, and opinions about Lowfield.',hide:'#c49c88',sh:'#a07a68',dk:'#7a5a4c',snout:'#d4ac98',hair:'short',hairC:'#4a3020',stripe:null,tabard:'#d8b84a',tusk:2});MOODS.company=['"Lowfield."']
C['company.2']=Object.assign({},C.company,{hide:'#d8b4a0',sh:'#b4907c',dk:'#8e6c5a',snout:'#e4c2ae',hair:'bun',hairC:'#2a2220',tusk:0,tabard:null,stripe:'#d8b84a'});MOODS['company.2']=MOODS.company
C['wren.cap']=Object.assign({},C.wren,{hat:'cap',hatC:'#1a1a20',band:'#d8b84a',capBand:'#d8b84a'});MOODS['wren.cap']=MOODS.wren
/* (Chapter 8 round 2) the bracket's other riders, so the drawn rider is the one Ivo calls: a boy from the hill farms in
   his work shirt and a flat cap, and the woman who'd won the last two moons, bareheaded, in a racing red */
C['pan.boy']=Object.assign({},C.tollrider,{name:'A boy from the hill farms',role:'The Pan. Round one of the bracket.',hide:'#dcb49a',sh:'#b8907a',dk:'#906c5a',snout:'#e8c4aa',shirt:'#6a8a4a',shirt2:'#4e6a34',pants:'#5a4a34',tusk:0,band:null,hat:'flat',hatC:'#5a4a30',hair:'tuft',hairC:'#a0682a',size:.9});MOODS['pan.boy']=['"Lamp\'s up."']
C['pan.woman']=Object.assign({},C.tollrider,{name:'Two moons unbeaten',role:'The Pan. Round three of the bracket.',hide:'#c49a86',sh:'#a07a68',dk:'#7a5a4c',snout:'#d4aa96',shirt:'#a8302a',shirt2:'#7a2020',pants:'#2a2a30',tusk:0,band:null,hat:null,hair:'tails',hairC:'#1a1414'});MOODS['pan.woman']=['"Two moons."']
// Tibb, Tam's twin: the same piglet in the other shirt, so the two of them can be drawn together
C.tibb=Object.assign({},C.tam,{name:'Tibb',shirt:'#d8a04a',shirt2:'#b07e30'});MOODS.tibb=MOODS.tam
// the collector after the gate, bareheaded: he left with his hat in his hand
/* (Chapter 6 round 3) Agathe carrying her lantern up from the crosses, lit, on its bail in her right hand */
/* (Chapter 7 round 1) Sable at dusk, before she lights it: the same woman with the lantern dark in her hand */
C['sable.dark']=Object.assign({},C.sable,{item:'lanternOff'});MOODS['sable.dark']=MOODS.sable
C['nightrider.capless']=Object.assign({},C.nightrider,{hat:null});MOODS['nightrider.capless']=MOODS.nightrider
C['agathe.lantern']=Object.assign({},C.agathe,{item:'lantern',itemBack:true});MOODS['agathe.lantern']=MOODS.agathe
C['collector.bare']=Object.assign({},C.collector,{hat:null,ledger:false,item:'hat',itemLeft:true,itemBack:true});MOODS['collector.bare']=MOODS.collector
// Marjoram carrying Hester in at midsummer, asleep across her arms in her nightdress, head on her shoulder
C['marjoram.carry']=Object.assign({},C.marjoram,{carry:true});MOODS['marjoram.carry']=MOODS.marjoram
// Loin from midsummer in the jumper Marjoram knitted him: undyed wool, cabled, too big, the sleeves over his hands and a
// rolled neck where the red scarf was (drawn, Ray's go-ahead, 18 Dec)
C['loin.jumper']=Object.assign({},C.loin,{shirt:'#c8b896',shirt2:'#a08e6c',shirtL:'#ddd0b0',jumper:true,scarf:null});MOODS['loin.jumper']=MOODS.loin
// Loin through the night and after it: `hurt` is the split lip and the bruise from the rider's glove (the night's
// closeup); `after` is the morning after and the week that follows: ears down, eyes that don't look up, the brand
// under a dressing on his shoulder, his tuft flat. With or without the jumper.
C['loin.hurt']=Object.assign({},C.loin,{hurt:true});MOODS['loin.hurt']=MOODS.loin
C['loin.jumper.hurt']=Object.assign({},C['loin.jumper'],{hurt:true});MOODS['loin.jumper.hurt']=MOODS.loin
C['loin.after']=Object.assign({},C.loin,{hurt:true,after:true,hair:'flop'});MOODS['loin.after']=MOODS.loin
C['loin.jumper.after']=Object.assign({},C['loin.jumper'],{hurt:true,after:true,hair:'flop'});MOODS['loin.jumper.after']=MOODS.loin
// the night's last closeup: the brand just done, raw on his shoulder (through the jumper, if he had it on), no dressing yet
C['loin.branded']=Object.assign({},C['loin.after'],{branded:true});MOODS['loin.branded']=MOODS.loin
C['loin.jumper.branded']=Object.assign({},C['loin.jumper.after'],{branded:true});MOODS['loin.jumper.branded']=MOODS.loin
/* Loin through the story: bigger and more jacked every act (Ray, 17 Dec) */
const L0=C.loin;
const STAGES=[
 ['loin','Act I','Loin','Fifteen, soft round the middle, tusks not in.'],
 ['loin2','Act II','The hunter','Lean and hard from riding angry up the valley. The brand on his shoulder, tusks coming in.',{bulk:1,tusk:2,shirt:'#6a4a32',shirt2:'#4a3220',scarf:'#8a1a22',brand:true,browA:1.2,hairC:'#a86470'}],
 ['loin3','Act III','Sir Loin','Knighted. Broad in the Wardens\' blue and gold, cleaner than he\'s ever been.',{bulk:2,tusk:3,shirt:'#2a5080',shirt2:'#1e3a60',tabard:'#d8b84a',scarf:null,browA:.6,hair:'short',hairC:'#a86470'}],
 ['loin4','Act IV','No one','Stripped and left in the Reach. Nothing on but scars and rope burns, and still growing.',{bulk:3,tusk:4,bare:true,pants:'#4a4038',scarf:null,brand:true,scars:true,browA:1.6,hair:'shag',hairC:'#a86470'}],
 ['loin5','Act V','The one who came back','Huge now. Mended leather, and Hester\'s red ribbon tied round his arm.',{bulk:4,tusk:5,shirt:'#3a2a22',shirt2:'#24180f',ribbonArm:true,brand:true,scars:true,browA:1,hair:'short',hairC:'#a86470',scarf:null}],
 ['loin6','Act VI','What it costs','The title screen\'s Sir Loin: massive, bloodied, black and red, with the Legendary blade.',{bulk:5,tusk:6,shirt:'#1a1a22',shirt2:'#0e0e14',trim:'#be222a',brand:true,scars:true,blood:true,blade:true,browA:2,hair:'shag',hairC:'#a86470',scarf:null,pants:'#1a1a22'}]];
for(const [id,,,,ov] of STAGES)if(ov)C[id]=Object.assign({},L0,{name:'Loin'},ov);
/* Mother Agathe's dogs (Chapter 6), drawn as Bracken is: body, white, shade */
const DOGC={bell:['#b07a3e','#f0e6d0','#7e5428'],moss:['#5e625a','#a4a89a','#3e423c'],
 /* (Chapter 8) the Dacre twins' dogs: Ivo's rough grey lurcher, and Squall, Fenn's whippet, white with a fawn ear */
 lurcher:['#7a7870','#b8b6ac','#54524c'],squall:['#e8e0d0','#f8f4ec','#c4a880']};
const ANIMALS={
 hens:{name:'The hens',role:'Lowfield. Everyone\'s and no one\'s. Chased daily by Tam and Tibb; never caught.'},
 nettle:{name:'Nettle',role:'Lowfield. Nan Briar\'s goat. Eats washing, hats and, once, a letter from Halden.'},
 soot:{name:'Soot',role:'Lowfield. The cat at Old Coyle\'s loft. Has an understanding with the pigeons.'},
 pip:{name:'Pip',role:'Hester\'s racing pigeon. Practical, blunt, reads maps, disapproves of almost everything. Loin\'s only family for most of the game.'},
 mouse:{name:'The field mouse',role:'Moves into the crate on Loin\'s bike in Chapter 2 and refuses to leave. Spin type. Still unnamed.'},
 gristle:{name:'Gristle',role:'Brannock\'s razorback, on a chain in Act I. Silent, proud. Joins Loin in Act II because he wants to.'},
 kidlet:{name:'A kidlet',role:'The Sawtooth. A wild goat kid off the switchback rocks. All legs, no sense, and it headbutts bikes.'},
 bell:{name:'Bell',role:'The Sawtooth. Mother Agathe\'s old ginger sheepdog. Meets every rider at the gate and walks them in like stock.'},
 moss:{name:'Moss',role:'The Sawtooth. Agathe\'s grey dog, shaggy, half blind, and he bites. Runs down the mountain beside her every morning.'},
 yarddog:{name:'Yard dog',role:'Bramblecross. One of Brannock\'s toll dogs: brindle, heavy in the jaw, a brass ring on its collar. Taught not to bark.'},
 bracken:{name:'Bracken',role:'Barnaby\'s sheepdog. Follows him everywhere on the farm. Goes missing on midsummer night.'},
 owl:{name:'Barn owl',role:'Gloamwood. One of Sable\'s two barn owls. A white heart of a face, and it never makes a sound.'},
 hootlet:{name:'A hootlet',role:'Gloamwood. An owlet down out of the canopy, all fluff and feet and enormous eyes. Its head goes all the way round.'},
 lurcher:{name:'Ivo\'s lurcher',role:'The Pan. Long, rough and grey, and much better at waiting than its owner.'},
 squall:{name:'Squall',role:'The Pan. Fenn Dacre\'s whippet, white with a fawn ear. Shivers on the line, then goes like the wind she\'s named for.'},
 crab:{name:'A salt crab',role:'The Pan. White as the salt and soft: it\'s lost its shell, and it\'s furious about it. Waves its claws at everybody.'},
 peacock:{name:'Pride',role:'Bridgewater. The Baron\'s blue peacock. Turns round slowly so you can see all of it. A diesel: all show, all day.'},
 'peacock.white':{name:'Vanity',role:'Bridgewater. The Baron\'s white peacock. Looks at itself in puddles. A diesel, like its master.'},
 gull:{name:'A bridge gull',role:'Bridgewater. Big as a goose, gold paint on its feet, and a stolen brush in its beak. Round and round and in at you.'},
 moth:{name:'The lamp moth',role:'Gloamwood. A moth the size of your hand that glows like a lantern turned down low. Likes Pip. Not Loin.'},
};

/* ---------- overworld sprite: 24 x 30, chibi top-down. dir: 0 down, 1 left, 2 up (right is left mirrored) ---------- */
function sprite(o,dir,fr){
 if(o.lead){ // the main villain stands a head taller than anyone else: drawn on a 1.3x grid
  const [c,g]=cv(32,40);const K=kit(g,1.3);const step=[0,1,0,-1][fr%4],bob=fr%2?1:0;
  K.r(8,25,3,4,'#0c0f18');K.r(13,25,3,4,'#0c0f18');K.r(8+(step>0?0:0),28,3,1.6,'#1a1a22');K.r(13,28,3,1.6,'#1a1a22');
  leaderBody(K,dir,step,bob);outline(c,'#05070c');return c}
 /* someone the story calls enormous (Mother Agathe) is drawn on a finer grid, a fifth bigger all over, like the leader */
 const BIG=o.big?1.2:1;const [c,g]=cv(24*BIG,30*BIG);const K=kit(g,BIG);const {r,e,d,t,p}=K;
 const step=[0,1,0,-1][fr%4],bob=fr%2?1:0,breathe=0;
 const B=o.bulk||0;const by=(o.tall?-1:0)+(o.hunch?1:0)+(o.size<.9?(o.legs?1:3):0)-Math.round(B*.4); // base offset: shorter people sit lower
 const W=o.heavy?1:0,TH=o.thin?-1:0;
 // legs
 if(dir===1){r(10+step,24,3,4,o.pants);r(12-step,24,3,4,shade(o.pants));r(9+step,27,4,2,'#2a2a3a');r(11-step,27,4,2,'#2a2a3a')}
 else{const lw=3+(B>2?1:0),lx=B>2?-1:0;r(8+lx,24-(step>0?1:0),lw,4,o.pants);r(13,24-(step<0?1:0),lw,4,o.pants);r(8,27-(step>0?1:0),3,2,'#2a2a3a');r(13,27-(step<0?1:0),3,2,'#2a2a3a')}
 if(o.mask){maskBody(K,o,dir,step,bob);outline(c,'#05070c');return c}
 // body
 const bw=6+W+TH+B*.7,ty=16+by+bob;
 if(o.bare){K.s(12,ty+4,bw,5+B*.2,o.hide,o.sh,o.dk,.3);if(dir!==2){r(9,ty+2,6,1,o.sh);r(11.5,ty+3,1,5,o.sh);r(10,ty+5,5,.8,o.sh);r(10,ty+7,5,.8,o.sh)}r(12-bw+2,ty+8,bw*2-3,2,o.pants)}
 else if(o.jumper){ // too big: wider, longer, a ribbed hem over the belt, a rolled neck, two cables down the front
  K.s(12,ty+4.4,bw+1,5.6,o.shirt,o.shirt2,null,.3);r(12-bw+.5,ty+8.6,bw*2-1,1.2,o.shirt2);for(let x=12-bw+1;x<12+bw-.5;x+=1.4)p(x,ty+8.8,o.shirtL);
  r(8.5,ty-1.2,7,1.8,o.shirtL);r(8.5,ty+.2,7,.6,o.shirt2);
  if(dir===0)for(const cx of [10,14])for(let y=ty+1.6;y<ty+8;y+=1.6){p(cx+((y-ty)%3.2<1.6?0:.7),y,o.shirt2)}
  if(dir===2)for(let x=8.6;x<16;x+=1.6)r(x,ty+1,.6,7,o.shirt2)
  if(o.after&&dir!==2){const sx=dir===1?11:15.4;p(sx,ty+1.2,'#8a4a3a');p(sx+.7,ty+1.6,'#9a5a44')}}
 else K.s(12,ty+4,bw,5+B*.2,o.shirt,o.shirt2,null,.3);
 if(o.after&&!o.jumper&&dir!==2){p(10,ty+5,o.shirt2);p(14.6,ty+3.4,o.shirt2);p(12.4,ty+7,o.shirt2)}
 /* a small one whose round body would hide his legs (Pim): short legs and boots out from under it, so he stands */
 if(o.legs){if(dir===1){r(10+step,25.6,2.4,3,o.pants);r(12-step,25.6,2.4,3,shade(o.pants));r(9.4+step,28.4,3.2,1.4,'#2a2a3a');r(11.4-step,28.4,3.2,1.4,'#2a2a3a')}
  else{r(9.2,25.6-(step>0?.6:0),2.4,3,o.pants);r(12.4,25.6-(step<0?.6:0),2.4,3,o.pants);r(8.8,28.4-(step>0?.6:0),3,1.4,'#2a2a3a');r(12.2,28.4-(step<0?.6:0),3,1.4,'#2a2a3a')}}
 if(o.tabard&&dir!==2){r(9,ty,6,9,o.tabard);r(10,ty+1,4,7,o.shirt);p(12,ty+3,o.tabard)}
 if(o.trim){r(12-bw+1,ty+1,bw*2-1,1,o.trim);if(dir!==2)r(11.5,ty+1,1,8,o.trim)}
 if(o.scars&&dir!==2){p(9,ty+3,'#d88a90');p(10,ty+4,'#d88a90');p(15,ty+5,'#d88a90');p(14,ty+6,'#d88a90')}
 if(o.blood&&dir!==2){r(13,ty+2,2,2,'#b5161f');p(10,ty+6,'#8a0f16')}
 if(o.robe){r(12-bw,ty+4,bw*2,6,o.shirt);r(12-bw,ty+9,bw*2,1,o.shirt2);r(11.5,ty,1,9,o.robeC||'#d8b84a')}
 /* the apron goes on the front: from the side that's the leading edge, clear of the arm that swings over the middle */
 if(o.apron&&dir!==2){const ac=o.apronC||'#e8e2d2',ax=dir===1?12-bw+.5:9,aw=dir===1?3.5:6;r(ax,ty+1,aw,8,ac);r(ax,ty+1,aw,1,shade(ac.length===7?ac:'#e8e2d2'));if(o.stripes)for(let x=ax+.5;x<ax+aw;x+=2)r(x,ty+2,.6,7,'#e8e2d2')}
 if(o.dust&&dir!==2){p(9,ty+2,'#f4efe4');p(14,ty+4,'#f4efe4');p(11,ty+6,'#f4efe4')}
 if(o.dungarees&&dir!==2){r(9,ty+2,6,7,o.dungarees);r(9,ty,1,3,o.dungarees);r(14,ty,1,3,o.dungarees)}
 if(o.braces&&dir!==2){r(9,ty,1,8,o.braces);r(14,ty,1,8,o.braces)}
 if(o.stripe){r(12-bw+1,ty+3,bw*2-1,1,o.stripe)}
 if(o.studs){for(const x of [8,11,14])p(x,ty+2,o.studs)}
 if(o.band&&!o.studs){r(12-bw+1,ty+6,bw*2-1,1,o.band)}
 if(o.scarf){r(9,ty-1,6,2,o.scarf);if(dir===2)r(13,ty+1,2,3,o.scarf)}
 if(o.kerchief){r(9,ty-1,6,1,o.kerchief)}
 // arms swing
 const ay=ty+3,ar=2+B*.35,ary=2.5+B*.35,arm=o.jumper?o.shirt:o.sleeve||o.hide;
 /* (Chapter 8 round 19) sat on the ground with his hands out to be tied (Ivo held): the arms kept in at his sides and
    the wrists together in front of his middle, a turn of pale rope round them with a dark wrap line and a loose end
    hanging (round 20: a rope, not a buckle in his stripe's gold), all of it inside his own tile's width (units
    4 to 20) and above where the ground cuts him off, so nothing of him reaches over whoever stands beside him */
 if(o.tied){const RP='#eee2c0',RD='#3e3024';
  if(dir===1){e(11.6,ay,1.6,1.8,arm);e(9.6,ay+1,1.6,1.1,arm);e(8.2,ay+1,1.3,1.1,o.hide);r(8.4,ay+.2,1.2,1.7,RP);r(8.8,ay+.2,.4,1.7,RD);r(8.2,ay+1.9,.5,1.2,RP)}
  else if(dir===2){e(12-bw+1,ay+.6,1.3,2,arm);e(12+bw-1,ay+.6,1.3,2,arm)}
  else{e(12-bw+1,ay-.2,1.4,1.8,arm);e(12+bw-1,ay-.2,1.4,1.8,arm);t([[12-bw+.4,ay+.6],[12-bw+2.2,ay-.4],[12,ay+.4],[12,ay+1.6]],arm);t([[12+bw-.4,ay+.6],[12+bw-2.2,ay-.4],[12,ay+.4],[12,ay+1.6]],arm);
   e(10,ay+1,1.3,1.1,o.hide);e(14,ay+1,1.3,1.1,o.hide);r(10.6,ay+.1,2.8,2,RP);r(10.6,ay+1,2.8,.5,RD);r(13,ay+2.1,.7,1.3,RP)}}
 else if(dir===1){e(12-step,ay+1,ar,ary,arm);if(o.jumper){r(10.6-step,ay+2.6,2.8,.8,o.shirt2);p(11.4-step,ay+3.4,o.hide)}else if(o.after){r(10.4-step,ay-.6,3.2,1.2,'#e8e2d2');p(11.6-step,ay-.4,'#9a4a3a')}}
 else{e(12-bw-.5+B*.2,ay+step*.5,ar,ary,arm);e(12+bw+.5-B*.2,ay-step*.5,ar,ary,arm);
  if(o.jumper)for(const [x,sg] of [[12-bw-.5,1],[12+bw+.5,-1]]){r(x-1.6,ay+sg*step*.5+1.6,3.2,.8,o.shirt2);p(x-.3,ay+sg*step*.5+2.4,o.hide)}
  else if(o.after){const x=dir===2?12-bw-.5:12+bw+.5,sg=dir===2?1:-1;r(x-1.8,ay+sg*step*.5-1.6,3.6,1.2,'#e8e2d2');p(x-.2,ay+sg*step*.5-1.4,'#9a4a3a')}
  if(o.brand&&!o.tabard){const bx=dir===2?12-bw+B*.2:12+bw-B*.2;p(bx,ay-1,'#7a2a30');p(bx+1,ay-1,'#7a2a30');p(bx,ay,'#7a2a30')}
  if(o.ribbonArm)r(12-bw-.5+B*.2-ar,ay,ar*2,1,'#be222a')}
 if(o.carry)carried(K,dir,ay);
 if(o.blade&&dir!==2){const bx=dir===1?3:21;r(bx,ay-12,1.5,15,'#d8dee8');r(bx+1,ay-12,.6,15,'#ffffff');r(bx-1.5,ay+2,4.5,1,'#d8b84a');r(bx,ay+3,1.5,3,'#3a2a22');p(bx,ay-6,'#b5161f')}
 if(o.cane){const cx=dir===1?7:19;r(cx,ay,1,10-by,'#6a4a2a');r(cx-1,ay,3,1,'#6a4a2a')}
 /* most carry in the right hand, out of sight from behind; the collector's hat goes in his left, clear of the bike he
    wheels on his right, and shows from behind too */
 if(o.item&&(dir!==2||o.itemBack))item(K,o.item,dir===1?5:o.itemLeft?3:17,ay);
 if(o.ledger&&dir!==2){r(dir===1?6:16,ay,5,4,'#7a2a20');r(dir===1?6:16,ay,5,1,'#efe9dc')}
 // tail on the back
 if(dir===2){p(11,ty+7,o.sh);p(12,ty+6,o.sh);p(13,ty+7,o.sh)}
 // head
 const hy=8+by+bob*.5;head(K,o,dir,hy,fr);if(o.hat==='hood')hood(K,o,dir,hy,fr);
 outline(c);return c}
/* (Chapter 7) Sable's hood: deep, over the ears, the face in its shadow with only the eyes showing, pale */
function hood(K,o,dir,hy,fr){const {r,e,t,p}=K;const H=o.hatC,HD=shade(o.hatC);
 if(dir===2){e(12,hy-1,8.6,7.8,H);t([[4,hy+2],[20,hy+2],[18,hy+8],[6,hy+8]],H);r(11.5,hy-7,1,13,HD);return}
 /* (Chapter 7 round 3) side on, the hood's peak comes forward past the face, so the dark sits inside it and nothing of the snout shows */
 if(dir===1){e(13,hy-1,8,7.6,H);t([[6,hy+3],[20,hy+2],[19,hy+8],[8,hy+8]],H);t([[1,hy-4],[9,hy-8],[9,hy+6],[1.2,hy+6.4]],H);e(8.4,hy+1.2,3.2,4,'#0c0c12');t([[1,hy-4],[5,hy-5.4],[5,hy+6],[1.2,hy+6.4]],H);r(4.6,hy-3,.6,8,HD);if(fr!==5){p(6.4,hy,'#d8dce8');p(8.8,hy,'#d8dce8')}return}
 e(12,hy-1,9,7.8,H);t([[3,hy+2],[21,hy+2],[19,hy+8],[5,hy+8]],H);r(3.6,hy-1,1,8,HD);r(19.4,hy-1,1,8,HD);
 e(12,hy+1.4,5.6,5,'#0c0c12');if(fr!==5){p(9.6,hy,'#d8dce8');p(14,hy,'#d8dce8')}}
/* Hester asleep across someone's arms, in her dungarees as she fell asleep, her head at their shoulder and her feet out
   the other side */
function carried(K,dir,ay){const {r,e,p}=K;const H=C.hester,gown=H.dungarees,gownD=shade(H.dungarees);
 /* from behind: her head on the left shoulder, hair up, and her dungaree legs and feet out past the right side, so the
    carry still reads with Marjoram's back to the camera */
 if(dir===2){e(6.6,ay-2.4,3.4,3,H.hairC);e(6.2,ay-1.2,2.6,1.8,H.hide);r(4.4,ay-.4,4.6,2.6,H.shirt);
  r(15.6,ay+1.2,7.4,2.8,gown);r(15.6,ay+3.4,7.4,.6,gownD);r(22.4,ay+.8,2,3.6,H.hide);r(22.4,ay+3.8,2,.6,H.dk);return}
 if(dir===1){e(8,ay+2.6,5.6,2.2,gown);r(4,ay+3.6,8,1,gownD);e(11.4,ay+2,2,1.8,H.shirt);e(13.6,ay+1.4,2.6,2.3,H.hide);e(13.8,ay-.4,1.8,1.1,H.hairC);r(2.2,ay+2.6,1.6,1.4,H.hide);return}
 e(12.6,ay+2.6,6.6,2.2,gown);r(7,ay+3.8,11,1,gownD);e(8.8,ay+2,2.2,1.8,H.shirt);e(6,ay+1.2,2.8,2.4,H.hide);e(5.4,ay-.6,2,1.2,H.hairC);r(4.6,ay+.6,1,.8,H.sh);r(7.4,ay+.6,1,.8,H.sh);
 r(18.6,ay+2.6,2.2,1.4,H.hide);p(8,ay+3.4,H.dk)}
function item(K,it,x,y){const {r,p,e}=K;
 const I={sack:()=>{e(x+2,y+2,2.6,3,'#c8a86a');r(x+1,y-1,2,1,'#8a6a3a')},bread:()=>{e(x+2,y+1,3,1.6,'#c8843a');p(x+1,y,'#e8a85a');p(x+3,y,'#e8a85a')},
  hammer:()=>{r(x+1,y-2,1,6,'#6a4a2a');r(x,y-3,3,2,'#6a6e78')},jar:()=>{r(x,y,3,4,'#e8a82a');r(x,y-1,3,1,'#e8e2d2')},book:()=>{r(x,y,4,3,'#5a2a6a');r(x,y,4,.8,'#e8e2d2')},
  spoon:()=>{r(x+1,y-4,1,7,'#a8804a');e(x+1.5,y-5,1.4,1.8,'#c8a06a');p(x+1,y-5.6,'#e0c088')},
  mug:()=>{r(x,y,3,3,'#c8a86a');r(x,y-1,3,1,'#f4efe4');p(x+3,y+1,'#c8a86a')},bottle:()=>{r(x+1,y-1,1,2,'#3a6a3a');r(x,y+1,3,3,'#3a6a3a')},
  cheese:()=>{e(x+2,y+1,3,2,'#e8c95a');p(x+1,y,'#c8a83a')},rod:()=>{for(let i=0;i<10;i++)p(x+1+i*.3,y+2-i,'#8a6a4a');p(x+4,y-8,'#d8dee8')},
  bell:()=>{e(x+1.5,y+1.5,1.8,2,'#d8b84a');p(x+1,y-1,'#6a4a2a')},satchel:()=>{r(x,y,4,3,'#6a4a2a');r(x,y,4,1,'#8a6a3a')},
  cloth:()=>{r(x-1,y,5,2,'#5a8ac8');r(x-1,y+2,5,2,'#e86a7a')},
  hat:()=>{e(x+2,y+3,3.4,1.1,'#1a1a20');r(x+.5,y,3,3,'#1a1a20');r(x+.5,y+1.8,3,.7,'#d8b84a')},lantern:()=>{r(x+1.2,y-1.4,.8,1.6,'#3a3028');r(x,y+.2,3.2,.8,'#3a3028');r(x+.2,y+1,2.8,3.4,'#f4c25a');r(x+.6,y+1.4,2,1,'#ffe6a0');r(x,y+4.4,3.2,.9,'#3a3028');r(x+1.4,y+1,.5,3.4,'#6a4a2a')},lanternOff:()=>{r(x+1.2,y-1.4,.8,1.6,'#3a3028');r(x,y+.2,3.2,.8,'#3a3028');r(x+.2,y+1,2.8,3.4,'#3e4250');r(x+.6,y+1.4,1,1.6,'#5a6070');r(x,y+4.4,3.2,.9,'#3a3028');r(x+1.4,y+1,.5,3.4,'#2a2a30')},apple:()=>{e(x+1.5,y+1.5,1.6,1.6,'#c8302a');p(x+1,y,'#5a8a3a')}};
 (I[it]||(()=>{}))()}
function shade(h){const [a,b,c]=rgb(h);return `rgb(${a*.75|0},${b*.75|0},${c*.75|0})`}
function head(K,o,dir,hy,fr){const {r,e,d,t,p}=K;const blink=fr===5;const sE=K.s;const B=o.bulk||0;
 // ears; after the night they hang
 if(o.after){if(dir===1){/* side on, the ear hangs over the back of the head: drawn after it, below */}
  else{t([[9.5,hy-6.4],[4.4,hy-3.4],[.6,hy+2.6],[3.4,hy+3.4]],o.hide);t([[14.5,hy-6.4],[19.6,hy-3.4],[23.4,hy+2.6],[20.6,hy+3.4]],o.hide);
   if(dir===0){t([[7.6,hy-4.6],[4.6,hy-2.6],[2.2,hy+2],[3.8,hy+2.2]],o.dk);t([[16.4,hy-4.6],[19.4,hy-2.6],[21.8,hy+2],[20.2,hy+2.2]],o.dk)}}}
 else if(dir===1){t([[13,hy-4],[17,hy-9],[17,hy-2]],o.hide);t([[14,hy-4],[16.5,hy-7.5],[16.5,hy-3]],o.dk)}
 else{t([[5,hy-2],[6,hy-9],[10,hy-5]],o.hide);t([[14,hy-5],[18,hy-9],[19,hy-2]],o.hide);if(dir===0){t([[6.5,hy-3],[7,hy-7],[9,hy-5]],o.dk);t([[15,hy-5],[17.3,hy-7],[17.6,hy-3]],o.dk)}}
 sE(12,hy,8+B*.2,6.5+B*.1,o.hide,o.sh,o.dk,.3);if(B&&dir!==2)r(12-3-B*.3,hy+4,6+B*.6,1,o.sh);e(9,hy-3,2.5,1.2,'rgba(255,255,255,.3)');
 // side on after the night: the ear over the back of the head, tip hanging down past the jaw
 if(o.after&&dir===1){t([[13.6,hy-6.6],[17.6,hy-5.8],[21.2,hy+2.6],[18.8,hy+3.2]],o.hide);t([[14.6,hy-5.6],[17.2,hy-5],[20,hy+1.8],[18.6,hy+2.2]],o.dk)}
 // hair and hats (behind/over)
 hairHat(K,o,dir,hy);
 if(dir===2)return;
 if(dir===1){ // profile, snout to the left
  sE(5,hy+2,3,2.4,o.snout,o.sh,null,.45);r(2.7,hy+1,.67,1.6,shade(o.dk));
  if(blink)r(8,hy-1,2,1,NIGHT);else if(o.after){r(8,hy-1.4,2,1.4,NIGHT);r(7.6,hy-2,2.8,.7,o.dk)}else{r(8,hy-2,2,2,NIGHT);p(8,hy-2,'#fff')}
  if(o.hurt){p(7,hy+4.4,'#b5161f');p(9.4,hy-.2,'#7a5a8a')}
  if(o.brows)r(7,hy-4,3,1,o.brows);if(o.glasses){r(7,hy-3,4,3,'rgba(200,230,255,.35)');r(7,hy-3,4,1,'#c9a86a')}
  if(o.tusk)r(5,hy+4,1,Math.min(3,o.tusk),'#f4efe4');if(o.whisk)r(6,hy+4,3,1,'#e8e0d0');
  if(o.scar)r(9,hy+1,1,3,o.scarC||'#d8a0a0');if(o.freckles)for(const [x,y] of [[8.7,2],[10,2.7],[11.3,2],[10.6,3.6]])r(x,hy+y,.67,.67,o.dk)
  return}
 sE(12,hy+2.5,3.6,2.3,o.snout,o.sh,null,.45);r(10.4,hy+2,.67,1.34,shade(o.dk));r(13.4,hy+2,.67,1.34,shade(o.dk));
 if(blink){r(7,hy-1,3,1,NIGHT);r(14,hy-1,3,1,NIGHT)}
 else if(o.after){r(8,hy-1.4,2,1.6,NIGHT);r(14,hy-1.4,2,1.6,NIGHT);r(7.4,hy-2,3.2,.7,o.dk);r(13.4,hy-2,3.2,.7,o.dk)}
 else{r(8,hy-2,2,2.5,NIGHT);r(14,hy-2,2,2.5,NIGHT);p(8,hy-2,'#fff');p(14,hy-2,'#fff')}
 if(o.hurt){p(15.4,hy+.8,'#7a5a8a');p(16.2,hy+.8,'#8a6a9a');p(12.6,hy+4.6,'#b5161f')}
 if(o.brows){r(7,hy-4,3,1,o.brows);r(14,hy-4,3,1,o.brows)}
 if(o.browA){r(7,hy-4,1,1,NIGHT);r(8,hy-3.4,2,1,NIGHT);r(16,hy-4,1,1,NIGHT);r(14,hy-3.4,2,1,NIGHT)}
 if(o.blood){r(15,hy-4,2,1,'#b5161f');p(16,hy-3,'#8a0f16')}
 if(o.glasses){r(7,hy-3,4,3,'rgba(200,230,255,.35)');r(13,hy-3,4,3,'rgba(200,230,255,.35)');r(7,hy-3,10,1,'#c9a86a')}
 if(o.tusk){const L=Math.min(3,Math.ceil(o.tusk/1.6));r(9,hy+4,1,L,'#f4efe4');r(14,hy+4,1,L,'#f4efe4')}
 if(o.whisk){r(4,hy+3,3,1,'#e8e0d0');r(17,hy+3,3,1,'#e8e0d0');r(10,hy+5,4,1,'#e8e0d0')}
 if(o.scar){r(15,hy-4,1,5,o.scarC||'#d8a0a0')}
 /* freckles: a little spray on each cheek, so they still read on the finer grid (redrawn by hand, 18 Dec) */
 if(o.freckles)for(const [x,y] of [[6.7,1],[8,1.7],[7.4,2.6],[16.7,1],[15.4,1.7],[16,2.6]])r(x,hy+y,.67,.67,o.dk)}
function hairHat(K,o,dir,hy){const {r,e,d,t,p}=K;
 if(o.hair==='tuft'){t([[10,hy-6],[12,hy-10],[13,hy-6]],o.hairC);t([[12,hy-6],[15,hy-9],[14.5,hy-5]],o.hairC)}
 if(o.hair==='flop'){t([[9,hy-6],[15.5,hy-7.6],[16,hy-5.4]],o.hairC);t([[10,hy-6.4],[13,hy-8.2],[14,hy-6.6]],o.hairC)}
 if(o.hair==='short'){e(12,hy-5,6,2,o.hairC)}
 if(o.hair==='shag'){e(12,hy-5,7,2.4,o.hairC);t([[6,hy-4],[8,hy-8],[11,hy-5]],o.hairC);t([[13,hy-5],[16,hy-8],[18,hy-4]],o.hairC)}
 if(o.hair==='bun'){e(12,hy-5,6.5,2.2,o.hairC);e(12,hy-8,3,2.5,o.hairC);if(o.kerchief)r(9,hy-6,7,1,o.kerchief)}
 if(o.hair==='tails'){e(12,hy-5,6,2,o.hairC);if(dir!==1){e(4,hy+2,1.3,2.6,o.hairC);e(20,hy+2,1.3,2.6,o.hairC);r(3,hy-1,2,1,o.ribbon);r(19,hy-1,2,1,o.ribbon)}else{e(18,hy+2,1.3,2.6,o.hairC);r(17,hy-1,2,1,o.ribbon)}}
 if(o.hat==='cap'){e(12,hy-5,7,2.6,o.hatC);r(6,hy-5,12,1,o.capBand||'#f4efe4');if(dir===0)r(7,hy-3,10,1.5,shade(o.hatC));if(dir===1)r(3,hy-4,5,1.5,shade(o.hatC))}
 if(o.hat==='flat'){e(12,hy-5,7.5,2.4,o.hatC);d(12,hy-6,6,1.5,shade(o.hatC),.5);if(dir===0)r(6,hy-4,12,1.2,shade(o.hatC));if(dir===1)r(4,hy-4,5,1.2,shade(o.hatC))}
 if(o.hat==='brim'||o.hat==='veil'){e(12,hy-5,9,2,o.hatC);e(12,hy-7,5,2.6,o.hatC);r(7,hy-6,10,1,o.band)}
 if(o.hat==='veil'&&dir!==2){K.dr(4,hy-4,16,9,'#e8e2d2',.3)}}
/* the leader: the main villain. Perfectly turned out under the mask: a long charcoal greatcoat with a crimson lining,
   a high collar, silver buttons, pale gloves held in one hand, and a polished steel mask etched in gold. */
const LS={coat:'#2c3040',coatD:'#1e2130',coatL:'#464c60',red:'#9a1a24',redD:'#6a0f16',steel:'#cdd3dd',steelD:'#9aa2b0',steelL:'#f4f8ff',gold:'#d8b84a',glove:'#d8d0c0',hair:'#14141c'};
function leaderBody(K,dir,step,bob){const {r,e,t,p}=K;const y=bob*.5;
 if(dir===1){t([[8,15+y],[15,15+y],[18,29],[5,29]],LS.coat);t([[13,15+y],[15,15+y],[18,29],[14,29]],LS.coatD);t([[6,26],[9,26],[9,29],[5,29]],LS.red);
  r(8,13+y,7,3,LS.coat);r(8,13+y,7,1,LS.coatL);r(9+step*.4,20+y,2,5,LS.coatD);r(9+step*.4,24+y,2,2,LS.glove);r(8+step*.4,26+y,1,3,LS.glove);r(10+step*.4,26+y,1,3,LS.glove);
  e(12,9+y,6,6,LS.hair);r(5,5+y,8,10,LS.steel);r(5,5+y,8,1,LS.steelL);r(10,6+y,3,9,LS.steelD);r(5,8+y,4,1,'#000');r(5,7+y,7,1,LS.gold);r(3,10+y,3,3,LS.steel);r(3,12+y,3,1,LS.steelD);p(6,5+y,LS.gold);return}
 t([[6,15+y],[18,15+y],[21,29],[3,29]],LS.coat);t([[14,15+y],[18,15+y],[21,29],[14,29]],LS.coatD);t([[6,15+y],[7,15+y],[5,29],[3,29]],LS.coatL);
 if(dir===2){ // from behind: the coat's vent open on its crimson lining, a high collar, the mask's steel rim either side of
  // the head and its strap, etched in gold, with a gold buckle
  r(11.5,16+y,1,9,LS.coatD);t([[11.3,24],[12.7,24],[14.6,29],[9.4,29]],LS.red);t([[12,24],[12.7,24],[14.6,29],[12,29]],LS.redD);
  r(6,12+y,12,4,LS.coat);r(6,12+y,12,1,LS.coatL);r(7,15+y,10,1,LS.coatD);
  e(12,9+y,7,6.5,LS.hair);r(4.4,4+y,1.8,10,LS.steel);r(17.8,4+y,1.8,10,LS.steelD);r(4.4,4+y,1.8,1,LS.steelL);
  r(5,8+y,14,1.6,LS.steelD);r(5,8.6+y,14,.5,LS.gold);r(10.8,7.4+y,2.4,2.8,LS.gold);r(11.4,8+y,1.2,1.4,'#8a6a2a');p(7,5+y,'#3a3a48');p(15,6+y,'#3a3a48');return}
 t([[11,17+y],[13,17+y],[15,29],[9,29]],LS.red);t([[12,17+y],[13,17+y],[15,29],[12,29]],LS.redD);
 r(6,12+y,12,4,LS.coat);r(6,12+y,12,1,LS.coatL);r(10,14+y,4,3,'#e8e2d2');for(const yy of [18,21,24])p(10,yy+y,'#d8dee8');
 // gloves held in the right hand, swinging a little
 r(17,19+y-step*.5,2,3,LS.coatD);r(17,22+y-step*.5,2,2,LS.glove);r(16,24+y-step*.5,1,3,LS.glove);r(18,24+y-step*.5,1,4,LS.glove);r(5,19+y+step*.5,2,4,LS.coatD);
 e(12,9+y,7,6.5,LS.hair);
 r(7,3+y,10,11,LS.steel);r(13,3+y,4,11,LS.steelD);r(7,3+y,10,1,LS.steelL);r(7,3+y,1,11,LS.steelL);
 r(7,6+y,10,1,LS.gold);p(12,4+y,LS.gold);p(11,5+y,LS.gold);p(13,5+y,LS.gold);
 r(8,8+y,3,1,'#000');r(13,8+y,3,1,'#000');r(11.5,9+y,1,4,LS.steelD);r(8,12+y,8,1,LS.steelD);p(8,3+y,'#fff')}
/* the twelve: black jerseys, black gloves, a hood, and the Hogfather's iron mask over it. The mask is a pig's face in
   beaten iron: a riveted rim, a heavy brow, two slits, a snout plate with the nostrils punched through, short iron
   tusks, rust where the rain gets in, and a strap round the back of the hood. Drawn for Ray's go-ahead, 18 Dec. */
const IR={iron:'#5e6470',ironD:'#40454f',ironL:'#9aa2ae',rivet:'#c8ced8',rust:'#7a4a38',tusk:'#b8bcc4',hood:'#1a1f2c',hoodD:'#10131c',jer:'#161b26',jerD:'#0c0f18',jerL:'#2a3242',glove:'#0a0c12'};
function maskBody(K,o,dir,step,bob){const {r,e,t,p}=K;if(o.lead){leaderBody(K,dir,step,bob);return}
 const b=bob*.5,ty=16+bob;
 // the jersey: shoulders, a belt, the seam down the back
 K.s(12,ty+4.4,6.6,5.4,IR.jer,IR.jerD,null,.3);r(6.5,ty+.4,11,1,IR.jerL);r(6.6,ty+8.4,10.8,1,'#2a2216');
 if(dir===2)r(11.5,ty+1,1,7,IR.jerD);else if(dir===0){p(12,ty+8.4,'#6a6250');r(11.5,ty+1,1,2,IR.jerL)}
 // arms in black sleeves, gloved
 if(dir===1){e(12-step,ty+3.6,2,3,IR.jerL);e(12-step,ty+6,1.8,1.6,IR.glove)}
 else{e(5.4,ty+3.4+step*.5,2,3,IR.jerL);e(18.6,ty+3.4-step*.5,2,3,IR.jerL);e(5.4,ty+6+step*.5,1.7,1.5,IR.glove);e(18.6,ty+6-step*.5,1.7,1.5,IR.glove)}
 // the hood, the ears through slits in it
 if(dir===1)t([[12,6+b],[16,1+b],[17,7+b]],IR.hood);else{t([[5,7+b],[6,1+b],[10,4.5+b]],IR.hood);t([[14,4.5+b],[18,1+b],[19,7+b]],IR.hood)}
 e(12,10.5+b,7.6,7,IR.hood);e(12,15+b,6,2,IR.hoodD);e(9.4,6.4+b,2.4,1.2,'#2a3142');
 if(dir===2){ // the back of the hood: the mask's strap and its buckle, the rim showing either side
  r(4.4,9+b,15.2,1.4,IR.ironD);r(4.4,9+b,15.2,.5,IR.iron);r(10.6,8.2+b,2.8,3,IR.iron);r(11.2,8.8+b,1.6,1.8,IR.ironD);p(11.6,9.2+b,IR.rivet);
  r(3.8,7.6+b,1.2,7,IR.iron);r(19,7.6+b,1.2,7,IR.iron);r(3.8,7.6+b,1.2,1,IR.ironL);r(19,7.6+b,1.2,1,IR.ironL);p(4,14+b,IR.rust);return}
 if(dir===1){ // side on, facing left: the plate, the snout out in front, the strap going back
  t([[4.5,5.5+b],[12,5.5+b],[12.5,16+b],[6,16+b],[4,12+b],[3.6,8+b]],IR.iron);r(4.5,5.5+b,7.5,.8,IR.ironL);r(4,7.6+b,8,1,IR.ironD);
  r(5,9.4+b,3.2,1,'#000');r(.8,11+b,4,3,IR.iron);r(.6,11+b,1,3,IR.ironL);p(.8,12.2+b,'#000');t([[5.6,15+b],[7,15+b],[6,18+b]],IR.tusk);
  r(12,9+b,7,1.3,IR.ironD);p(18,9.2+b,IR.rivet);p(5,6.6+b,IR.rivet);p(11,6.6+b,IR.rivet);p(11,14.6+b,IR.rivet);p(9,13+b,IR.rust);return}
 // face on: the plate, shaded on the right, rivets round the rim
 t([[5.8,5.6+b],[18.2,5.6+b],[19.2,11+b],[17.4,16.2+b],[6.6,16.2+b],[4.8,11+b]],IR.iron);t([[13,5.6+b],[18.2,5.6+b],[19.2,11+b],[17.4,16.2+b],[13,16.2+b]],IR.ironD);
 r(6.2,5.6+b,11.6,.8,IR.ironL);r(5.6,7.8+b,12.8,1,IR.ironD);
 for(const [x,y] of [[6.6,6.6],[17,6.6],[5.4,11.6],[18.2,11.6],[7.2,15],[16.4,15]])p(x,y+b,IR.rivet);
 r(7.2,9.4+b,3.6,1.1,'#000');r(13.2,9.4+b,3.6,1.1,'#000');
 e(12,13+b,3.2,2,IR.ironL);e(12,13+b,2.6,1.5,IR.iron);p(10.8,12.8+b,'#000');p(12.6,12.8+b,'#000');
 t([[8.4,15.6+b],[9.8,15.6+b],[8.8,18.4+b]],IR.tusk);t([[14.2,15.6+b],[15.6,15.6+b],[15.2,18.4+b]],IR.tusk);
 p(16.6,13.4+b,IR.rust);p(7,12.6+b,IR.rust)}

/* ---------- animals ---------- */
function animal(id,dir,fr){const [c,g]=cv(24,30);const K=kit(g);const {r,e,d,t,p}=K;const bob=fr%2,st=[0,1,0,-1][fr%4];const blink=fr===5;
 if(id==='pip'&&(fr===6||fr===7)){ // pigeon, flying side on (frames 6 and 7, wings up and down), legs tucked
  const up=fr===6;t([[16.6,17.4],[22.4,15.2],[22.6,19.6]],'#6a7280');K.s(13,18,5.2,3,'#8a92a0','#6a7280',null,.3);
  e(8,16,3.2,3,'#9aa2b0');e(9.4,18.6,2.6,1.4,'#5aa88a');d(9.4,18.6,2.6,1,'#9a6ab0',.5);r(4.2,16,1.8,1,'#e8c0a0');p(7,15,NIGHT);p(6.6,15.6,'#e88a2a');
  if(up){t([[10,17],[12.6,7.4],[15.4,8.6],[17,17]],'#7a8290');r(12.6,9,2,1,'#4a5260');r(13.4,11.6,2,1,'#4a5260')}
  else{t([[10,18.4],[12.2,26.6],[15,25.6],[17,18.4]],'#7a8290');r(12.6,23,2,1,'#4a5260');r(13.4,20.6,2,1,'#4a5260')}
  outline(c);return c}
 /* (Chapter 7) Gloamwood's birds: Sable's barn owls, tall, a white heart of a face on a gold-buff back; the hootlet a
    ball of grey fluff with eyes too big for it. dir 1 side on, 2 from behind */
 if(id==='owl'||id==='hootlet'){const sm=id==='hootlet',k=sm?.7:1,cx=12,base=27,BK=sm?'#8a6a48':'#c89a5a',BD=sm?'#5e4630':'#a07440',FC=sm?'#d8c8a4':'#f4efe4',hb=bob*.5;
  /* (Chapter 7 round 1) the hootlet: brown down speckled white, buff face, yellow eyes, ear tufts, feathered feet; on
     the blink frame its head goes all the way round instead (the back of its head over its front) */
  const swivel=sm&&fr===5&&dir===0;
  const Y=(v)=>base-(base-v)*k;
  if(sm){e(cx-1.8*k,Y(26.4),1.6,1.1,'#d8c8a4');e(cx+1.8*k,Y(26.4),1.6,1.1,'#d8c8a4');r(cx-2.8*k,Y(27),.6,.6,'#3a2a1a');r(cx+2.2*k,Y(27),.6,.6,'#3a2a1a')}
  else{r(cx-2.4*k,Y(26)+0,1.4,1.6,'#e8b45a');r(cx+1*k,Y(26),1.4,1.6,'#e8b45a')}
  K.s(cx,Y(20)+hb,6*k,7*k,BK,BD,null,.3);
  if(dir!==2){for(let i=0;i<4;i++)p(cx-2*k+i*1.3*k,Y(21+(i%2))+hb,BD);e(cx,Y(22)+hb,3.6*k,4.4*k,sm?'#9c8264':'#f0e6d0');if(sm)e(cx,Y(22.8)+hb,2.4*k,3*k,'#b09a7a')}
  else{for(let i=0;i<5;i++)p(cx-3*k+i*1.5*k,Y(18+(i%2)*2)+hb,'#f4efe4')}
  if(sm)for(let i=0;i<7;i++)p(cx-3.4*k+((i*5)%7)*1.1*k,Y(17+((i*3)%5)*1.6)+hb,'#c4b090');
  const hy=Y(12)+hb;K.s(cx,hy,6.2*k,5.6*k,BK,BD,null,.3);
  if(sm)for(let i=0;i<5;i++)p(cx-3*k+i*1.5*k,hy-2.6*k+(i%2),'#f4efe4');
  if(sm&&(dir===2||swivel)){t([[cx-5*k,hy-4.4*k],[cx-3.6*k,hy-7.2*k],[cx-2.6*k,hy-4.6*k]],BK);t([[cx+5*k,hy-4.4*k],[cx+3.6*k,hy-7.2*k],[cx+2.6*k,hy-4.6*k]],BK)}
  if(dir===2||swivel){r(cx-.5,hy-3*k,1,5*k,BD);outline(c);return c}
  if(dir===1){e(cx-1.6*k,hy+.4,4*k,4.4*k,FC);r(cx-5.4*k,hy+1,1,1.6,'#c8a060');if(!blink){e(cx-2.6*k,hy-.2,1.2*k,1.3*k,NIGHT);p(cx-2.8*k,hy-.6,'#fff')}outline(c);return c}
  /* the heart-shaped face, two black eyes (bigger on the hootlet), a pale beak between them */
  e(cx-2.2*k,hy+.4,3.2*k,4.4*k,FC);e(cx+2.2*k,hy+.4,3.2*k,4.4*k,FC);t([[cx-5.4*k,hy-3*k],[cx,hy-1*k],[cx+5.4*k,hy-3*k],[cx,hy-4.6*k]],BK);
  if(sm){/* (round 3) two big round eyes, a dark middle each, shut only on the blink */if(blink){r(cx-3.8*k,hy+.4,2.2,.8,NIGHT);r(cx+.8*k,hy+.4,2.2,.8,NIGHT)}else{for(const ex of [cx-2.6,cx+2.6]){e(ex,hy+.3,1.8,2.3,'#3a2a1a');e(ex,hy+.3,1.3,1.8,'#ffd040');r(ex-.6,hy-.3,1.2,1.6,NIGHT);p(ex-1,hy-1,'#fff8d8')}}}
  else if(!blink){const er=1.2;e(cx-2.2*k,hy,er*k,er*1.1*k,NIGHT);e(cx+2.2*k,hy,er*k,er*1.1*k,NIGHT);p(cx-2.6*k,hy-.6,'#fff');p(cx+1.8*k,hy-.6,'#fff')}else{r(cx-3.4*k,hy,2.4*k,.8,NIGHT);r(cx+1*k,hy,2.4*k,.8,NIGHT)}
  r(cx-.5,hy+1.6*k,1,1.8*k,'#d8b07a');
  if(sm&&!swivel){t([[cx-5*k,hy-4.4*k],[cx-3.6*k,hy-7.2*k],[cx-2.6*k,hy-4.6*k]],BK);t([[cx+5*k,hy-4.4*k],[cx+3.6*k,hy-7.2*k],[cx+2.6*k,hy-4.6*k]],BK)}
  outline(c);return c}
 /* the lamp moth: broad wings like old paper with the light coming through, a fat furred body, feathered feelers, and
    a glow round it that pulses slowly (frames); it flutters a pixel up and down */
 /* (Chapter 8) the salt crab: white as the Pan, soft without its shell (a sandy bloom through it, never pink: Sir Loin is the only pink; Chapter 8 round 6), side-on legs,
    eyes up on stalks and both claws up and waving, the right one bigger; it scuttles sideways whichever way it faces */
 if(id==='crab'){const W1='#ece8dc',W2='#c8c2b2',PK='#cfc29e',sx=dir===2?0:st*.6,wave=fr%2;
  for(let i=0;i<3;i++){r(5+sx-i*.6,23+i*1.4,4,1,W2);r(15+sx+i*.6,23+i*1.4,4,1,W2);r(4+sx-i*.6,24+i*1.4,1,2,W2);r(19+sx+i*.6,24+i*1.4,1,2,W2)}
  e(12+sx,23,6.4,3.8,W1);d(12+sx,24.4,5,2,W2,.5);e(12+sx,22.4,3.6,1.8,PK);
  if(dir!==2){r(10+sx,17.4,.8,3.4,W2);r(13.4+sx,17.4,.8,3.4,W2);e(10.4+sx,17,1,1,NIGHT);e(13.8+sx,17,1,1,NIGHT);p(10.2+sx,16.6,'#fff');p(13.6+sx,16.6,'#fff')}
  /* the claws: up on their arms, opening and shutting in turn */
  r(6+sx,18-wave,1.2,4,W2);e(5.6+sx,16-wave,2.4,2,W1);r(4+sx,13.6-wave,1.2,2.4,W1);r(6.4+sx,13.6-wave+wave,1.2,2,W1);
  r(17+sx,18-(1-wave),1.4,4,W2);e(17.8+sx,15.4-(1-wave),3,2.6,W1);r(16+sx,12-(1-wave),1.6,3,W1);r(19+sx,12.4,1.4,2.4+(1-wave),W1);
  outline(c);return c}
 /* (Chapter 9) the Baron's peacocks: Pride blue and green, Vanity all white; a small body on long legs and the train,
    fanned up behind it from the front and the back, trailed out behind it side on; Bridgewater's gull, white with grey
    wings, gold paint on its feet and a paintbrush in its beak */
 if(id==='peacock'||id==='peacock.white'){const wh=id==='peacock.white',B1=wh?'#f4f0e8':'#2a5ab0',B2=wh?'#d0c8bc':'#1e4080',N1=wh?'#ffffff':'#2a8ac8',T1=wh?'#ece6da':'#2a7a4a',T2=wh?'#d4ccbe':'#1e5a36',EY=wh?'#e4dccc':'#d8b84a',EC=wh?'#c8bfae':'#1e3a80',hb=bob*.5;
  if(dir===1){for(let i=0;i<5;i++)e(16+i*1.4,22+i*.6,4.4-i*.4,1.6,i%2?T2:T1);for(let i=0;i<3;i++){e(15+i*2.4,22+i*.5,.9,.7,EY);p(15+i*2.4,22+i*.5,EC)}
   r(9.4+st*.3,24,.8,4,'#8a8a90');r(11.4-st*.3,24,.8,4,'#8a8a90');K.s(10.4,21+hb,4,3.4,B1,B2,null,.3);r(8,13+hb,1.6,7,N1);e(8.4,12+hb,2,1.8,N1);r(5.6,12+hb,1.6,.8,'#c8c0a0');if(!blink)p(7.8,11.6+hb,NIGHT);
   for(let i=0;i<3;i++)r(7.6+i*.8,8.6+hb-i*.3,.5,2.4,N1);outline(c);return c}
  /* the fan: a half round of feathers behind, an eye on each */
  const fy=17;for(let i=0;i<9;i++){const a=Math.PI*(.06+.88*i/8),fx=12-Math.cos(a)*9,fyy=fy-Math.sin(a)*8.4;t([[12,fy+2],[fx-1.6,fyy],[fx+1.6,fyy]],i%2?T2:T1);e(fx,fyy+.8,1.2,1,EY);p(fx,fyy+.8,EC)}
  r(10.6+st*.3,24,.8,4,'#8a8a90');r(12.6-st*.3,24,.8,4,'#8a8a90');K.s(12,21+hb,3.6,4,B1,B2,null,.3);
  if(dir===2){r(11.2,13+hb,1.6,6,B2);e(12,12.6+hb,1.8,1.8,B2);outline(c);return c}
  r(11.2,13.6+hb,1.6,6,N1);e(12,12.6+hb,1.9,1.8,N1);for(let i=0;i<3;i++)r(11+i*.8,8.8+hb-(i%2)*.4,.5,2.6,N1);
  if(!blink){p(11,12.4+hb,NIGHT);p(12.8,12.4+hb,NIGHT)}r(11.6,13.6+hb,.8,1,'#c8c0a0');outline(c);return c}
 if(id==='gull'){const W1='#f4f2ec',W2='#d4d0c8',G1='#9aa0aa',G2='#6e7480',fl=fr%2,hb=bob*.4;
  r(9.6+st*.3,24.6,1,3,'#e8b84a');r(13-st*.3,24.6,1,3,'#e8b84a');r(8.6,27,2.6,1,'#d8b84a');r(12.4,27,2.6,1,'#d8b84a');
  if(dir===1){K.s(13,21+hb,6,4,W1,W2,null,.3);K.s(15,19.6+hb,5,2.4,G1,G2,null,.3);r(18,18.4+hb,3,1.6,'#2a2a30');e(8.4,15.4+hb,3,2.8,W1);
   r(3.4,15.6+hb,2.8,1,'#e8c040');p(4.6,16.4+hb,'#c82a2a');if(!blink)p(7.4,14.6+hb,NIGHT);
   /* the brush, crosswise in its beak, gold to the handle */r(1,16.6+hb,6,.8,'#8a5a2a');r(.4,16.2+hb,1.6,1.6,'#d8b84a');outline(c);return c}
  K.s(12,21+hb,5.4,5,W1,W2,null,.3);const wu=fl?-1.4:0;K.s(7,19.6+hb+wu,2.6,4,G1,G2,null,.3);K.s(17,19.6+hb+wu,2.6,4,G1,G2,null,.3);
  if(dir===2){e(12,14.4+hb,3.4,3,W1);r(10,24.6,4,1.6,'#2a2a30');outline(c);return c}
  e(12,14.4+hb,3.4,3.2,W1);if(!blink){p(10.6,13.8+hb,NIGHT);p(13.2,13.8+hb,NIGHT)}r(11,16+hb,2,1.8,'#e8c040');p(12.4,17.4+hb,'#c82a2a');
  r(6.4,16.6+hb,11,.8,'#8a5a2a');r(5.8,16.2+hb,1.8,1.6,'#d8b84a');outline(c);return c}
 if(id==='moth'){const fy=fr%2?-1:0,open=fr%4<2,cy=18+fy,W1='#d8c48a',W2='#b8a060',GL='#fff0b0';
  for(const [a,rr] of [[.22,10],[.14,8]]){g.fillStyle=`rgba(255,226,140,${a})`;const u=K.px(1);g.beginPath();g.ellipse(12*u,cy*u,rr*u,rr*.8*u,0,0,Math.PI*2);g.fill()}
  const ww=open?8:6;
  if(dir===1){t([[12,cy],[12-ww*.4,cy-ww],[12+ww*.8,cy-ww*.6]],W1);t([[12,cy+1],[12+ww*.6,cy+4],[12-ww*.2,cy+5]],W2);e(12,cy+.5,2.4,4,'#8a6a40');r(9,cy-3,3,.6,'#6a4a2a');p(10,cy-1,NIGHT);outline(c);return c}
  t([[12,cy-1],[12-ww,cy-5],[12-ww-1,cy+1],[12-2,cy+2]],W1);t([[12,cy-1],[12+ww,cy-5],[12+ww+1,cy+1],[12+2,cy+2]],W1);
  t([[12,cy+1],[12-ww*.7,cy+5],[12-2,cy+6]],W2);t([[12,cy+1],[12+ww*.7,cy+5],[12+2,cy+6]],W2);
  /* the eyes on its wings, glowing */
  e(12-ww*.55,cy-1.6,1.6,1.4,GL);e(12+ww*.55,cy-1.6,1.6,1.4,GL);p(12-ww*.55,cy-1.6,'#e8a040');p(12+ww*.55,cy-1.6,'#e8a040');
  K.s(12,cy+1,1.8,4.4,'#a07a48','#6a4a2a',null,.3);for(let i=0;i<3;i++)r(10.8,cy+i*1.6,2.4,.5,'#6a4a2a');
  if(dir!==2){t([[11.4,cy-3],[8.4,cy-7],[9.4,cy-7.4]],'#8a6a40');t([[12.6,cy-3],[15.6,cy-7],[14.6,cy-7.4]],'#8a6a40');if(!blink){p(11,cy-2.6,NIGHT);p(12.6,cy-2.6,NIGHT)}}
  outline(c);return c}
 if(id==='pip'){ // pigeon, hops
  const hop=fr%4===1?2:0;K.s(12,22-hop,5,4,'#8a92a0','#6a7280',null,.3);
  if(dir===2){e(12,21-hop,4,4,'#7a8290');r(9,19-hop,1,5,'#4a5260');r(14,19-hop,1,5,'#4a5260');r(11,25-hop,2,3,'#4a5260')}
  else{e(dir===1?9:12,16-hop,3.5,3.4,'#9aa2b0');e(dir===1?10:12,19-hop,3,1.6,'#5aa88a');d(dir===1?10:12,19-hop,3,1.2,'#9a6ab0',.5);
   if(dir===1){r(5,16-hop,2,1,'#e8c0a0');if(!blink){p(8,15-hop,'#e88a2a');p(8,14-hop,NIGHT)}}else{r(11,17-hop,2,1,'#e8c0a0');if(!blink){p(10,15-hop,'#e88a2a');p(14,15-hop,'#e88a2a')}}
   r(dir===1?14:7,20-hop,3,4,'#6a7280');r(dir===1?14:15,20-hop,dir===1?3:2,4,'#6a7280');r(7,23-hop,10,1,'#4a5260')}
  /* the feet go up with her on a hop, so she never floats off them */
  r(10,26-hop,1,2,'#e88a8a');r(13,26-hop,1,2,'#e88a8a');outline(c);return c}
 if(id==='hens'){const pk=fr%2;for(const [hx,hy,c1] of [[6,20,'#c8783a'],[15,24,'#efe9dc'],[9,27,'#8a5a2a']]){e(hx+2,hy+1,3,2.2,c1);e(hx+(dir===1?0:3),hy-1-(dir===2?0:pk),1.6,1.6,c1);p(hx+(dir===1?0:3),hy-3-(dir===2?0:pk),'#d82a2a');if(dir!==2)p(hx+(dir===1?-1:4),hy-1-pk,'#e8a82a');r(hx+1,hy+3,1,1.5,'#e8a82a');r(hx+3,hy+3,1,1.5,'#e8a82a')}outline(c);return c}
 /* (Chapter 6 round 3) the kidlet, a goat kid of its own and no longer Nettle's twin: a small wedge of a head held up
    on a neck, a narrow muzzle, ears out sideways and drooping, two short horns sweeping back above them, a tuft of
    beard under the chin, a short back on long thin legs with dark hooves, and a short tail stood up */
 if(id==='kidlet'){const B2='#c89a62',S2='#8a6238',L2='#e2c49a',HN='#4a3a26',HF='#2a2018',BD='#efe9dc',y0=bob*.5;
  if(dir===1){ // side on, facing left
   for(const [lx,ph] of [[8.2,st],[10.4,-st],[15.2,-st],[17.4,st]]){const back=lx===10.4||lx===17.4;r(lx+ph*.4,20.4,1.1,6.4,back?S2:B2);r(lx+ph*.4,26.4,1.3,1.4,HF)}
   K.s(13,18.6+y0,5.4,2.7,B2,S2,null,.3);e(13,20.2+y0,3.6,.9,L2);
   /* (round 4) the tail a flag off the rump, joined to it, not a knob on a stalk */t([[15.4,16.8+y0],[17.6,17.4+y0],[18.6,14.4+y0],[17.6,13.8+y0]],B2);t([[17.6,13.8+y0],[18.6,14.4+y0],[18.4,15.2+y0],[17.6,14.8+y0]],S2);
   t([[7.4,17.6+y0],[10.6,17.4+y0],[9.2,12.4+y0],[7,12.6+y0]],B2);t([[9.4,17.6+y0],[10.6,17.4+y0],[9.2,12.4+y0],[8.8,13+y0]],S2);
   t([[9.4,10.6+y0],[9.4,14.6+y0],[5.8,14.4+y0],[3.6,13.6+y0],[3.8,12.4+y0],[6,11.2+y0]],B2);t([[3.6,13.6+y0],[5.8,14.4+y0],[6.6,14.1+y0],[4.2,13.2+y0]],S2);
   t([[7.4,10.8+y0],[8.4,10.6+y0],[10.6,7.8+y0],[9.8,7.6+y0]],HN);t([[8.4,10.8+y0],[9.2,10.6+y0],[11.2,8.4+y0],[10.6,8.2+y0]],HN);
   t([[8.8,11.8+y0],[12.6,12.8+y0],[12.2,13.8+y0],[8.8,13+y0]],S2);
   r(4.8,14.4+y0,.9,1.8,BD);p(4.6,16+y0,BD);
   if(!blink){/* (round 4) an amber eye with a goat's bar of a pupil across it */r(6,10.9+y0,1.9,1.9,'#e8c86a');r(6,11.6+y0,1.9,.6,NIGHT)}p(3.8,12.8+y0,NIGHT)}
  else{const back=dir===2; // face on (down), or from behind (up)
   for(const [lx,ph] of [[9.2,st],[11.2,-st],[12.8,st],[14.8,-st]]){const far=lx===11.2||lx===12.8;r(lx,20.4-(ph>0?.6:0),1.1,6.6,far?S2:B2);r(lx-.1,26.4-(ph>0?.6:0),1.3,1.4,HF)}
   K.s(12,18.6+y0,4.4,3,B2,S2,null,.3);
   if(back){r(11.4,14.6+y0,1.2,2.4,B2);p(11.6,14.2+y0,S2)}
   r(10.6,13.8+y0,2.8,3.2,B2);
   e(12,12+y0,2.4,2.4,B2);
   if(!back){e(12,14.6+y0,1.3,1.3,L2);p(11.4,15.2+y0,NIGHT);p(12.6,15.2+y0,NIGHT);r(11.6,16+y0,.8,1.8,BD)}
   t([[10.2,11.2+y0],[10.6,12.4+y0],[6.6,14.4+y0],[6.4,13.4+y0]],B2);t([[13.8,11.2+y0],[13.4,12.4+y0],[17.4,14.4+y0],[17.6,13.4+y0]],B2);
   t([[10.4,12.2+y0],[7,14.2+y0],[7.2,13.6+y0]],S2);t([[13.6,12.2+y0],[17,14.2+y0],[16.8,13.6+y0]],S2);
   t([[10.4,10.6+y0],[11.4,10.2+y0],[10.4,7.2+y0],[9.6,7.6+y0]],HN);t([[13.6,10.6+y0],[12.6,10.2+y0],[13.6,7.2+y0],[14.4,7.6+y0]],HN);
   if(!back&&!blink){p(10.8,11.8+y0,NIGHT);p(13.2,11.8+y0,NIGHT)}}
  outline(c);return c}
 if(id==='nettle'||id==='kidlet'){const kid=id==='kidlet',B2=kid?'#c89a62':'#e8e2d2',S2=kid?'#8a6238':'#c8bfa8';if(dir===1){r(7+st,23,1.6,5,S2);r(16-st,23,1.6,5,S2);r(9-st,23,1.6,5,B2);r(14+st,23,1.6,5,B2);K.s(13,20+bob*.5,6.5,3.6,B2,S2,null,.3);e(6,16+bob*.5,3,2.6,B2);r(3,17+bob*.5,2,1.6,B2);if(!kid)r(4,19+bob*.5,1,2.5,'#c8bfa8');if(kid){/* (Chapter 6 round 2) a goat kid, not a deer: two stubby horns swept back, a floppy ear, a little beard, the tail up */t([[6.6,14],[8.4,11.8],[8.4,14.2]],'#5a4a30');t([[7.6,14.2],[9.6,12.4],[9.2,14.6]],'#6a5a40');r(8,15.4+bob*.5,2.2,1,S2);r(4,18.6+bob*.5,1.2,1.8,'#efe9dc');r(19,16.4,1.4,2.2,B2)}else{t([[6,13],[8,9],[8,14]],'#8a7a5a');r(19,18,2,1.4,B2)}if(!blink)p(5,15+bob*.5,'#8a6a2a')}
  else{r(9,23-(st>0?1:0),1.6,5,B2);r(13.4,23-(st<0?1:0),1.6,5,B2);K.s(12,20+bob*.5,5,5,B2,S2,null,.3);if(dir!==2){e(12,14+bob*.5,3.4,3.6,B2);if(kid){t([[9.6,11.8],[9,9.6],[11.4,11.2]],'#6a5a40');t([[12.6,11.2],[15,9.6],[14.4,11.8]],'#6a5a40');r(7.4,13.6+bob*.5,1.8,1,S2);r(14.8,13.6+bob*.5,1.8,1,S2);r(11.4,17+bob*.5,1.2,2.6,'#efe9dc')}else{t([[9,12],[8,7],[11,11]],'#8a7a5a');t([[13,11],[16,7],[15,12]],'#8a7a5a');r(11.5,17+bob*.5,1,3,S2)}if(!blink){p(10,13+bob*.5,'#8a6a2a');p(14,13+bob*.5,'#8a6a2a')}}else r(11.5,25,1,2,S2)}outline(c);return c}
 if(id==='soot'){const B2='#26262e';if(dir===1){r(8,24,1.4,3,B2);r(14,24,1.4,3,B2);K.s(12,22+bob*.3,5,2.6,B2,'#16161c',null,.3);e(7,19,2.6,2.4,B2);t([[5,17],[6,14],[7.5,17]],B2);t([[7.5,17],[9,14],[9.5,17.5]],B2);if(!blink)p(6,19,'#c8e84a');for(let i=0;i<6;i++)p(17+i*.6,21-i*.9+Math.sin(i+fr)*.5,B2)}
  else{K.s(12,23,4,4,B2,'#16161c',null,.3);e(12,17,3,2.8,B2);t([[9,16],[9.5,12.5],[11.5,15]],B2);t([[12.5,15],[14.5,12.5],[15,16]],B2);if(dir!==2&&!blink){p(10.5,17,'#c8e84a');p(13.5,17,'#c8e84a')}r(15,23,4,1,B2)}outline(c);return c}
 if(id==='mouse'){const [c2,g2]=cv(24,30);const M=kit(g2);
  M.e(12,25,3,2,'#b08a6a');M.d(13,26,2,1.5,'#8a6a4a',.5);if(dir!==2){M.e(dir===1?9:12,23,2,1.8,'#b08a6a');M.e(dir===1?10:10.5,21.5,1,1,'#e8b0a8');M.e(dir===1?10:13.5,21.5,1,1,'#e8b0a8');M.p(dir===1?8:11,23,NIGHT);if(dir===0)M.p(13,23,NIGHT);M.p(dir===1?7:12,24,'#e88a8a')}
  M.r(dir===1?15:12,26,dir===1?4:1,1,'#d8a0a0');if(dir===2)M.r(12,27,1,3,'#d8a0a0');outline(c2);return c2}
 if(id==='gristle'||id==='bracken'||id==='yarddog'||DOGC[id]){const dog=id!=='gristle',yd=id==='yarddog',ag=DOGC[id],WH=yd?'#a8865a':ag?ag[1]:'#efe9dc';
  const body=yd?'#7a5a34':ag?ag[0]:dog?'#2a2a32':'#5a4436',belly=yd?'#a8865a':dog?WH:'#4a3628',sh2=yd?'#5a3e22':ag?ag[2]:dog?'#1a1a22':'#3e2e24';
  if(dir===1&&id==='lurcher'){ /* (Chapter 8 round 1) Ivo's lurcher side on: long legs, a deep chest and a tucked waist, a
   long narrow head on a long neck, a small folded ear, a low tail, and a rough coat in flecks: never a calf or a goat */
   const b=bob*.5;
   r(5+st,22,1.4,6,sh2);r(16-st,22,1.4,6,sh2);r(7-st,22,1.4,6,body);r(18+st,22,1.4,6,body);
   e(8.5,19.5+b,3.6,3.2,body);e(13.5,19.2+b,5.5,2.2,body);e(18,19.6+b,2.8,2.4,body);r(10,21+b,6,.8,sh2);
   for(const [x,y] of [[7,17.4],[10,17.6],[13,17.4],[16,17.6],[19,18],[9,21],[18,21.4]])p(x,y+b,sh2);
   t([[6,18.5+b],[4.2,14.6+b],[7.6,16.6+b]],body);
   r(0,14.2+b,5.2,2,body);r(.4,15.8+b,4,1,sh2);p(0,14.6+b,NIGHT);
   if(!blink)p(3.4,14.2+b,NIGHT);t([[4.4,13.6+b],[6.8,12.8+b],[6,14.6+b]],sh2);
   t([[20.4,19+b],[23.6,23+b],[22,23.4+b]],body);
  }
  else if(dir===1){ // side
   /* Gristle and the yard dogs trot: each diagonal pair of legs lifts in turn as it swings, so they never glide */
   const tr=!dog||yd,la=tr&&st>0?1:0,lb=tr&&st<0?1:0;
   /* (theirs four legs apart, the far pair a step off the near, so stood still they never read as two) */
   const fF=tr?6:7,fN=tr?9.5:9,hN=tr?13.5:14,hF=tr?17:16;
   r(fF+st,24,2,4-la,sh2);r(hF-st,24,2,4-lb,sh2);r(fN-st,24,2,4-lb,body);r(hN+st,24,2,4-la,body);
   K.s(13,21+bob*.5,7,4,body,sh2,null,.3);if(dog)e(13,23.5,4,1.4,belly);
   if(yd){for(let x=11;x<19;x+=3)r(x,18.5+bob*.5,1,3.5,'#4a3218')}
   if(dog)e(10,19,3,2,WH)
   if(yd){ /* a yard dog: a broad blocky head, a short heavy muzzle and jaw, a folded ear, and the collar with its brass ring over the neck */
    e(6.5,18+bob*.5,3.6,3.4,body);r(1.5,18.5+bob*.5,4.5,3,WH);r(2,21+bob*.5,4.5,1.6,sh2);p(1.5,19+bob*.5,NIGHT);
    if(!blink)p(5.5,17+bob*.5,NIGHT);t([[6.5,15.5+bob*.5],[9,14.5+bob*.5],[9.5,17+bob*.5]],sh2);
    r(9,16+bob*.5,1.6,5.5,'#2a1e16');e(9.8,21.8+bob*.5,.9,.9,'#e8c95a')}
   else if(!dog){ /* Gristle side on, as he is face on: high shoulders, one joined bristle crest from his crown down his
    spine, a long wedge of a head to a flat snout disc, a small ear laid back, an upturned tusk, and his collar */
    const b=bob*.5,MN='#2a1e16';
    e(9.5,18.5+b,4.5,4,body);
    t([[6.4,15.8+b],[9.4,13.4+b],[9.6,16.2+b]],MN);t([[9.4,13.4+b],[14,15.6+b],[9.6,16.2+b]],MN);t([[9.6,15.4+b],[14,15+b],[19,18.6+b]],MN);
    for(const [x,y] of [[8,14.4],[10.4,13.6],[12.4,14.4],[14.6,15.2],[16.6,16.4]])p(x,y+b,MN);
    t([[1.6,19.2+b],[7,15.6+b],[7.4,21.6+b]],body);e(6.4,18.6+b,3.4,3,body);
    r(2.4,21.2+b,4.4,.9,sh2);e(1.7,20.2+b,1,1.6,'#7a6454');p(1.2,19.6+b,NIGHT);
    t([[7,15.4+b],[10.4,14.8+b],[8.8,17+b]],sh2);
    if(!blink)p(5.2,17.2+b,'#ff5a3a');
    t([[3.2,21.8+b],[4.6,21.2+b],[2.6,18.4+b]],'#f4efe4');
    r(10.2,16.8+b,1,4.4,'#33241a')}
   else{e(6,18+bob*.5,4,3.5,body);e(3,20+bob*.5,2.5,2,WH);p(1,20+bob*.5,NIGHT);
   if(!blink)p(5,17+bob*.5,NIGHT);t([[6,15],[8,12],[9,16]],body)}if(yd){r(19,18.5,2.5,1.6,body);r(20.5,19.5,1.5,2.5,body)}else if(dog){r(19,18,3,2,body);r(21,17,2,2,WH)}else{r(20,19,2,1,'#2a1e16')}
   }
  else{const up=dir===2;
   r(8,24-(st>0?1:0),2,4,body);r(14,24-(st<0?1:0),2,4,body);
   K.s(12,20+bob*.5,6,6,body,sh2,null,.3);if(!up&&dog)e(12,22,2,3,belly);
   if(!dog){for(let y=14;y<24;y+=2)r(11,y+bob*.5,2,1,'#2a1e16')}
   /* from behind: the back of the head and the ears, Bracken's white collar and blaze, so she reads as a dog and not a ball */
   if(up){e(12,14+bob*.5,4.5,4,body);if(dog){t([[7.5,13],[8,8.5],[10.5,11.5]],body);t([[13.5,11.5],[16,8.5],[16.5,13]],body)}
    else{t([[8,12.5+bob*.5],[4,11+bob*.5],[7.5,10+bob*.5]],body);t([[16,12.5+bob*.5],[20,11+bob*.5],[16.5,10+bob*.5]],body)}
    if(dog){r(8,17+bob*.5,8,1.6,WH);r(11.5,11+bob*.5,1,4,WH);r(11,26,2,3,body);r(11,28,2,1,WH)}else{r(12,26,1,2,'#2a1e16');r(9,18+bob*.5,6,1,'#8a8a92');
    /* Gristle's bristle mane from behind, as his side view has it: a crest over the head and down the spine */
    t([[10.5,10.5+bob*.5],[12,6.5+bob*.5],[13.5,10.5+bob*.5]],'#2a1e16');for(let y=11;y<24;y+=2){r(11,y+bob*.5,2,1.4,'#2a1e16');p(10,y-.6+bob*.5,'#2a1e16');p(13,y-.6+bob*.5,'#2a1e16')}}}
   else{e(12,14+bob*.5,5,4.5,body);if(dog)r(11.5,12,1,5,WH);
    /* Gristle face on reads as a boar, never a cat: ears that flop out sideways, his bristle crest over the head, a wide
       snout disc with its nostrils, and tusks that curl up past it */
    if(!dog){t([[7.5,12.5+bob*.5],[3.5,11+bob*.5],[7,10+bob*.5]],body);t([[16.5,12.5+bob*.5],[20.5,11+bob*.5],[17,10+bob*.5]],body);
     t([[10,11+bob*.5],[12,6.5+bob*.5],[14,11+bob*.5]],'#2a1e16');r(11,9.5+bob*.5,2,2,'#2a1e16');
     e(12,17.5+bob*.5,3.2,2,'#7a6454');p(11,17.5+bob*.5,'#2a1e16');p(13,17.5+bob*.5,'#2a1e16')}
    else{e(12,17+bob*.5,2.6,1.8,'#2a2a32');t([[7,13],[7,8],[10,11]],body);t([[14,11],[17,8],[17,13]],body)}
    if(!blink){p(10,13+bob*.5,dog?'#3a2a1a':'#ff5a3a');p(14,13+bob*.5,dog?'#3a2a1a':'#ff5a3a');if(dog){p(10,12,'#fff');p(14,12,'#fff')}}
    if(!dog){r(8,16.5+bob*.5,1,3,'#f4efe4');p(8,15.5+bob*.5,'#f4efe4');r(15,16.5+bob*.5,1,3,'#f4efe4');p(15,15.5+bob*.5,'#f4efe4');r(10,20,4,1,'#8a8a92')}else{r(11,19,2,1,'#e88a8a')}
    if(yd){r(8,19+bob*.5,8,1.2,'#2a1e16');p(12,20+bob*.5,'#e8c95a');r(8,22,1,3,'#4a3218');r(15,22,1,3,'#4a3218')}}}
  outline(c);return c}
 return c}

/* ---------- portraits: 40-unit grid at u=2 (80 x 80 px), three expressions ---------- */
/* a face is the same picture for as long as its mouth and eyes are, so each one is drawn once and kept: drawing a new
   canvas every frame (the night's closeup, at its finer grid) ran the page out of canvases */
const FACES=new Map();
function keep(k,f){let c=FACES.get(k);if(c)return c;if(FACES.size>400)FACES.clear();c=f();FACES.set(k,c);return c}
function portrait(id,m,t,quiet){const talk=RM||quiet?0:Math.floor(t*6)%3,blink=!RM&&t>0&&(Math.floor(t*10)%37===0);
 return keep('p|'+id+'|'+m+'|'+talk+'|'+(blink?1:0)+'|'+SC,()=>drawPortrait(id,m,talk,blink))}
function drawPortrait(look,m,talk,blink){const n=80,[c,g]=cv(n,n);const K=kit(g,2);const {r,e,d,tt=K.t,p}=K;const o=C[look]||{};
 /* a look ('loin.jumper', 'collector.bare') takes its person's moods */
 const id=look.split('.')[0];
 r(0,0,40,40,o.mask?'#141a28':'#2e4a3a');d(20,14,26,18,o.mask?'#1c2436':'#3e6a4a',.5);d(20,40,26,10,o.mask?'#0e1220':'#2a3a2e',.5);
 if(o.mask&&o.lead){leaderFace(g,kit(g,2*1.15,-3/1.15,-2/1.15),m,0);frame(g,n);return c}
 if(o.mask){ // a masked rider, close: hood, black jersey, and the iron pig's face
  const tilt=m===1?1:0;
  e(20,41,18,9,IR.jer);e(20,36,10,3,IR.jerL);r(13,36,1,6,IR.jerD);r(26,36,1,6,IR.jerD);
  e(20,20,15,16,IR.hood);d(27,26,8,9,IR.hoodD,.5);
  const x=tilt;tt([[8+x,6],[32+x,6],[34+x,17],[31+x,28],[25+x,33],[15+x,33],[9+x,28],[6+x,17]],IR.iron);tt([[21+x,6],[32+x,6],[34+x,17],[31+x,28],[25+x,33],[21+x,33]],IR.ironD);
  r(9+x,6,22,1.2,IR.ironL);r(8+x,7,1.2,10,IR.ironL);r(7+x,11.4,26,2,IR.ironD);r(8+x,11,24,.7,IR.ironL);
  for(const [a,bb] of [[9,8],[31,8],[7,17],[33,17],[10,27],[30,27],[16,31.6],[24,31.6],[20,7.4]])r(a+x,bb,1,1,IR.rivet);
  r(10+x,15,8,2.2,'#000');r(22+x,15,8,2.2,'#000');/* no eyes you can see behind the slits */
  e(20+x,24,6.4,4.4,IR.ironL);e(20+x,24.4,5.6,3.6,IR.iron);e(17.6+x,24,1.2,1.6,'#000');e(22.4+x,24,1.2,1.6,'#000');r(19.4+x,21,1.2,1,IR.ironD);
  tt([[12+x,29],[15+x,29.6],[12.6+x,36]],IR.tusk);tt([[25+x,29.6],[28+x,29],[27.4+x,36]],IR.tusk);r(12.2+x,29,1,2,'#e4e8ee');
  d(29+x,20,2.4,4,IR.rust,.45);r(29+x,22,.8,4,IR.rust);d(11+x,26,1.6,2,IR.rust,.4);
  if(m===2)for(let i=0;i<40;i++)for(let j=0;j<40;j++){const v=Math.max(Math.abs(i-20),Math.abs(j-20))/20;if(v>.8&&BAYER[((j*2)&3)*4+((i*2)&3)]<(v-.8)*5)r(i,j,1,1,'#05070c')}
  light(g,K,8,4,30,'rgba(200,210,230,.12)');frame(g,n);return c}
 const H=o.hide,S=o.sh,DK=o.dk,size=o.size<.9?.92:1;const B=o.bulk||0;
 // clothes at the bottom; with bulk the shoulders and neck grow
 if(B){const top=o.bare?H:o.shirt,top2=o.bare?S:o.shirt2;
  K.t([[20-6-B*.8,27],[20+6+B*.8,27],[40,31-B*.8],[40,40],[0,40],[0,31-B*.8]],top);K.t([[20,27],[20+6+B*.8,27],[40,31-B*.8],[40,40],[20,40]],top2);
  K.s(4-B*.2,35-B*.3,4+B*1.1,4+B*.8,top,top2,null,.3);K.s(36+B*.2,35-B*.3,4+B*1.1,4+B*.8,top,top2,null,.25);
  K.s(20,30,6+B*.9,4,H,S,DK,.35);r(20-3-B*.5,28.5,1,4,S);r(20+2+B*.5,28.5,1,4,S)}
 if(o.bare){K.s(20,40,16+B*1.2,7+B*.4,H,S,DK,.25);if(B)for(const x of [5-B*.2,35+B*.2])r(x-2,33,4,.7,S);r(19.5,34,1,6,S);K.t([[9,35],[19,34],[19,35.2],[9,36.4]],S);K.t([[21,34],[31,35],[31,36.4],[21,35.2]],S)}
 else if(o.jumper){ // the jumper: too big in the shoulders, cabled, a thick rolled neck
  K.s(20,40.5,18,8,o.shirt,o.shirt2,null,.25);K.d(20,39,16,6,o.shirtL,.18);
  for(const cx of [12.5,27.5])for(let y=35;y<41;y+=2){r(cx-1.2,y,1,1,o.shirt2);r(cx+.2,y+1,1,1,o.shirt2);r(cx-.5,y+.5,.6,.6,o.shirtL)}
  for(const cx of [6,34])r(cx,35,.6,6,o.shirt2);
  e(20,33.4,10,2.8,o.shirtL);e(20,34.2,9.4,1.6,o.shirt);for(let x=11.5;x<29;x+=1.6)r(x,31.4,.6,2.2,o.shirt2)
  if(o.after&&!o.branded){e(31,35.5,3,1.7,'#a87a5e');e(31.4,35.8,1.8,1,'#8a4a3a')}}
 else K.s(20,40,16+B*1.2,7+B*.4,o.shirt,o.shirt2,null,.25);
 // the brand under a dressing, on his right shoulder, over the shirt where it's torn
 if(o.branded){ // the Hogfather's mark, fresh: a ring and two tusks burned in, raw round the edges (a scorched hole in the jumper)
  if(o.jumper)e(32,35.6,4.4,3.4,'#3a2a22');e(32,35.6,3.6,2.8,'#e07a7a');K.ring(32,35.2,1.8,'#7a1a20');r(30.6,36.4,.6,1.8,'#7a1a20');r(33,36.4,.6,1.8,'#7a1a20');p(31.6,33.6,'#ffc8b8')}
 else if(o.after&&!o.jumper){/* the dressing: a square of cloth taped over the brand, the shirt torn round it */r(28.2,32.8,7.6,5.6,o.shirt2);p(28,34,o.hide);p(35.6,36.6,o.hide);r(29,33.4,6,4.4,'#e8e2d2');r(29,37,6,.8,'#c8bfa8');r(31,34.6,2,1.4,'#d8b8a8');r(28.4,33.8,7.2,.7,'#c8b890');r(28.4,36.2,7.2,.7,'#c8b890');r(26,36,3,.6,o.shirt2);r(10,37,2,.6,o.shirt2);r(17,39,3,.6,o.shirt2)}
 if(o.tabard){r(13,33,14,8,o.tabard);r(14,34,12,7,o.shirt);r(19,35,2,4,o.tabard);r(18,36,4,1.5,o.tabard)}
 if(o.trim){K.t([[13,33],[20,40],[27,33],[28,34],[20,41],[12,34]],o.trim)}
 if(o.brand){r(31,35,1,3,'#7a2a30');r(33,35,1,3,'#7a2a30');r(31.5,34,2,1,'#7a2a30');r(32,36,.8,.8,'#7a2a30')}
 if(o.scars){r(7,36,5,.6,'#d88a90');r(26,38,4,.6,'#d88a90');r(27,8,.8,6,'#d88a90')}
 if(o.ribbonArm){r(3,35,6,1.6,'#be222a');r(7,36.6,1,2.4,'#be222a')}
 if(o.blade){r(35,0,2.4,40,'#d8dee8');r(36.4,0,.8,40,'#ffffff');r(35,10,2.4,3,'#b5161f');r(35.6,13,1,6,'#8a0f16')}
 if(o.apron){r(12,35,16,6,o.apronC||'#e8e2d2');if(o.stripes)for(let x=13;x<28;x+=3)r(x,35,1,6,'#e8e2d2')}if(o.robe){r(19,32,2,9,'#d8b84a');e(20,33,6,1.6,o.shirt2)}if(o.dungarees){r(13,35,14,6,o.dungarees);r(13,33,2,3,o.dungarees);r(25,33,2,3,o.dungarees)}
 if(o.braces){r(12,33,2,8,o.braces);r(26,33,2,8,o.braces)}if(o.stripe)r(5,37,30,1.5,o.stripe);
 if(o.scarf){e(20,33.5,9,2.2,o.scarf);r(23,34,3,5,o.scarf)}if(o.kerchief)e(20,33.5,8,1.5,o.kerchief);
 if(o.studs)for(const x of [9,14,26,31])r(x,36,1.5,1.5,o.studs);if(o.band&&!o.studs)r(5,38,30,1.2,o.band);
 if(o.ledger){r(25,31,11,9,'#7a2a20');r(25,31,11,1.5,'#efe9dc');r(26,33,1,6,'#5a1a14')}
 // ears
 const earDrop=id==='loin'&&m===2?3:0;
 if(o.after){ // hanging, tips down past the cheeks
  tt([[5,10],[14,7],[1,22]],H);tt([[26,7],[35,10],[39,22]],H);tt([[6.4,11],[11.6,9],[3.2,19]],DK);tt([[28.4,9],[33.6,11],[36.8,19]],DK)}
 else if(o.hat!=='hood'){tt([[4,14+earDrop],[6,2+earDrop],[14,9]],H);tt([[26,9],[34,2+earDrop],[36,14+earDrop]],H);tt([[6.5,11+earDrop],[7.5,5+earDrop],[12,9]],DK);tt([[28,9],[32.5,5+earDrop],[33.5,11+earDrop]],DK)}
 // head
 K.s(20,21,15*size+B*.5,13.5*size+B*.2,H,S,DK,.32);e(13,13,5,2.4,'rgba(255,255,255,.22)');
 // hair and hats
 if(o.hair==='tuft'){tt([[15,9],[19,1],[22,9]],o.hairC);tt([[20,9],[26,3],[25,10]],o.hairC);tt([[12,10],[14,4],[17,9]],o.hairC)}
 if(o.hair==='flop'){tt([[13,9],[27,5],[29,10]],o.hairC);tt([[15,9.4],[22,4.4],[25,8.4]],o.hairC);tt([[11,10],[16,7],[18,9.6]],o.hairC)}
 if(o.hair==='short'){K.s(20,9,12,3.6,o.hairC,shade(o.hairC),null,.3)}
 if(o.hair==='shag'){K.s(20,9,13,4,o.hairC,shade(o.hairC),null,.3);K.t([[9,10],[11,2],[16,8]],o.hairC);K.t([[17,8],[21,1],[24,8]],o.hairC);K.t([[24,9],[29,2],[31,10]],o.hairC)}
 if(o.hair==='bun'){K.s(20,9,13,3.8,o.hairC,shade(o.hairC),null,.3);K.s(20,4,5,3.6,o.hairC,shade(o.hairC),null,.2);if(o.kerchief)r(8,7,24,1.6,o.kerchief)}
 if(o.hair==='tails'){e(20,9,12,3.4,o.hairC);K.s(4.5,25,2.4,5,o.hairC,shade(o.hairC),null,.2);K.s(35.5,25,2.4,5,o.hairC,shade(o.hairC),null,.2);r(3,17,4,2.4,o.ribbon);r(33,17,4,2.4,o.ribbon)}
 if(o.hat==='cap'){K.s(20,8,14,4.6,o.hatC,shade(o.hatC),null,.3);r(8,10,24,1.4,o.capBand||'#f4efe4');r(9,11.4,20,2,shade(o.hatC));r(16,4,8,1,o.capBand||'#f4efe4')}
 if(o.hat==='flat'){K.s(20,8,15,4,o.hatC,shade(o.hatC),null,.3);r(7,10,26,1.6,shade(o.hatC))}
 if(o.hat==='brim'||o.hat==='veil'){e(20,9,19,2.6,o.hatC);e(20,5,10,4.4,o.hatC);r(10,6.6,20,1.6,o.band)}
 // eyes by mood
 const eye=(x,y)=>{if(blink){r(x-2.4,y,4.8,1,NIGHT);return}
  if(o.after){ // eyes that don't look up: heavy lids, dull, a dark ring under each; wet when it's too much
   e(x,y+.4,2.6,2.6,'#e4d8cc');e(x+.3,y+1.4,1.5,1.5,'#3a2418');r(x-2.8,y-2.4,5.6,2.4,DK);r(x-2.6,y,5.2,.6,shade(DK));
   r(x-2,y+3.4,4,.7,shade(DK));if(m===2)r(x-1,y+3,1,2.4,'#9ad0ff');return}
  const shut=(id==='tusker'&&m===1)||(id==='marjoram'&&m===1)||(id==='coyle'&&m===1)||(id==='hester'&&m===1);
  if(shut){r(x-2.4,y,4.8,1,NIGHT);r(x-2.4,y-1,1,1,NIGHT);r(x+1.4,y-1,1,1,NIGHT);return}
  const big=id==='loin'&&m===2;e(x,y,big?3.2:2.6,big?3.6:3,'#f4efe4');e(x+.5,y+.4,big?1.4:1.6,big?1.8:2,id==='leader'?NIGHT:'#3a2418');r(x,y-1,1,1,'#fff');
  if(id==='coyle'&&m===2)r(x-1,y+3,1,2,'#9ad0ff')};
 const ey=18;
 const browCol=o.brows||DK;const bAng={tusker:[0,0,2],marjoram:[1,0,0],barnaby:[1,0,1.5],hester:[1.6,0,-1],brannock:[1.4,1.8,1],collector:[0,0,-1.6],loin:[0,0,-1.8],coyle:[0,0,-1.4]}[id]||[0,0,0];
 const a=o.after?-.6:o.browA!=null?o.browA:bAng[m];K.t([[9,14+a],[17,14-a*.2],[17,15.2-a*.2],[9,15.2+a]],browCol);K.t([[23,14-a*.2],[31,14+a],[31,15.2+a],[23,15.2-a*.2]],browCol);
 if(o.glasses){r(9.5,15.5,7,5.5,'rgba(200,230,255,.12)');r(23.5,15.5,7,5.5,'rgba(200,230,255,.12)');K.o(9.25,15.25,7.5,6,'#c9a86a');K.o(23.25,15.25,7.5,6,'#c9a86a');r(16.5,21,7,.6,'#c9a86a')}
 eye(13.5,ey);eye(26.5,ey);
if(o.hat==='veil')K.dr(2,10,36,24,'#e8e2d2',.25);
 if(o.dust)for(const [x,y] of [[10,12],[28,14],[16,30],[25,9],[31,24]])r(x,y,1,1,'#f4efe4');
 if(o.freckles)for(const [x,y] of [[10,23],[12,24.5],[9,25.5],[28,23],[30,24.5],[31,22.5]])r(x,y,1,1,DK);
 if(o.blood){r(24,8,5,2,'#b5161f');r(26,10,1.2,5,'#8a0f16');r(10,28,3,1.4,'#b5161f');r(15,36,4,2,'#8a0f16')}
 if(o.scar){const SC2=o.scarC||'#d8a0a0';r(27,9,1.2,14,SC2);r(26,12,3,1,SC2);r(26,17,3,1,SC2)}
 // (Chapter 8 round 1) Fenn's, not Isolde's scar: a smear of chain oil across one cheek, and the cheeks hollow under the eyes
 if(o.oil){r(27,21,5,1.4,'#1e1a1a');r(28,22.4,3,1,'#2e2626');r(9,19,2,4,DK);r(29,17,2,3,DK)}
 // snout and mouth
 e(20,26,8,5,S);K.s(20,25.4,7,4,o.snout,S,null,.5);r(16,25,2,2,'#3a1a26');r(22,25,2,2,'#3a1a26');r(17,23.4,4,.8,'rgba(255,255,255,.35)');
 const happy=(id==='loin'&&m<2&&!o.after)||(id==='tusker'&&m<2)||(id==='marjoram'&&m===1)||(id==='hester'&&m===1)||(id==='coyle'&&m<2)||(id==='brannock'&&m===2)||(id==='barnaby'&&m===1);
 const open=o.after?Math.min(talk,1):(id==='tusker'&&m!==1?talk:0)+(id==='tusker'&&m===1?2:0)+(id==='loin'&&m===0?1:0)+(id==='hester'&&m===1?2:0)+(id==='brannock'&&m===1?1:0)+(id==='loin'&&m===2?2:0);
 if(happy){r(15,30.5,10,1,'#2a0c10');r(14,29.6,1,1,'#2a0c10');r(25,29.6,1,1,'#2a0c10')}else if(id==='hester'&&m===2){r(16,31,8,1,'#2a0c10');r(15,31.8,1,1,'#2a0c10');r(24,31.8,1,1,'#2a0c10')}else r(16,30.5,8,1,'#2a0c10');
 if(open){r(16,31.4,8,open*.9,'#2a0c10');r(17,31.8,6,open*.6,'#7a2a30')}
 if(id==='loin'&&m===1&&!o.after){r(21,31.4,2,1.5,'#e86a7a')}
 // the rider's glove: a split lip and a bruise high on the cheek, healing to a scab and yellow by the morning after.
 // The bruise is a soft crescent round the outer side and the underside of the right eye, stopping above the snout
 const shiner=(c1,c2)=>{for(let k=0;k<=9;k++){const a=-.5+k*.24;e(26.5+Math.cos(a)*3.8,18.2+Math.sin(a)*3.5,1.2,.9,c1)}
  for(let k=0;k<=9;k++){const a=-.4+k*.22;e(26.5+Math.cos(a)*3.6,18.2+Math.sin(a)*3.3,.6,.45,c2)}};
 if(o.hurt){if(o.after&&!o.branded){r(21.6,29.8,1.4,1.4,'#7a2a30');shiner('#b0a87a','#8a6a7a')}
  else{e(23.2,29.4,2.2,1,'#d87a80');r(22.6,29.2,1.4,.8,'#b5161f');r(24.6,30.6,.8,2.6,'#b5161f');p(24.6,33.4,'#8a0f16');shiner('#9a6a8e','#7a4a72')}}
 // tusks
 if(o.tusk){const L=1+o.tusk*.8;r(13,29-L*.3,2,L,'#f4efe4');r(25,29-L*.3,2,L,'#f4efe4');r(13,29-L*.3,1,1,'#fff')}
 if(o.whisk)for(const [y,dx] of [[24,0],[26,1]]){r(3+dx,y,7,.6,'#e8e0d0');r(30-dx,y,7,.6,'#e8e0d0')}
 // (Chapter 7) a hood over all of it: the face gone into its shadow, the eyes pale in the dark
 if(o.hat==='hood'){const HH=o.hatC,HD=shade(o.hatC);K.s(20,16,19,17,HH,HD,null,.3);K.t([[1,22],[39,22],[40,40],[0,40]],HH);K.t([[20,22],[39,22],[40,40],[20,40]],HD);
  e(20,22,11,12,'#08080c');K.d(20,22,12.6,13.4,'#08080c',.5);for(let y=4;y<15;y+=1)r(5+y*.3,y,.8,1.2,HD);
  /* (Chapter 7 round 3) the eyes two pale points, not slots; with the lantern lit, a warm catchlight on its side of each */
  if(!blink){e(15.9,20,1.1,.8,'#c4c8d6');e(24.1,20,1.1,.8,'#c4c8d6');if(id==='sable'&&look!=='sable.dark'){r(16.4,19.5,.7,.6,'#ffd8a0');r(24.6,19.5,.7,.6,'#ffd8a0')}}
  if(o.robe&&id!=='sable'){r(19,33,2,7,'#8a7a50')}}
 /* (Chapter 7 round 1) Sable close: a dark wool scarf wound up to her chin, her shoulders under the hood, and the
    lantern held low at the bottom right lighting her from under, warm on the edge of her face and hood */
 /* (round 2) the scarf wound up under the face, into the coat's collar, one end hanging; the lantern's light along the
    hood's edge one unbroken line, brightest nearest it and fading up; a gloved hand on the lantern's bail */
 if(id==='sable'){const lit=look!=='sable.dark',SC='#3a3440',SD='#2a2632';
  K.t([[8,34],[32,34],[35,40],[5,40]],'#1a1c24');K.t([[20,34],[32,34],[35,40],[20,40]],'#121318');
  /* (round 3) the scarf as cloth: two wraps that dip in the middle under the chin, folded over at her right, and its
     end falling the other way, toward the lantern */
  for(let x=9.4;x<30.8;x+=.5){const u=(x-9.4)/21.4,dip=1.6*Math.sin(Math.PI*u),sh=x>20;
   r(x,29.2+dip,.6,2.6,sh?SD:SC);r(x,31.6+dip*.8,.6,2.6,sh?'#26222e':'#332e3a');r(x,31.4+dip*.8,.6,.5,'#1e1c26');r(x,34+dip*.6,.6,.5,'#1a1820')}
  K.t([[9.2,29.4],[13.4,30],[12.2,33.6],[9.4,32.6]],'#463f4c');r(10,30.4,2.4,.5,SC);
  K.t([[23.4,33.2],[27,32.8],[30.6,40],[26.6,40]],SD);K.t([[24.4,33.4],[26,33.2],[28.4,40],[27,40]],'#322c3a');r(25.4,36.4,2.8,.5,'#1e1c26');r(26.6,38.6,2.8,.5,'#1e1c26');
  /* and inside the hood, on the lantern's side, a sliver of her: the line of a jaw and a chin, caught warm from under */
  /* (round 4) a short crescent following the hood's curve, thin at both ends, not a straight streak */
  if(lit){for(let a=.3;a<=1.32;a+=.03){const u=(a-.3)/1.02,w=.25+1.15*Math.sin(Math.PI*u),ex=20+8.6*Math.cos(a),ey=21.6+8.4*Math.sin(a);
    r(ex-w*.5,ey-w*.5,w,w,'#4a3228');if(u>.25&&u<.85){const w2=w*.55;r(ex+.15-w2*.5,ey+.15-w2*.5,w2,w2,'#7a5440')}}}
  K.t([[20,34.6],[22.4,40],[17.6,40]],'#0c0d10');
  if(lit){r(32,30,6,8,'#3a3028');r(32.6,31.4,4.8,5,'#f4c25a');r(33.4,32,3,2,'#ffe6a0');r(33.8,28,2.4,2,'#3a3028');
   light(g,K,35,34,26,'rgba(255,190,90,.34)');
   for(let a=-1.2;a<=1.35;a+=.035){const ex=20+11.4*Math.cos(a),ey=22+12.4*Math.sin(a),k=(a+1.2)/2.55;r(ex-.45,ey-.45,.9,.9,`rgba(255,${180+Math.round(k*40)},${90+Math.round(k*40)},${(.12+k*.68).toFixed(2)})`)}
   for(let a=-.3;a<=1.1;a+=.03){const ex=20+18.6*Math.cos(a),ey=16+16.6*Math.sin(a),k=(a+.3)/1.4;r(ex-.4,ey-.4,.8,.8,`rgba(255,196,110,${(.08+k*.34).toFixed(2)})`)}}
  else{r(32,30,6,8,'#22242c');r(33,31.4,4,5,'#3e4250');r(33.6,32,1.2,2.6,'#5a6070');r(34.6,31.4,.6,5,'#22242c');r(33.8,28,2.4,2,'#22242c')}
  K.t([[37,19],[40,19],[40,29],[36,28]],'#1a1c24');e(35,27.6,2.6,1.9,'#1c1c24');r(33.6,26.8,2.8,.7,lit?'#6a5038':'#34343e')}
 // daylight from the top left; grey light on Loin after the night
 light(g,K,4,4,35,o.hat==='hood'?'rgba(200,210,240,.08)':o.after?'rgba(200,212,232,.16)':'rgba(255,240,200,.22)');
 frame(g,n);return c}
function leaderFace(g,K,m,t){const {r,e,p}=K;const tilt=m===2?1:0;
 r(0,0,40,40,'#120c14');K.d(20,16,24,18,'#2a1a24',.5);
 // coat, collar, cravat, the crimson lining
 e(20,41,19,9,LS.coat);K.t([[14,33],[20,40],[26,33],[27,40],[13,40]],LS.red);K.t([[20,40],[26,33],[27,40]],LS.redD);
 K.t([[5,30],[14,29],[17,40],[3,40]],LS.coatL);K.t([[35,30],[26,29],[23,40],[37,40]],LS.coatD);
 r(17,30,6,5,'#e8e2d2');r(18,33,4,1,'#c8bfa8');r(19.5,35,1,1,LS.gold);
 // dark hair swept back behind the mask
 e(20+tilt,18,14,15,LS.hair);e(14+tilt,9,6,3,'#22222c');
 // the mask: polished steel, gold etched brow and the mark
 const x=tilt;K.t([[9+x,5],[31+x,5],[31+x,26],[26+x,32],[14+x,32],[9+x,26]],LS.steel);K.t([[22+x,5],[31+x,5],[31+x,26],[26+x,32],[22+x,32]],LS.steelD);
 r(9+x,5,22,1,LS.steelL);r(9+x,5,1,21,LS.steelL);r(10+x,6,1,6,'#ffffff');
 r(10+x,12,20,1,LS.gold);r(11+x,13,18,.6,'#a88a2a');
 // the Hogfather's mark: a ring with two tusks
 K.ring(20+x,8,1.6,LS.gold);r(17.6+x,9.4,.6,2,LS.gold);r(21.8+x,9.4,.6,2,LS.gold);
 // narrow eye slits; a glint only when he's being soft
 r(12+x,16,6,1.2,'#000');r(22+x,16,6,1.2,'#000');if(m===0){r(14+x,16.2,1,.8,'#ff6a5a');r(24+x,16.2,1,.8,'#ff6a5a')}
 r(19.4+x,17,1.2,8,LS.steelD);r(20.6+x,17,.6,8,LS.steelL);for(let i=0;i<5;i++)r(15+x+i*2.2,27,1,1.4,'#20242c');
 for(const [a,b] of [[10,7],[30,7],[10,25],[30,25]])r(a+x,b,1,1,LS.gold);
 if(m===1){ // gloves off, one finger at a time
  r(3,30,12,10,LS.coatD);r(4,24,9,8,LS.glove);r(4,24,9,1,'#f4efe4');for(const [a,h] of [[4,5],[6.5,6],[9,6],[11.5,4]])r(a,24-h,1.8,h,LS.glove);r(9,13,1.8,5,'#b8b0a0');r(9,12,2.4,1.5,'#d8d0c0')}
 if(m===2){for(let i=0;i<40;i++)for(let j=0;j<40;j++){const v=Math.max(Math.abs(i-20),Math.abs(j-20))/20;if(v>.78&&BAYER[((j*2)&3)*4+((i*2)&3)]<(v-.78)*5)r(i,j,1,1,'#05070c')}}
 light(g,K,10,5,35,'rgba(255,230,190,.18)')}
function animalPortrait(id,m,t){const blink=!RM&&t>0&&(Math.floor(t*10)%41===0);return keep('a|'+id+'|'+m+'|'+(blink?1:0)+'|'+SC,()=>drawAnimalPortrait(id,m,blink))}
function drawAnimalPortrait(id,m,blink){const n=80,[c,g]=cv(n,n);const K=kit(g,2);const {r,e,d,p}=K;
 /* (Chapter 7) Gloamwood's: the owls' white hearts of faces, the hootlet's eyes, the moth's lit wings, all on the dark of the wood */
 if(id==='owl'||id==='hootlet'){const sm=id==='hootlet';r(0,0,40,40,'#141c2a');d(20,14,26,18,'#1e2a3a',.5);
  const BK=sm?'#8a6a48':'#c89a5a',BD=sm?'#5e4630':'#a07440',FC=sm?'#d8c8a4':'#f4efe4';
  K.s(20,38,16,10,BK,BD,null,.3);K.s(20,20,15,14,BK,BD,null,.3);
  if(sm){K.t([[6,12],[9,2],[13,9]],BK);K.t([[34,12],[31,2],[27,9]],BK);for(let i=0;i<8;i++)r(7+i*3.4,7+(i%2),1,2,'#f4efe4');for(let i=0;i<9;i++)r(8+((i*7)%24),30+((i*5)%8),1.2,1.2,'#f4efe4')}
  K.t([[6,10],[20,15],[34,10],[20,6]],BK);e(13.5,21,7.6,10,FC);e(26.5,21,7.6,10,FC);K.d(20,24,12,9,sm?'#c4b08a':'#e8dcc4',.3);
  const er=sm?4.6:3;if(sm){e(13.5,20,er+1.4,er*1.1+1.4,'#f0c030');e(26.5,20,er+1.4,er*1.1+1.4,'#f0c030')}if(sm||!blink){e(13.5,20,er,er*1.1,NIGHT);e(26.5,20,er,er*1.1,NIGHT);r(12,18,1.6,1.6,'#fff');r(25,18,1.6,1.6,'#fff');if(m===1){r(13.5,19.4,2,1,'#e8a040');r(26.5,19.4,2,1,'#e8a040')}}else{r(9,20,9,1,NIGHT);r(22,20,9,1,NIGHT)}
  K.t([[18.6,24],[21.4,24],[20,29]],'#d8b07a');for(let i=0;i<6;i++)p(10+i*4,35+(i%2),BD);
  light(g,K,30,6,30,'rgba(255,230,160,.10)');frame(g,n);return c}
 /* (Chapter 8) the salt crab under the moon: white on the white of the Pan, both claws up, furious */
 if(id==='crab'){r(0,0,40,40,'#2a3448');d(20,30,34,12,'#d8d6cc',.9);e(20,34,22,8,'#e4e2d8');
  const W1='#f0ece2',W2='#c8c2b2',PK='#cfc29e',up=m===1?2:0;
  for(let i=0;i<3;i++){r(6-i,27+i*2,7,1.4,W2);r(27+i,27+i*2,7,1.4,W2)}
  e(20,27,11,6,W1);d(20,29,9,3,W2,.5);e(20,26,6,2.6,PK);
  r(15.4,17,1.4,6,W2);r(23.2,17,1.4,6,W2);e(16,16.4,2,2,W1);e(24,16.4,2,2,W1);
  if(blink){r(14.6,16.2,2.8,.8,NIGHT);r(22.6,16.2,2.8,.8,NIGHT)}else{e(16,16.4,1.2,1.2,NIGHT);e(24,16.4,1.2,1.2,NIGHT);p(15.6,15.8,'#fff');p(23.6,15.8,'#fff')}
  r(9,17-up,2,8,W2);e(8.4,12-up,4,3.4,W1);K.t([[5,10-up],[6,4-up],[8.4,9-up]],W1);K.t([[9,9-up],[11,5-up],[11,10-up]],W1);
  r(29,16-up,2.4,9,W2);e(31,10.4-up,5,4.4,W1);K.t([[27,8-up],[28,1-up],[31,7-up]],W1);K.t([[32,7-up],[36,2-up],[35.4,9-up]],W1);
  if(m===2){r(17.6,21,4.8,.8,NIGHT)}else{r(18,21,4,.8,NIGHT);r(17.6,21.8,.8,.8,NIGHT);r(21.6,21.8,.8,.8,NIGHT)}
  frame(g,n);return c}
 /* (Chapter 9) the Baron's peacocks in full fan, in the lamplight of the square; the gull with its brush */
 if(id==='peacock'||id==='peacock.white'){const wh=id==='peacock.white';r(0,0,40,40,wh?'#3a2a34':'#2a2030');d(20,34,36,10,'#4a3a2a',.6);
  const B1=wh?'#f4f0e8':'#2a5ab0',B2=wh?'#d0c8bc':'#1e4080',N1=wh?'#ffffff':'#2a8ac8',T1=wh?'#ece6da':'#2a7a4a',T2=wh?'#d4ccbe':'#1e5a36',EY=wh?'#e4dccc':'#d8b84a',EC=wh?'#c8bfae':'#1e3a80',up=m===1?2:0;
  for(let i=0;i<13;i++){const a=Math.PI*(.02+.96*i/12),fx=20-Math.cos(a)*18,fy=30-Math.sin(a)*(17+up);K.t([[20,30],[fx-3,fy],[fx+3,fy]],i%2?T2:T1);e(fx,fy+2,2.2,1.8,EY);e(fx,fy+2,1.1,.9,EC)}
  K.s(20,32,6,7,B1,B2,null,.3);r(18.6,14,2.8,14,N1);e(20,13,3.6,3.2,N1);for(let i=0;i<4;i++)r(18+i*1.3,6-(i%2),.8,4,N1);for(let i=0;i<4;i++)e(18.4+i*1.3,5.6-(i%2),.8,.8,EY);
  if(blink){r(17,12.6,2.4,.6,NIGHT);r(20.8,12.6,2.4,.6,NIGHT)}else{e(18.2,12.6,.9,.9,NIGHT);e(21.8,12.6,.9,.9,NIGHT);if(!wh){r(16.4,13.6,2,.6,'#f4efe4');r(21.6,13.6,2,.6,'#f4efe4')}}
  K.t([[19,15],[21,15],[20,17.4]],'#c8c0a0');if(m===2)r(18,18,4,.6,B2);
  light(g,K,30,6,30,'rgba(255,220,140,.14)');frame(g,n);return c}
 if(id==='gull'){r(0,0,40,40,'#6a8aa8');d(20,34,40,10,'#8a6a2a',.7);r(0,33,40,2,'#d8b84a');
  K.s(20,32,13,9,'#f4f2ec','#d4d0c8',null,.3);K.s(9,28,6,8,'#9aa0aa','#6e7480',null,.3);K.s(31,28,6,8,'#9aa0aa','#6e7480',null,.3);
  K.s(20,16,9,8,'#f4f2ec','#d4d0c8',null,.3);const sq=m===2;
  if(blink){r(13,14,4,.8,NIGHT);r(23,14,4,.8,NIGHT)}else{e(15,14,1.4,1.4,'#e8d040');e(25,14,1.4,1.4,'#e8d040');r(14.4,13.4,1.2,1.4,NIGHT);r(24.4,13.4,1.2,1.4,NIGHT);r(12,11.4+(sq?1:0),5,1,'#d4d0c8');r(23,11.4+(sq?1:0),5,1,'#d4d0c8')}
  K.t([[16,19],[24,19],[22,25],[18,25]],'#e8c040');e(22,23,1.2,1.2,'#c82a2a');
  if(m!==1){r(4,21,32,1.6,'#8a5a2a');r(2,20,4,3.6,'#d8b84a');r(1,19.4,2,4.8,'#c8a83a')}else{r(18,24.6,4,.8,NIGHT)}
  frame(g,n);return c}
 if(id==='moth'){r(0,0,40,40,'#101624');const u=K.px(1);for(const [a,rr] of [[.18,22],[.12,16]]){g.fillStyle=`rgba(255,226,140,${a})`;g.beginPath();g.ellipse(20*u,21*u,rr*u,rr*.85*u,0,0,Math.PI*2);g.fill()}
  const W1='#d8c48a',W2='#b8a060',GL='#fff0b0';
  K.t([[20,18],[2,6],[0,24],[16,24]],W1);K.t([[20,18],[38,6],[40,24],[24,24]],W1);K.t([[20,22],[4,32],[16,36]],W2);K.t([[20,22],[36,32],[24,36]],W2);
  for(const x of [6,10,30,34])r(x,10,.8,12,'#c8b070');
  e(9,15,3.6,3.2,GL);e(31,15,3.6,3.2,GL);e(9,15,1.6,1.4,'#e8a040');e(31,15,1.6,1.4,'#e8a040');
  K.s(20,24,4,11,'#a07a48','#6a4a2a',null,.3);for(let i=0;i<4;i++)r(16.6,20+i*3.4,6.8,1,'#6a4a2a');K.s(20,12,4.4,4,'#b08a58','#7a5a34',null,.3);
  K.t([[18,9],[11,1],[13,1]],'#8a6a40');K.t([[22,9],[29,1],[27,1]],'#8a6a40');for(let i=0;i<5;i++){r(12+i*1.2,2+i*1.4,1.6,.6,'#8a6a40');r(26.4-i*1.2,2+i*1.4,1.6,.6,'#8a6a40')}
  if(!blink){e(17.6,12,1.4,1.4,NIGHT);e(22.4,12,1.4,1.4,NIGHT);r(17,11.4,.8,.8,'#fff');r(21.8,11.4,.8,.8,'#fff')}
  frame(g,n);return c}
 if(id==='hens'||id==='nettle'||id==='soot'||id==='kidlet'){r(0,0,40,40,'#2e4a3a');d(20,14,26,18,'#3e6a4a',.5);
  if(id==='hens'){K.s(20,30,13,9,'#c8783a','#a05a2a',null,.3);K.s(17,15,7,7,'#c8783a','#a05a2a',null,.3);K.t([[13,9],[15,4],[17,8],[19,3],[21,8]],'#d82a2a');K.t([[10,15],[5,17],[10,18]],'#e8a82a');e(11,20,1.6,2.6,'#d82a2a');if(!blink){e(14,13,1.6,1.6,'#f4efe4');r(14,13,1,1,NIGHT)}}
  if(id==='nettle'){K.s(20,24,10,12,'#e8e2d2','#c8bfa8',null,.3);K.t([[12,14],[8,2],[15,11]],'#8a7a5a');K.t([[25,11],[32,2],[28,14]],'#8a7a5a');e(8,16,4,2,'#e8e2d2');e(32,16,4,2,'#e8e2d2');if(!blink){r(13,18,3,1.6,'#8a6a2a');r(24,18,3,1.6,'#8a6a2a');r(13.5,18,2,1,NIGHT);r(24.5,18,2,1,NIGHT)}r(17,30,6,1.4,'#6a5a4a');r(19,33,2,6,'#c8bfa8');K.t([[22,30],[33,26],[34,30],[24,33]],'#be222a');r(30,25,3,1,'#e8c95a')}
  if(id==='kidlet'){ /* (Chapter 6 round 3) a goat kid's face: a wedge narrowing to a small muzzle, ears out and drooping,
    two short horns swept back standing above them, the beard a little tuft under the chin */
   K.s(20,38,10,5,'#c89a62','#8a6238',null,.3);r(17,30,6,7,'#c89a62');r(21,30,2,7,'#8a6238');
   K.t([[13,12],[27,12],[25,26],[22,32],[18,32],[15,26]],'#c89a62');K.t([[22,12],[27,12],[25,26],[22,32],[21,32]],'#a87a48');
   e(20,29,3.6,3,'#e2c49a');r(18.4,29.4,1,1.2,NIGHT);r(20.6,29.4,1,1.2,NIGHT);r(19,31.6,2,.6,'#8a6238');
   r(19.2,32.6,1.6,4.2,'#efe9dc');r(19.6,36.6,.8,.8,'#efe9dc');
   K.t([[13.5,14],[14,17],[4,21],[3.4,18.8]],'#c89a62');K.t([[26.5,14],[26,17],[36,21],[36.6,18.8]],'#c89a62');K.t([[13.4,15.6],[5,19.6],[5.4,18.4]],'#8a6238');K.t([[26.6,15.6],[35,19.6],[34.6,18.4]],'#8a6238');
   K.t([[15,12.6],[17.4,11.6],[14.6,3.6],[12.6,4.6]],'#4a3a26');K.t([[25,12.6],[22.6,11.6],[25.4,3.6],[27.4,4.6]],'#4a3a26');r(13.6,5,1,5,'#6a5a40');r(25.4,5,1,5,'#6a5a40');
   if(!blink){r(15,18.6,3,2,'#e8c86a');r(22,18.6,3,2,'#e8c86a');r(15.8,18.8,1.4,1.6,NIGHT);r(22.8,18.8,1.4,1.6,NIGHT)}else{r(15,19.4,3,.8,NIGHT);r(22,19.4,3,.8,NIGHT)}}
  if(id==='soot'){K.s(20,24,12,11,'#26262e','#16161c',null,.3);K.t([[9,17],[10,4],[17,13]],'#26262e');K.t([[23,13],[30,4],[31,17]],'#26262e');K.t([[11,14],[11.5,8],[15,13]],'#6a4a5a');K.t([[25,13],[28.5,8],[29,14]],'#6a4a5a');
   if(!blink){e(14.5,21,2.6,2.2,'#c8e84a');e(25.5,21,2.6,2.2,'#c8e84a');r(14,19.5,1,3,NIGHT);r(25,19.5,1,3,NIGHT)}else{r(12,21,5,1,NIGHT);r(23,21,5,1,NIGHT)}K.t([[18.5,26],[21.5,26],[20,27.5]],'#d88a9a');for(const y of [27,29]){r(5,y,9,.5,'#d8d8e0');r(26,y,9,.5,'#d8d8e0')}}
  frame(g,n);return c}
 r(0,0,40,40,'#2e4a3a');d(20,14,26,18,'#3e6a4a',.5);d(20,40,26,10,'#2a3a2e',.5);
 if(id==='pip'){const tilt=m===1?2:0;e(20,36,14,8,'#8a92a0');e(20,30,9,5,'#5aa88a');d(22,30,8,4,'#9a6ab0',.5);
  K.s(20,18+tilt*.3,11,11,'#9aa2b0','#7a8290',null,.3);K.t([[14,22],[8,23+tilt],[14,25]],'#3a3a40');r(13,21,3,2,'#e8c0a0');
  if(!blink){e(23,17,2.6,2.6,'#e88a2a');e(23.4,17,1.3,1.6,NIGHT);r(22.5,16,1,1,'#fff')}else r(21,17,5,1,NIGHT);
  if(m===0)K.t([[19,12],[29,13.5],[29,14.6],[19,13.6]],'#6a7280');if(m===2){r(27,8,2,6,'#efe9dc');r(26,8,4,2,'#efe9dc')}}
 if(id==='mouse'){e(20,38,10,6,'#b08a6a');K.s(20,24,10,9,'#b08a6a','#8a6a4a',null,.3);e(11,14,5,5,'#b08a6a');e(29,14,5,5,'#b08a6a');e(11,14,3,3,'#e8b0a8');e(29,14,3,3,'#e8b0a8');
  e(20,30,3,2,'#e88a8a');if(!blink){e(15,22,2,2.4,NIGHT);e(25,22,2,2.4,NIGHT);r(15,21,1,1,'#fff');r(25,21,1,1,'#fff')}else{r(13,22,4,1,NIGHT);r(23,22,4,1,NIGHT)}
  for(const y of [29,31]){r(6,y,8,.6,'#e8e0d0');r(26,y,8,.6,'#e8e0d0')}if(m===1){e(31,34,3,2.2,'#e8c95a')}if(m===2)r(16,34,8,6,'#7a5a3a')}
 /* the yard dog as its sprite has it: a broad blocky brindle head, ears folded over, small hard eyes under a heavy brow,
    a short wide muzzle on a heavy jaw, and the collar with its brass ring */
 if(id==='yarddog'){const B='#7a5a34',D='#5a3e22',M='#a8865a',S='#4a3218';
  e(20,39,17,7,B);
  K.s(20,21,14,12.5,B,D,null,.3);
  for(const [x,y,h] of [[10,13,5],[12.5,22,4],[29,13,5],[27,22,4],[16,9,3],[24,9,3]])r(x,y,1.3,h,S);
  K.t([[7,13],[12,8],[14,14]],D);K.t([[7,13],[9,18],[13,13.5]],D);K.t([[33,13],[28,8],[26,14]],D);K.t([[33,13],[31,18],[27,13.5]],D);
  r(10.5,15,7,1.6,D);r(22.5,15,7,1.6,D);
  if(!blink){e(14,18,1.7,1.5,'#2a1e16');e(26,18,1.7,1.5,'#2a1e16');p(13.4,17.3,'#fff');p(25.4,17.3,'#fff')}else{r(12,18,4,1,'#2a1e16');r(24,18,4,1,'#2a1e16')}
  r(12,23,16,9,M);r(12,30,16,4,D);e(20,24.5,3.6,2.4,'#2a1e16');p(18.6,24.6,'#4a3a30');p(21.4,24.6,'#4a3a30');r(15,29.4,10,1,'#2a1e16');
  r(5,34,30,3.4,'#5a3a20');e(20,37.6,2.6,2.6,'#d8b84a');e(20,37.6,1.1,1.1,'#5a3a20')}
 else if(id==='gristle'||id==='bracken'||DOGC[id]){const dog=id!=='gristle',yd=false,ag=DOGC[id],WH=ag?ag[1]:'#efe9dc';const B=ag?ag[0]:dog?'#2a2a32':'#5a4436';
  e(20,38,16,7,B);if(dog)e(20,38,8,5,WH);
  K.t([[6,16],[7,3],[15,9]],B);K.t([[25,9],[33,3],[34,16]],B);if(dog){K.t([[6,16],[4,8],[12,11]],B)}
  K.s(20,21,14,13,B,yd?'#5a3e22':ag?ag[2]:dog?'#1a1a22':'#3e2e24',null,.3);if(dog){e(20,22,4,12,WH);e(20,31,9,5,WH)}
  if(yd){for(const [x,y] of [[9,14],[11,20],[29,13],[30,19],[8,26],[31,25]])r(x,y,1.2,4,'#4a3218')}
  if(!dog){for(let x=10;x<31;x+=2.5)r(x,6+(x%5<2?0:1),1.2,5,'#2a1e16')}
  e(20,28,7,5,yd?'#4a3218':dog?'#2a2a32':'#7a6454');r(16,26,2,2,'#1a0a10');r(22,26,2,2,'#1a0a10');
  const ec=dog?'#3a2a1a':'#ff5a3a';if(!blink){e(13.5,18,2.4,2.6,dog?'#f4efe4':'#2a0a08');e(26.5,18,2.4,2.6,dog?'#f4efe4':'#2a0a08');e(14,18.4,1.4,1.8,ec);e(27,18.4,1.4,1.8,ec);r(13.5,17,1,1,'#fff');r(26.5,17,1,1,'#fff')}
  if(!dog){/* tusks out of the corners of his mouth, turned up beside the snout as on his sprite */K.t([[14.5,32.5],[11.5,31.5],[9,23.5]],'#c8bfa8');K.t([[13.5,32],[11.5,30.5],[9.5,24]],'#f4efe4');K.t([[25.5,32.5],[28.5,31.5],[31,23.5]],'#c8bfa8');K.t([[26.5,32],[28.5,30.5],[30.5,24]],'#f4efe4');if(m===2){r(4,34,32,2,'#8a8a92');for(let x=5;x<35;x+=4)r(x,33.5,2,3,'#b8b8c0')}}
  if(dog&&m===1){r(18,32,4,4,'#e86a7a')}if(yd){r(8,40,24,2.4,'#5a3a20');e(20,42,2.4,2.4,'#d8b84a')}if(m===0&&!dog){K.t([[9,14],[17,16],[17,17],[9,15.6]],'#1a0e08');K.t([[23,16],[31,14],[31,15.6],[23,17]],'#1a0e08')}}
 light(g,K,4,4,35,'rgba(255,240,200,.22)');
 frame(g,n);return c}
const AMOODS={hens:['Scratching'],nettle:['Chewing a hat'],soot:['Watching the loft'],pip:['Disapproving','Head on one side','Carrying a note'],mouse:['Curious','With cheese','In the crate'],gristle:['Glaring','Calm','On the chain'],bracken:['Alert','Happy','Waiting'],yarddog:['Guarding'],bell:['Watching'],moss:['Growling'],kidlet:['Butting'],owl:['Watching','Hunting'],hootlet:['Glaring'],moth:['Glowing']};
/* the portrait's frame: Night round the edge and a gold line inside it, top and left, as thick as the grid allows */
function frame(g,n){n=g.canvas.width;const b=Math.max(1,Math.round(SC*1.4)),l=Math.max(1,Math.round(SC*.7));g.fillStyle=NIGHT;g.fillRect(0,0,n,b);g.fillRect(0,n-b,n,b);g.fillRect(0,0,b,n);g.fillRect(n-b,0,b,n);g.fillStyle='#c9a86a';g.fillRect(b,b,n-2*b,l);g.fillRect(b,b,l,n-2*b)}
/* daylight from the top left, a soft spot over the whole portrait (the one smooth thing in it, as before) */
function light(g,K,x,y,rad,col){const u=K.px(1),lg=g.createRadialGradient(x*u,y*u,u/2,x*u,y*u,rad*u);lg.addColorStop(0,col);lg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=lg;g.fillRect(0,0,g.canvas.width,g.canvas.height)}

/* ---------- grass tile for the walking boxes and the yard ---------- */
function grass(w0,h0,seed=1){const [c,g]=cv(w0,h0),w=c.width,h=c.height;g.fillStyle='#5b8a3c';g.fillRect(0,0,w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.sin(x*12.9898+y*78.233+seed)*43758.5453%1;const a=Math.abs(v);if(a<.08){g.fillStyle='#4a7530';g.fillRect(x,y,1,1)}else if(a>.95){g.fillStyle='#78a854';g.fillRect(x,y,1,1)}}
 for(let i=0;i<w*h/90;i++){const x=Math.abs(Math.sin(i*3.1+seed)*w)|0,y=Math.abs(Math.sin(i*7.7+seed*2)*h)|0;g.fillStyle='#3e6a28';g.fillRect(x,y,1,2);g.fillStyle='#86b860';g.fillRect(x+1,y,1,1)}
 return c}

/* Loin's bike, side on: his brother's old red frame, drop bars, a leather saddle, and the crate on the rack */
function bike(o={}){const [c,g]=cv(36,24);const K=kit(g);const {r,e,p}=K;
 /* lines and wheels on the grid's own pixels: a line one unit wide is one pixel, the down tube two */
 const q=SC,line=(x0,y0,x1,y1,col,w=1)=>{const P=w>1?Math.max(1,Math.round(w*q*.7)):1,n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*2*q);const seen=new Set();g.fillStyle=col;for(let i=0;i<=n;i++){const X=Math.round((x0+(x1-x0)*i/n)*q),Y=Math.round((y0+(y1-y0)*i/n)*q),k=X+','+Y;if(seen.has(k))continue;seen.add(k);g.fillRect(X,Y,P,P)}};
 const wheel=(cx,cy)=>{const ringAt=(rad,col)=>{for(let a=0;a<96*q;a++){const t=a/(96*q)*Math.PI*2;g.fillStyle=typeof col==='function'?col(t):col;g.fillRect(Math.round((cx+Math.cos(t)*rad)*q-.5),Math.round((cy+Math.sin(t)*rad)*q-.5),1,1)}};
  /* (Chapter 7) a night rider's: the rims and spokes blacked over with soot, so they never catch the moon (o.dim) */
  const D=o.dim;ringAt(6.5,'#24242e');ringAt(6.5-.7/q,'#24242e');ringAt(5.8,'#3a3a46');ringAt(5,D?(t)=>t>3.6&&t<5.4?'#5a6070':'#3e4250':(t)=>t>3.6&&t<5.4?'#e0e4ec':'#9aa0ac');
  for(let k=0;k<6;k++){const t=k/6*Math.PI+.3;line(cx-Math.cos(t)*4.4,cy-Math.sin(t)*4.4,cx+Math.cos(t)*4.4,cy+Math.sin(t)*4.4,D?'rgba(70,76,90,.5)':'rgba(150,156,168,.55)')}
  r(cx-1,cy-1,2,2,D?'#4a4e5a':'#d8dee8');p(cx-1,cy-1,D?'#5a5e6a':'#ffffff')};
 wheel(7.5,16.5);wheel(28.5,16.5);
 const RED=o.frame||'#9a4a2e',RD=o.dark||'#5e2a1a',RL=o.light||'#c27a58';
 line(17,17.5,7.5,16.5,RD);line(13,8,7.5,16.5,RD); // stays
 line(17,17.5,26,9.5,RED,2);line(17,17.5,13.5,8,RED);line(13,7.5,25.5,6.5,RED);line(13.5,7,25,6,RL); // down, seat, top tubes
 r(25,5,2,5,RED);p(25,5,RL); // head tube
 line(26,10,28.5,16.5,'#5a5e68');line(27,10,29,16,'#8a909c'); // fork
 const BAR=o.dim?'#3e4250':'#c0c6d0';line(25.5,5,25.5,3,o.dim?'#3a3e4a':'#9aa0ac');r(25,3,4,1,BAR);line(29,3,30,5,BAR);line(30,5,29,7,BAR);r(27,7,2,1,BAR);r(28,3,2,1,'#3a2a22'); // stem and drops with tape
 line(13,7.5,12,5,'#b8bcc8');r(9,4,6,1.6,'#6a4024');r(9,4,6,.6,'#9a6a40');r(14,5,1,1,'#4a2a18'); // seatpost and saddle
 for(let a=0;a<30*q;a++){const t=a/(30*q)*Math.PI*2;g.fillStyle='#8a909c';g.fillRect(Math.round((17+Math.cos(t)*2.3)*q-.5),Math.round((17.5+Math.sin(t)*2.3)*q-.5),1,1)}r(16,16.5,2,2,'#d8dee8');
 line(17,15.2,7.5,15,'#3a3a46');line(17,19.8,7.5,18,'#3a3a46'); // chain
 line(17,17.5,19,21,'#c0c6d0');r(18,21,3,1,'#2a2a34'); // crank and pedal
 line(4,9,13,8.5,'#6a6e78');line(5,9,7,15.5,'#6a6e78'); // rack
 // the crate: wooden slats, rope, and a mouse's ears over the edge
 if(o.crate!==false){r(1,2,12,7,'#a87a4a');r(1,2,12,1,'#d0a26a');r(1,5,12,.8,'#7a5430');r(1,8,12,1,'#7a5430');r(1,2,1,7,'#c89a6a');r(12,2,1,7,'#6a4628');r(6.5,2,1,7,'#8a6038');
 line(1,3,12,8,'rgba(232,210,160,.9)');
  // Marjoram's packet under her, from Fair night on: its edge of dark green oilcloth over the crate's front rim, under
  // her chin, where the rider's back doesn't cover it, with its turn of string
  if(o.packet){r(1.2,3.4,6.2,1.8,'#3e5a48');r(1.2,3.4,6.2,.5,'#6a8a6e');r(5,3.4,.6,1.8,'#d8c8a0')}
  // the mouse at the crate's back corner, behind the saddle, where Loin's back doesn't cover her: her round ears, and
  // her head over the edge, looking back down the road, with an eye and a pink nose, against the dark inside of the crate
  r(1,1.6,4.6,1.6,'#4a3020');r(.8,0,2,2,'#b08a6a');r(1.3,.5,1,1.1,'#e8b0a8');r(3.4,0,2,2,'#b08a6a');r(3.9,.5,1,1.1,'#e8b0a8');
  e(3,2.6,2.6,1.6,'#b08a6a');r(1.4,3.6,3.4,.5,'#8a6a4a');p(1.8,2.1,NIGHT);p(.4,2.7,'#e8b0a8');}
 outline(c);return c}
/* Old Coyle's tricycle, side on, built in his twenties: a big front wheel, two pram wheels behind (the far one showing past
   the near one), a step-through frame in bridge green with brass bits, upright bars swept back with a bell, a saddle on
   coil springs, and a wicker pigeon basket over the back axle. The cranks and saddle sit where the bike's do, so a rider
   pedals it the same way. 36 x 24 units. `bits` leaves the front wheel off (the trike in bits after the Fair). */
function trike(o={}){const [c,g]=cv(36,24);const K=kit(g);const {r,p,e}=K;
 const q=SC,line=(x0,y0,x1,y1,col,w=1)=>{const P=w>1?Math.max(1,Math.round(w*q*.7)):1,n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*2*q);const seen=new Set();g.fillStyle=col;for(let i=0;i<=n;i++){const X=Math.round((x0+(x1-x0)*i/n)*q),Y=Math.round((y0+(y1-y0)*i/n)*q),k=X+','+Y;if(seen.has(k))continue;seen.add(k);g.fillRect(X,Y,P,P)}};
 const ring=(cx,cy,rad,col)=>{for(let a=0;a<96*q;a++){const t=a/(96*q)*Math.PI*2;g.fillStyle=typeof col==='function'?col(t):col;g.fillRect(Math.round((cx+Math.cos(t)*rad)*q-.5),Math.round((cy+Math.sin(t)*rad)*q-.5),1,1)}};
 const GR='#2e6a3a',GD='#1a4022',GL='#5a9a64',BR='#c8a040',BRD='#8a6a2a';
 // the pram wheels: thin white rims on solid rubber, many fine spokes; the far one first, darker
 const pram=(cx,cy,rad,far)=>{ring(cx,cy,rad,'#24242e');ring(cx,cy,rad-.7/q,'#24242e');if(far){ring(cx,cy,rad-.9,'#3a3a46');r(cx-.6,cy-.6,1.2,1.2,'#5a5e68');return}ring(cx,cy,rad-.9,'#d8dee8');
  for(let k=0;k<4;k++){const t=k/4*Math.PI+.4;line(cx-Math.cos(t)*(rad-1.2),cy-Math.sin(t)*(rad-1.2),cx+Math.cos(t)*(rad-1.2),cy+Math.sin(t)*(rad-1.2),'#9aa0ac')}
  r(cx-.8,cy-.8,1.6,1.6,BR)};
 pram(4.4,17.6,4.4,true);
 // the wicker basket over the back axle, for pigeons, with its lid
 r(1,8.4,10.5,5.6,'#b08a50');r(1,8.4,10.5,1.2,'#d0aa6a');for(let y=10;y<14;y+=1.4)for(let x=1.6;x<11;x+=1.6)p(x+((y*10|0)%2?.7:0),y,'#8a6a3a');r(1,13.4,10.5,.6,'#7a5a30');r(5.8,7.6,1.4,1,BRD);
 pram(9,18.6,4.4,false);
 // the back axle on leaf springs, and the stays to it
 r(2.4,18,9,1,'#5a5e68');line(3,16,10,16,'#8a909c');line(3.4,15.4,9.6,15.4,'#6a6e78');
 line(17,17.5,9,18.6,GD);line(13,8,9,15.6,GD);
 // the step-through frame: a long curved backbone from the head tube down to the cranks, and the seat tube
 line(25.5,7,21,13,GR,2);line(21,13,17,17.5,GR,2);line(25.2,6.4,20.4,12.2,GL);line(17,17.5,13.5,8,GR);
 r(25,4.6,2,5.4,GR);p(25,4.6,GL);r(25,7,2,.7,BR); // head tube with a brass band
 // the front wheel, big, on a straight fork, with a mudguard and a brass lamp
 if(!o.bits){ring(28.5,16.5,6.6,'#24242e');ring(28.5,16.5,6.6-.7/q,'#24242e');ring(28.5,16.5,5.8,'#3a3a46');ring(28.5,16.5,5,(t)=>t>3.6&&t<5.4?'#e0e4ec':'#9aa0ac');
  for(let k=0;k<6;k++){const t=k/6*Math.PI+.3;line(28.5-Math.cos(t)*4.4,16.5-Math.sin(t)*4.4,28.5+Math.cos(t)*4.4,16.5+Math.sin(t)*4.4,'rgba(150,156,168,.55)')}
  r(27.5,15.5,2,2,BR);for(let a=0;a<40*q;a++){const t=Math.PI*1.05+a/(40*q)*Math.PI*.75;g.fillStyle=GR;g.fillRect(Math.round((28.5+Math.cos(t)*7.4)*q-.5),Math.round((16.5+Math.sin(t)*7.4)*q-.5),1,1)}}
 line(26,10,28.5,16.5,'#5a5e68');line(27,10,29,16,'#8a909c');e(28,7.4,1.2,1.1,BR);p(28.6,7.2,'#fff4c0');
 // upright bars swept back, grips, and the bell
 line(25.6,4.6,25.6,1.6,'#9aa0ac');line(25.6,1.6,22.4,1,'#c0c6d0');line(25.6,1.8,23,1.6,'#9aa0ac');r(21,.4,2.2,1.4,'#5a3a24');e(26.8,1.4,1,.9,BR);p(26.6,1,'#f4e090');
 // the saddle on its springs
 line(13.5,8,13,6.2,'#b8bcc8');r(9.4,3.8,6.4,1.8,'#6a4024');r(9.4,3.8,6.4,.6,'#9a6a40');for(const x of [10.4,14])for(let y=5.8;y<7.4;y+=.8)r(x,y,1.2,.5,'#9aa0ac');
 // cranks and the chain back to the pram axle
 for(let a=0;a<30*q;a++){const t=a/(30*q)*Math.PI*2;g.fillStyle=BRD;g.fillRect(Math.round((17+Math.cos(t)*2.3)*q-.5),Math.round((17.5+Math.sin(t)*2.3)*q-.5),1,1)}r(16,16.5,2,2,BR);
 line(17,15.2,9,16.8,'#3a3a46');line(17,19.8,9,20.2,'#3a3a46');line(17,17.5,19,21,'#c0c6d0');r(18,21,3,1,'#2a2a34');
 outline(c);return c}
export { NIGHT, C, ANIMALS, NPCS, STAGES, MOODS, AMOODS, sprite, animal, portrait, animalPortrait, bike, trike, grass, outline, kit, cv, shade, withGrid }
