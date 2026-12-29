/* ---------- Apple look of the app on phones and tablets ---------- */
if(IOS){
const root=document.documentElement;
const APP_BOX=document.querySelector('.app'),shortQuery=matchMedia('(min-width:640px) and (max-height:500px) and (orientation:landscape)'),wideQuery=matchMedia('(min-width:901px),'+shortQuery.media),wide=()=>wideQuery.matches; // short: an iPhone held sideways
const icon=i=>{const n=ICONS[i]??i;return`<svg viewBox="0 0 24 24" aria-hidden="true">${n?`<use href="icons/${n}.svg#i"/>`:''}</svg>`};
const ICONS={all:'parts',build:'builds',group:'folder',none:''}; // where the file in icons/ has another name

/* Where we are. Phone: tabs, "place" covers settings and trash. iPad: "pick" is the choice in the sidebar. */
let lockedAt=null,place=null,pick={type:'all'},selected=null,lastBuild='',lastParts=view==='brand'?'brand':'group';const scrolled={};
const FILTERS={build:p=>p.build===pick.value,group:p=>p.group===pick.value};
const tabNow=()=>place||(view==='build'||view==='tools'?view:'parts');
// Trial (see build.py): the app uses the whole display, and the page never scrolls. Only .app does, and the bar lies beside it, not in it:
// a finger on its buttons does not stop the list, and a sheet can open while the list is still running.
const FULL=root.classList.contains('full'),boxed=()=>FULL||wide(),pageY=()=>boxed()?APP_BOX.scrollTop:scrollY;
if(FULL)APP_BOX.after($('navbar'),$('tabs')); // also above the pages that slide over the list
let ran=0;APP_BOX.addEventListener('scroll',()=>{ran=performance.now()},{passive:true});
function toY(y){
  if(!boxed())return scrollTo(0,y);
  if(FULL&&performance.now()-ran<150){ // still running from the page before: it has to stop, or it would go on in the new one
    APP_BOX.style.overflowY='hidden';requestAnimationFrame(()=>requestAnimationFrame(()=>{APP_BOX.style.overflowY='';APP_BOX.scrollTop=y}));
  }
  APP_BOX.scrollTop=y;
}
const trash=()=>[...data.trash||[],...data.trashBuilds||[]]; // parts and builds
const isBuild=x=>!('part'in x);
// Phone: "Builds" lists the builds, a tap opens one. The trash and an open build are one level deeper and have a back button.
// A tap on a part opens its page, from a build that is the second level. On a wide screen the part is shown beside the list instead.
let listY=0,part=null,partY=0,paused=null; // part: id of the open one, paused: the search it was found with
function setPart(id){
  if(id&&!part){paused=searchedAt;searchedAt=null}else if(!id&&part){searchedAt=paused;paused=null}
  part=id;root.classList.toggle('searching',searchedAt!==null);
}
const openPart=id=>{partY=pageY();$('search').blur();slide(true,()=>{setPart(id);render();toY(0);titleState();moved()})};
const inBuild=()=>!wide()&&!place&&view==='build'&&pick.type==='build';
const depth=()=>wide()?0:(place==='trash'||inBuild())+!!part,deep=()=>depth()>0;
const pickBuild=n=>{lastBuild=n;pick={type:'build',value:n};scopeFilter=FILTERS.build;clearFilters()};
const openBuild=n=>{listY=pageY();slide(true,()=>{pickBuild(n);render();toY(0);titleState();moved()})};
const goBack=()=>{if(part)setPart(null);else if(place==='trash')place='settings';else{pick={type:'all'};scopeFilter=null;clearFilters()}};
const backY=()=>part?partY:inBuild()?listY:0;
const back=()=>{const y=backY();slide(false,()=>{goBack();render();toY(y);titleState();moved()})};
function go(to){
  pick=to;place=to.type==='settings'||to.type==='trash'?to.type:null;
  if(!place)setView(to.type==='tools'||to.type==='group'&&TOOL_GROUPS.includes(to.value)?'tools':lastParts);
  scopeFilter=FILTERS[to.type]||null;clearFilters();
}
if(wide())go({type:view==='tools'?'tools':'all'});
// Turning the device keeps the place, the search and the filters
wideQuery.addEventListener('change',()=>{
  if(part){selected=part;setPart(null)}
  const tab=tabNow(),was=pick.type;sheet(false);lock();
  if(wide()){
    pick=tab==='build'?data?.builds.some(b=>b.name===lastBuild)?{type:'build',value:lastBuild}:{type:'all'}:{type:tab==='parts'?'all':tab};
    if(tab==='build')setView(lastParts);
  }else if(was==='build'){lastBuild=pick.value;setView('build')}else pick={type:'all'};
  scopeFilter=FILTERS[pick.type]||null;if(searchedAt!==null)searchedAt=pageNow();if(data)render();scrollTo(0,0);APP_BOX.scrollTop=0;ran=0;
});

// No zooming with two fingers: iOS does not listen to the viewport alone in every case, so its own gesture is stopped, too
document.querySelector('meta[name=viewport]').content+=',maximum-scale=1,user-scalable=no';
for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false,capture:true});
// The sheets for photos
document.body.insertAdjacentHTML('beforeend',`<dialog id="photoSheet" aria-labelledby="photoTitle"><div class="in">
  <div class="sheetBar"><span class="thumb" id="photoNow" aria-hidden="true"></span><h2 id="photoTitle" tabindex="-1" autofocus>Edit photo</h2><button type="button" class="round" data-p="close" aria-label="Close">${icon('close')}</button></div>
  <div class="menuList">${[['take','camera','Take photo'],['choose','photo','Choose photo'],['web','globe','Search web'],['remove','trash','Remove photo']].map(([a,i,t])=>`<button type="button" data-p="${a}">${icon(i)}<span>${t}</span></button>`).join('')}</div>
  <p id="photoError" role="alert" hidden>This image can’t be read. Please use a JPG or PNG.</p>
  <input type="file" id="photoCamera" accept="image/*" capture="environment" hidden><input type="file" id="photoPick" accept="image/*" hidden></div></dialog>
<dialog id="webDialog" aria-label="Search web"><div class="in">
  <form id="webForm" class="sheetBar" action="#"><input class="search" id="w-search" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search images" aria-label="Search images"><button type="button" class="round" id="webClose" aria-label="Close" autofocus>${icon('close')}</button></form>
  <p id="webText" role="status" hidden></p><div id="webList"></div>
  <div id="webMore"><a class="button" id="webGoogle" target="_blank" rel="noopener noreferrer">Search on Google</a><button type="button" class="button" id="webPaste">Paste copied photo</button><div id="webField" contenteditable="true" inputmode="none" role="textbox" aria-label="Hold here and choose Paste" data-hint="Hold here and choose “Paste”"></div></div></div></dialog>`);
// The cross that empties a search field, the keyboard stays
for(const id of['search','b-search','w-search']){
  const i=$(id),box=document.createElement('div');box.className='searchBox';i.before(box);
  box.innerHTML=`<button type="button" class="clear" aria-label="Clear text">${icon('clear')}</button>`;box.prepend(i);
  const b=box.lastElementChild;b.onmousedown=e=>e.preventDefault();
  b.onclick=()=>{i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));i.focus({preventScroll:true})};
}
const searchBox=$('search').parentElement;searchBox.id='searchBox';
searchBox.insertAdjacentHTML('afterbegin','<span class="pane" aria-hidden="true"><i></i><i></i></span>'); // what is seen of the field: grey, and glass while searching. It lies behind the text, so it can change its width without moving it.
$('filter').before(searchBox); // the search stays visible, the filters move into a sheet
$('search').hidden=true;
// Searching: the field glides to the top and turns to glass, beside it comes a cross that ends the search
searchBox.insertAdjacentHTML('beforeend',`<button type="button" class="round" id="searchEnd" aria-label="End search">${icon('close')}</button>`);
const GLIDE='cubic-bezier(.24,.95,.32,1)'; // the curve of a change of pages in a form that iOS runs beside the page
let searchedAt=null; // the page that is being searched
const pageNow=()=>[tabNow(),pick.type,pick.value].join('|');
function searching(on,move=true){
  if(on===(searchedAt!==null))return;
  const still=[...document.querySelectorAll('.app .top'),...$('columns').children],y=e=>e.getBoundingClientRect().top,i=$('search'),t=$('largeTitle'),pane=searchBox.querySelector('.pane'),[grey,glass]=pane.children,clear=searchBox.querySelector('.clear');
  const top=()=>toY(0);if(!on)top();
  const was=[y(searchBox),i.offsetWidth,...still.map(y)],box=searchBox.getBoundingClientRect().left;
  searchedAt=on?pageNow():null;root.classList.toggle('searching',on);top();
  if(!move||calm.matches)return;
  // Only moving and fading, never sizes: that stays smooth while iOS is busy with the keyboard. Everything is measured first, then started together.
  const now=[y(searchBox),i.offsetWidth,...still.map(y)],side=box-searchBox.getBoundingClientRect().left,run=(e,...frames)=>e.animate(frames,{duration:480,easing:GLIDE});
  still.forEach((e,k)=>{const d=was[k+2]-now[k+2];if(d&&Math.min(was[k+2],now[k+2])<innerHeight)run(e,{transform:`translateY(${d}px)`},{transform:'translateY(0px)'})});
  run(searchBox,{transform:`translate(${side}px,${was[0]-now[0]}px)`},{transform:'translate(0px,0px)'});
  run(pane,{transform:`scaleX(${was[1]/now[1]})`},{transform:'scaleX(1)'});
  run(clear,{transform:`translateX(${was[1]-now[1]}px)`},{transform:'translateX(0px)'});
  run(grey,{opacity:on?1:0},{opacity:on?0:1});run(glass,{opacity:on?0:1},{opacity:on?1:0});
  const away={opacity:0,transform:'translateX(64px)',visibility:'visible'},here={opacity:1,transform:'translateX(0px)',visibility:'visible'};
  run($('searchEnd'),on?away:here,on?here:away);
  const gone={opacity:0,transform:'translateY(-28px)',visibility:'visible'},there={opacity:1,transform:'translateY(0px)',visibility:'visible'};
  run(t,...on?[there,{...gone,offset:.25},gone]:[gone,{...gone,offset:.2},there]);
}
$('search').addEventListener('focus',()=>searching(true));
$('searchEnd').onclick=()=>{
  const i=$('search');i.blur();if(i.value){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))}
  searching(false);
};
$('importTitle').textContent='Excel'; // leaves room for the import button
$('file').insertAdjacentHTML('beforebegin','<div id="trashRow"><button id="openTrash">Trash<span></span></button></div>');

$('file').insertAdjacentHTML('beforeend','<p id="build">Version %%BUILD%%</p>');

// Next to the list, not inside it: Safari on the iPhone cuts off fixed elements at the edge of a scrolling box
APP_BOX.insertAdjacentHTML('afterend','<div id="sideShade"></div>');APP_BOX.after($('nav'),$('detail'),$('filter'),$('shade'));
$('sideShade').onclick=()=>showSide(false);

for(const[v,i]of[['group','group'],['brand','tag']])$('views').querySelector(`[data-v=${v}]`).insertAdjacentHTML('afterbegin',icon(i));
/* Rows as in Mail: picture, name, model and a grey line with the rest */
const GROUP_ICONS={'Frame':'frame','Drivetrain':'drivetrain','Wheels':'wheels','Brakes':'brakes','Cockpit and seat':'cockpit','Accessories':'box'};
// The list shows small copies of the photos. They are made once, one after the other, and the icon is there until then.
const thumbs=new Map;let thumbJob=Promise.resolve();
const makeThumb=p=>new Promise(done=>{
  const img=new Image;img.onerror=()=>done();
  img.onload=()=>{
    const n=144,c=document.createElement('canvas'),g=c.getContext('2d'),k=Math.max(n/img.width,n/img.height),w=img.width*k,h=img.height*k;c.width=c.height=n;
    g.fillStyle='#fff';g.fillRect(0,0,n,n);g.drawImage(img,(n-w)/2,(n-h)/2,w,h);
    const t=thumbs.get(p.id);if(t?.photo===p.photo){t.src=c.toDataURL('image/jpeg',.85);for(const e of $('columns').querySelectorAll('.thumb'))if(e.dataset.of===p.id){e.classList.add('photo');e.innerHTML=`<img src="${t.src}" alt="">`}}
    done()};
  img.src=p.photo});
function thumb(p,sign=GROUP_ICONS[p.group]||'tools'){
  let t=p.photo?thumbs.get(p.id):null;
  if(p.photo&&t?.photo!==p.photo){thumbs.set(p.id,t={photo:p.photo});thumbJob=thumbJob.then(()=>makeThumb(p))}
  return`<span class="thumb${t?.src?' photo':''}" data-of="${esc(p.id)}" aria-hidden="true">${t?.src?`<img src="${t.src}" alt="">`:icon(sign)}</span>`;
}
const deletedOn=p=>p.trashedAt&&'Deleted '+new Date(p.trashedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
// The third line of a row. The NJS stamp stands behind the year and before the notes, which can be long and are cut off at the end.
const infoOf=(p,attr)=>{
  const head=[attr==='data-trash'&&deletedOn(p),view==='brand'&&p.group,!isTool(p)&&view!=='build'&&pick.type!=='build'&&(p.build||'Not installed'),p.condition,p.year].filter(Boolean).join(' · '),stamp=head?badge(p):badge(p).replace('&nbsp;','').replace('"njs"','"njs first"');
  return esc(head)+stamp+(p.notes?(head||stamp?' · ':'')+esc(p.notes):'');
};
const rowOf=(p,attr)=>`<button class="row" ${attr}="${esc(p.id)}"><span>${esc(p.part)}</span><span>${esc(name(p)||'–')}</span><span>${infoOf(p,attr)}</span><span>${p.price==null?'':money(p.price)}</span>${thumb(p)}</button>`;
rowHtml=p=>p?rowOf(p,'data-id'):`<span class="thumb" aria-hidden="true">${icon('add')}</span>`;
// The list of the builds. The picture is its own, otherwise the one of the frame. The search finds a build by its name, its notes and its parts.
function buildRows(){
  const w=f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return data.builds.map(b=>({b,parts:data.parts.filter(p=>p.build===b.name&&!isTool(p))}))
    .filter(({b,parts})=>{const t=[b.name,b.notes,...parts.map(p=>p.part+' '+name(p))].join(' ').toLowerCase();return w.every(x=>t.includes(x))});
}
const buildRow=({b,parts})=>`<button class="row" data-open="${esc(b.name)}"><span>${esc(b.name)}</span><span>${parts.length?plural(parts.length):'No parts yet'}</span><span>${esc(b.notes)}</span><span>${parts.length?money(sum(parts,'price')):''}</span>${thumb(b.photo?{id:'build '+b.name,photo:b.photo}:parts.find(p=>p.part==='Frame'&&p.photo)||{id:''},'build')}</button>`;
const trashedBuildRow=b=>`<button class="row" data-trash="${esc(b.id)}"><span>${esc(b.name)}</span><span>Build</span><span>${esc([deletedOn(b),b.parts.length&&plural(b.parts.length),b.notes].filter(Boolean).join(' · '))}</span><span></span>${thumb({id:b.id,photo:b.photo},'build')}</button>`;
const empty=(i,title,text,button='')=>`<div class="emptyState">${icon(i)}<h2>${title}</h2><p>${text}</p>${button}</div>`;
function emptyState(){
  if(Object.values(f).some(v=>v.length))return empty('search','No results','Check the spelling or remove some filters.','<button class="button" data-do="clear">Clear filters</button>');
  if(pick.type==='build')return empty('build','No parts in this build','Choose the parts that belong to it.','<button class="button" data-do="edit">Choose parts</button>');
  return view==='tools'?empty('tools','No tools yet','Add your first tool, or import a list in the settings.','<button class="button" data-do="add">Add tool</button>')
    :empty('all','No parts yet','Add your first part, or import a list in the settings.','<button class="button" data-do="add">Add part</button>');
}
// iOS copies the colour of its status bar from whatever lies on top at the middle of the upper edge, but it looks again only when a fixed
// strip comes or goes, not when a colour changes. So a strip of its own lies above the navigation bar, and every new colour gets a fresh one:
// at once, and again when all movement is over, in case iOS looked too early. Behind an open sheet everything is darker, the status bar too:
// there the strip is a popover, because only that lies above the shade of a dialog.
// iOS gives such a page the whole height only if it is as long as the display. A shorter one ends above the lower edge, and the tab bar with it.
// Only when the app fills the display, not in a window of an iPad. The sizes of the screen don't turn with the device.
if(FULL&&navigator.standalone){
  const fill=()=>root.style.setProperty('--page',innerWidth===screen.width&&matchMedia('(orientation:portrait)').matches?screen.height+'px':'100%');
  fill();addEventListener('resize',fill);
}
let barColour='',barTimer;
const sheets=()=>document.querySelectorAll('dialog[open],aside.open').length;
const shaded=()=>getComputedStyle(document.body).backgroundColor.replace(/\d+/g,n=>Math.round(n*.68**sheets())); // .68: see dialog::backdrop
function freshStrip(){
  $('statusStrip')?.remove();document.body.offsetHeight;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $('statusStrip')?.remove();const e=document.createElement('div');e.id='statusStrip';e.setAttribute('aria-hidden','true');
    e.style.backgroundColor=shaded();if(sheets())e.popover='manual';document.body.append(e);if(e.popover)e.showPopover();
  }));
}
function statusBar(){
  const c=shaded();document.querySelector('meta[name=theme-color]').content=c;if(FULL||c===barColour)return;
  barColour=c;freshStrip();clearTimeout(barTimer);barTimer=setTimeout(freshStrip,600);
}
new MutationObserver(statusBar).observe(root,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',statusBar);
onRender=()=>{
  if(part&&!data.parts.some(p=>p.id===part))setPart(null);
  if(inBuild()&&!data.builds.some(b=>b.name===pick.value)){data.builds.some(b=>b.name===lastBuild)?pickBuild(lastBuild):goBack();return render()} // renamed or dissolved
  if(wide()&&!place&&view==='build'){go(data.builds.some(b=>b.name===lastBuild)?{type:'build',value:lastBuild}:{type:'all'});return render()}
  if(pick.type==='build'&&!data.builds.some(b=>b.name===pick.value)||pick.type==='group'&&!data.parts.some(FILTERS.group)){go({type:'all'});return render()}
  if(!part&&searchedAt!==null&&searchedAt!==pageNow()){searching(false,false);$('search').blur();if(f.q){f.q=$('search').value='';return render()}} // another page ends the search
  const tab=tabNow(),shown=scope().filter(p=>matches(p));if(tab==='parts'&&!scopeFilter)lastParts=view;
  const list=tab==='build'&&!inBuild(),builds=list?buildRows():[];
  root.dataset.tab=tab;root.dataset.pick=pick.type;root.classList.toggle('deep',deep());root.classList.toggle('partPage',!!part);root.classList.toggle('buildList',list);$('search').hidden=false;
  $('search').placeholder=list?'Search builds':view==='tools'?'Search tools':'Search parts';
  const title={build:pick.value,group:pick.value}[pick.type]||{parts:'Parts',build:'Builds',tools:'Tools',settings:'Settings',trash:'Trash'}[tab];
  const one=part&&data.parts.find(p=>p.id===part);$('titleText').textContent=title;$('smallTitle').textContent=one?one.part:title;
  $('subtitle').textContent=tab==='settings'?'':tab==='trash'?plural(trash().length,'item'):list?plural(builds.length,'build')+(builds.length?' · '+money(sum(builds.flatMap(x=>x.parts),'price')):''):$('count').textContent+(shown.length?' · '+money(sum(shown,'price')):'');
  $('editBtn').hidden=!!part||!!place||pick.type!=='build';$('dropBtn').hidden=!part;$('addBtn').hidden=!!part||pick.type==='build'; // a new build: the + beside "Builds" in the sidebar, or the list of the builds
  $('titleNote').textContent=pick.type==='build'?data.builds.find(b=>b.name===pick.value).notes:'';
  for(const b of $('tabs').children)b.dataset.tab===(tab==='trash'?'settings':tab)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  $('addBtn').setAttribute('aria-label',{tools:'Add tool',build:'Add build'}[tab]||'Add part');
  const {q,...rest}=f;$('filterBtn').classList.toggle('on',Object.values(rest).some(v=>v.length));
  $('openTrash').lastElementChild.textContent=trash().length||'';
  $('emptyBtn').hidden=!trash().length;
  openRow=null;
  if(one)$('columns').innerHTML=`<article class="partInfo">${partInfo(one)}</article>`;
  else if(tab==='trash')$('columns').innerHTML=trash().length?`<section><div class="groupTitle"><h2></h2><span></span></div><div class="row title"></div>${[...trash()].sort((a,b)=>str(b.trashedAt).localeCompare(str(a.trashedAt))).map(p=>isBuild(p)?trashedBuildRow(p):rowOf(p,'data-trash')).join('')}</section>`:empty('trash','The trash is empty','Deleted parts and builds stay here until you empty it.');
  else if(list)$('columns').innerHTML=builds.length?`<section><div class="row title"></div>${builds.map(buildRow).join('')}</section>`
    :data.builds.length?empty('search','No results','Check the spelling.','<button class="button" data-do="clear">Clear search</button>'):empty('build','No builds yet','A build is a bike made of your parts.','<button class="button" data-do="add">Add build</button>');
  else if(inBuild())$('columns').innerHTML=shown.length?`<section><div class="row title"></div>${shown.sort(SORT[sort]).map(p=>rowOf(p,'data-id')).join('')}</section>`:emptyState();
  else if(!$('columns').querySelector('section'))$('columns').innerHTML=emptyState();
  $('tabs').style.setProperty('--tab',['build','parts','tools','settings'].indexOf(tab==='trash'?'settings':tab));
  sidebar();detail();animate(tab);statusBar();titleState();
};

/* ---------- Motion: short, only when something really changes, and never with "Reduce Motion" ---------- */
const calm=matchMedia('(prefers-reduced-motion:reduce)'),EASE='cubic-bezier(.32,.72,0,1)';
const play=(e,from,ms=320,easing=EASE)=>{if(e&&!calm.matches)e.animate([from,{}],{duration:ms,easing})};
let before=null;
function animate(tab){
  const page=[tab,pick.type,pick.value,part].join('|'),old=before,rows=new Map;
  const content=JSON.stringify([data.parts.map(p=>[p.id,p.part,p.group,p.brand,p.build,p.price]),trash().map(p=>p.id),data.builds.map(b=>b.name)]);
  const scroll=boxed()?APP_BOX.scrollTop:lockedAt??scrollY;
  for(const e of $('columns').querySelectorAll('.row[data-id],.row[data-trash],.row[data-open],.groupTitle'))rows.set(e.dataset.id||e.dataset.trash||e.dataset.open&&'build '+e.dataset.open||'#'+e.firstElementChild.textContent,[e,e.getBoundingClientRect().top+scroll]);
  before={page,view,content,rows,width:innerWidth,tab,deep:depth()};
  const fresh=[...$('columns').children]; // never animate #columns itself: Chromium would lose the place where its rows can be tapped
  if(!old||old.width!==innerWidth)return;
  if(old.page!==page){ // another page: the trash and a build slide in from the side. Between tabs the title stands still, only the content fades in.
    const from=before.deep>old.deep?{opacity:0,transform:'translateX(48px)'}:old.deep>before.deep&&tab===(old.tab==='trash'?'settings':old.tab)?{opacity:0,transform:'translateX(-48px)'}:null;
    for(const id of[...from?['largeTitle','searchBox']:[],'columns','theme','trashRow','file'])for(const e of id==='columns'?fresh:[$(id)])play(e,from||{opacity:0},from?280:260,SOFT);
  }else if(old.view!==view)for(const e of fresh)play(e,{opacity:0},220);
  else if(old.content!==content)for(const[id,[e,y]]of rows){ // rows glide to their new place
    const was=old.rows.get(id)?.[1],near=v=>v>scroll-200&&v<scroll+innerHeight+200;
    if(was===undefined){if(near(y))play(e,{opacity:0,transform:'scale(.94)'})}
    else if(Math.abs(was-y)>1&&(near(was)||near(y)))play(e,{transform:`translateY(${was-y}px)`},360);
  }
}

/* From page to page as in Mail: the new page comes in from the right over the old one, which moves along more slowly and gets a little darker.
   The bar stays where it is, only its buttons fade over. Both pages are copies, so the real one is in place at once and can already be tapped. */
const SOFT=CSS.supports('transition-timing-function','linear(0,1)')?'linear(0,.151,.3,.433,.551,.646,.726,.79,.838,.877,.908,.931,.946,.959,.969,.977,.982,.987,.99,.992,.995,.996,.997,.998,.999,1)':'cubic-bezier(.2,.8,.2,1)',SLIDE=430; // measured in Mail
let endSlide=null; // ends the change of pages that is under way
function pageCopy(){
  const copy=document.createElement('div'),now=getComputedStyle(root);copy.className='pageCopy'+(root.classList.contains('moved')?' moved':'');copy.setAttribute('aria-hidden','true');
  for(const k of['--bg','--fill'])copy.style.setProperty(k,now.getPropertyValue(k));
  for(const e of[$('largeTitle'),searchBox,...document.querySelectorAll('.app .top'),$('theme'),$('trashRow'),$('file'),$('columns'),$('topEdge'),$('navbar')]){
    const r=e.getBoundingClientRect(),bar=e.id==='navbar',c=e.cloneNode(!bar);if(!r.height)continue;
    const from=[e,...bar?[]:e.querySelectorAll('*')],to=[c,...c.querySelectorAll('*')],far=new Map;
    from.forEach((f,i)=>{
      if(f.closest('svg')&&f.tagName!=='svg')return;
      const row=f.closest('.row');if(row&&!far.has(row)){const q=row.getBoundingClientRect();far.set(row,(q.bottom<0||q.top>innerHeight)&&q.height)}
      if(row&&far.get(row)){if(f===row){to[i].replaceChildren();Object.assign(to[i].style,{height:far.get(row)+'px',padding:0,visibility:'hidden'})}return} // out of sight: only its room
      const s=getComputedStyle(f);for(const k of['display','opacity','visibility','padding','backgroundColor','color',...e===searchBox?['width']:[]])to[i].style[k]=s[k];
      if(f.tagName==='IMG')to[i].decoding='sync';
    });
    Object.assign(c.style,{position:'absolute',top:r.top+'px',left:r.left+'px',width:r.width+'px',margin:0,zIndex:getComputedStyle(e).zIndex});
    const near=document.createElement('div');near.className=e.parentElement.matches('.links')?'links':'';near.style.display='contents';near.append(c);copy.append(near); // some styles ask for the box around it
  }
  return copy;
}
const barParts=()=>new Map([...$('navbar').children].flatMap(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.01&&r.width&&(e.id!=='smallTitle'||e.textContent)?[[e,{r,text:e.textContent,display:s.display}]]:[]}));
// Changes the page. at(p) shows how far the upper page is moved to the right, from 0 to 1 (with 60px for its shadow), glide moves it there.
function stage(change,forward){
  endSlide?.();root.classList.add('sliding','still');
  const old=pageCopy(),parts=barParts(),clones=new Map([...parts].map(([e,p])=>{const c=e.cloneNode(true);Object.assign(c.style,{display:p.display,position:'absolute',margin:0,left:p.r.left+'px',top:p.r.top+'px',width:p.r.width+'px',height:p.r.height+'px'});return[e,c]}));
  before=null;change();
  const fresh=pageCopy(),now=barParts(),dim=document.createElement('div'),bar=document.createElement('div');dim.className='pageDim';bar.id='navbar';bar.className='oldBar phone';bar.setAttribute('aria-hidden','true');
  const same=e=>parts.has(e)&&now.has(e)&&parts.get(e).text===now.get(e).text&&Math.abs(parts.get(e).r.left-now.get(e).r.left)<2;
  const goes=[...clones].filter(([e])=>!same(e)).map(([,c])=>c),comes=[...now.keys()].filter(e=>!same(e));bar.append(...goes);
  const over=forward?fresh:old,under=forward?old:fresh,ofOver=forward?comes:goes,ofUnder=forward?goes:comes;over.classList.add('over');
  document.body.append(under,dim,over,bar);
  const all=[[[over],p=>({transform:`translateX(calc(${p*100}% + ${p*60}px))`})],[[under],p=>({transform:`translateX(${(p-1)*30}%)`})],[[dim],p=>({opacity:1-p})],
    [ofOver,p=>({opacity:1-p,filter:`blur(${8*p}px)`})],[ofUnder,p=>({opacity:p,filter:`blur(${8-8*p}px)`})]];
  const running=[];let timer=0,after=null;
  const end=endSlide=()=>{
    if(endSlide!==end)return;endSlide=null;clearTimeout(timer);
    try{after?.()}
    finally{for(const a of running)a.cancel();for(const e of comes)e.style.opacity=e.style.filter='';for(const e of[old,fresh,dim,bar])e.remove();root.classList.remove('sliding');setTimeout(()=>{if(!endSlide)root.classList.remove('still')},60)}
  };
  return{
    at(p){for(const[l,css]of all)for(const e of l)Object.assign(e.style,css(p))},
    glide(from,to,then){after=then;for(const[l,css]of all)for(const e of l)running.push(e.animate([css(from),css(to)],{duration:SLIDE,easing:SOFT,fill:'both'}));timer=setTimeout(end,calm.matches?0:SLIDE)}
  };
}
function slide(forward,change){if(wide()||calm.matches)return change();stage(change,forward).glide(forward?1:0,forward?0:1)}
// Whoever scrolls already wants to see the real page
document.addEventListener('touchmove',()=>{if(!pulling)endSlide?.()},{passive:true,capture:true});

/* ---------- iPad: sidebar and detail ---------- */
function sidebar(){
  const parts=data.parts.filter(p=>!isTool(p)),tools=data.parts.filter(isTool);
  const item=(type,label,i,n,value)=>`<button data-type="${type}"${value===undefined?'':` data-value="${esc(value)}"`}${pick.type===type&&pick.value===value?' aria-current="page"':''}>${icon(i)}<span>${esc(label)}</span><span>${n||''}</span></button>`;
  const groups=(list,want)=>Object.keys(GROUPS).filter(g=>TOOL_GROUPS.includes(g)===want).map(g=>[g,list.filter(p=>p.group===g).length]).filter(x=>x[1]).map(([g,n])=>item('group',g,GROUP_ICONS[g]||'tools',n,g)).join('');
  const at=$('nav').scrollTop;
  $('nav').innerHTML=`<svg class="logo" viewBox="96 113 1133 451" role="img" aria-label="BikeBuildList"><use href="icons/logo.svg#i"/></svg>${item('all','Parts','all',parts.length)}${item('tools','Tools','tools',tools.length)}
  <h2>Builds<button data-do="addBuild" aria-label="Add build">${icon('add')}</button></h2>${data.builds.map(b=>item('build',b.name,'build',parts.filter(p=>p.build===b.name).length,b.name)).join('')}
  <h2>Groups</h2>${groups(parts,false)}${tools.length?`<h2>Tools</h2>${groups(tools,true)}`:''}
  <h2></h2>${item('trash','Trash','trash',trash().length)}${item('settings','Settings','settings')}`;
  $('nav').scrollTop=at;
}
let shown=null;
// Everything about a part. There is no edit button: every line opens a sheet with just this one field.
const FIELD_NAMES={part:'Part',group:'Group',brand:'Brand',model:'Model',paid:'Paid',price:'Price',build:'Build',condition:'Condition',year:'Year bought',njs:'NJS certified',notes:'Notes'};
const fieldName=(k,p)=>k==='part'&&isTool(p)?'Tool':FIELD_NAMES[k];
const SWITCH='switch'in HTMLInputElement.prototype;
function partInfo(p){
  const v={part:p.part,group:p.group,brand:p.brand,model:p.model,paid:p.paid==null?'':money(p.paid),price:p.price==null?'':money(p.price),...isTool(p)?{}:{build:p.build||'Not installed'},condition:p.condition,year:p.year,...isTool(p)?{}:{njs:!!p.njs},notes:p.notes};
  return`<button class="pic" data-f="photo">${p.photo?`<img src="${p.photo}" alt="${esc(p.part+' '+name(p))}">`:`<span class="thumb">${icon(GROUP_ICONS[p.group]||'tools')}</span>`}<span>Edit photo</span></button><h2>${esc(p.part)}</h2><p>${esc(name(p))}${badge(p)}</p>
  <div class="info">${Object.entries(v).map(([k,x])=>k==='njs'?`<label><span>${fieldName(k,p)}</span><input type="checkbox" switch${SWITCH?'':' class="drawn"'}${x?' checked':''}></label>`:`<button data-f="${k}"><span>${fieldName(k,p)}</span><span${x?'':' class="none"'}>${esc(x||'Add')}</span></button>`).join('')}</div>`;
}
/* A sheet for one field: the form as always, with only this field to see. Below it are the choices, if there are any. */
$('form').querySelector('.fields').insertAdjacentHTML('afterend','<div id="picks" role="listbox" hidden></div>');
let only=null,typed=false;
const input=()=>$('f-'+only);
function picks(){
  const e=input(),q=e.value.trim().toLowerCase(),list=isSelect(e)?[...e.options].map(o=>[o.value,o.text==='–'?'None':o.text]):[...only==='build'?[['','Not installed']]:[],...(SUGGEST[only]||[]).map(x=>[x,x])];
  const show=typed&&q&&!list.some(([x])=>x.toLowerCase()===q)?list.filter(([x])=>x.toLowerCase().includes(q)).sort((a,b)=>b[0].toLowerCase().startsWith(q)-a[0].toLowerCase().startsWith(q)):list;
  $('picks').hidden=!show.length;
  $('picks').innerHTML=(isSelect(e)?'':'<p>Suggestions</p>')+`<div>${show.map(([x,t])=>`<button type="button" role="option" aria-selected="${x.toLowerCase()===q}" data-v="${esc(x)}"><span>${esc(t)}</span>${icon('check')}</button>`).join('')}</div>`;
}
$('picks').onclick=e=>{const b=e.target.closest('button');if(!b)return;typed=false;document.activeElement?.blur();if(input().value===b.dataset.v)return;input().value=b.dataset.v;input().dispatchEvent(new Event('change',{bubbles:true}))};
const hasPicks=()=>only&&(isSelect(input())||input().dataset.list);
$('form').addEventListener('input',e=>{if(e.target.dataset.list&&$('partDialog').dataset.only){typed=true;picks()}});
$('form').addEventListener('change',e=>{
  if(!$('partDialog').dataset.only)return;
  $('partTitle').textContent=fieldName(only,editedPart);if(!e.isTrusted&&hasPicks())picks(); // not when the field is only left: the tap that did it needs its button
});
function editField(p,k){
  if(k==='photo')return photoSheet(p);
  const d=$('partDialog');dialog(p);only=k;typed=false;d.dataset.only=k;$('partTitle').textContent=fieldName(k,p);$('deletePart').hidden=true;
  const f=input().closest('.field');for(const e of d.querySelectorAll('.field'))e.classList.toggle('one',e===f);
  if(hasPicks())picks();else $('picks').hidden=true;
}
// The switch works right in the line. The page is not drawn again for it, that would cut off the movement of the switch.
for(const i of['columns','detail'])$(i).addEventListener('change',e=>{
  if(!e.target.matches('.info input'))return;
  const on=e.target.checked,p=data.parts.find(x=>x.id===(part||selected)),info=e.target.closest('.info');if(!p)return;
  update(d=>{const q=d.parts.find(x=>x.id===p.id);if(q)q.njs=on},true,false);
  const row=[...$('columns').querySelectorAll('.row')].find(r=>r.dataset.id===p.id);
  info.previousElementSibling.innerHTML=esc(name(p)||'')+badge({njs:on});if(row)row.children[2].innerHTML=infoOf({...p,njs:on},'data-id');
});
function detail(){
  if(!wide()){$('detail').innerHTML='';return} // not to be seen, so no second copy of the photo
  let p=place?null:scope().find(x=>x.id===selected);
  if(!p&&!place&&wide()){const first=$('columns').querySelector('[data-id]');if(first){selected=first.dataset.id;p=data.parts.find(x=>x.id===selected)}}
  for(const r of $('columns').querySelectorAll('.row'))r.classList.toggle('selected',!!p&&r.dataset.id===selected);
  if(!p){$('detail').innerHTML=place?'':empty('all','Nothing selected','Choose a part from the list.');return}
  $('detail').innerHTML=`<div class="acts"><b aria-hidden="true">${esc(p.part)}</b><button class="round" data-do="trash" aria-label="${isTool(p)?'Delete tool':'Delete part'}">${icon('trash')}</button></div>${partInfo(p)}`;
  if(shown!==p.id){shown=p.id;for(const e of $('detail').children)if(!e.matches('.acts'))play(e,{opacity:0,transform:'translateY(8px)'},SLIDE,SOFT)}
  moved();
}
onSaved=p=>{selected=p.id;if(!part&&scopeFilter&&!scopeFilter(p))go({type:isTool(p)?'tools':'all'})};
$('buildForm').addEventListener('submit',()=>{lastBuild=$('b-name').value.trim()},true);
$('nav').onclick=e=>{
  if(Date.now()-muted<=400)return; // the finger that opened the menu
  if($('sidebar').classList.contains('open'))return sheet(false);
  const b=e.target.closest('button');if(!b)return;
  if(shortQuery.matches)showSide(false);
  if(b.dataset.do)return openBuildDialog();
  go({type:b.dataset.type,...'value'in b.dataset?{value:b.dataset.value}:{}});selected=null;render();APP_BOX.scrollTop=0;
};
$('detail').onclick=e=>{if($('sidebar').classList.contains('open'))return sheet(false);const p=data.parts.find(x=>x.id===selected),a=e.target.closest('[data-do]')?.dataset.do,k=e.target.closest('[data-f]')?.dataset.f;if(p&&a)act(a,p);if(p&&k)editField(p,k)};
$('editBtn').onclick=()=>openBuildDialog(pick.value);
const showSide=on=>{root.classList.toggle('noSide',!on);if(!shortQuery.matches)try{on?localStorage.removeItem('bikebuildlistSidebar'):localStorage.bikebuildlistSidebar='hidden'}catch{}};
$('sideBtn').onclick=()=>showSide(root.classList.contains('noSide'));
const startSide=()=>{let hidden=shortQuery.matches;try{hidden||=localStorage.bikebuildlistSidebar==='hidden'}catch{}root.classList.toggle('noSide',hidden)};
startSide();shortQuery.addEventListener('change',startSide);

/* ---------- Phone: tabs ---------- */
$('tabs').onclick=e=>{
  const tab=e.target.closest('button')?.dataset.tab,old=tabNow();if(!tab)return;
  if(tab===old&&(part||inBuild()))return back();
  if(tab===old)return(FULL?APP_BOX:window).scrollTo({top:0,behavior:'smooth'});
  scrolled[old]=inBuild()?listY:part?partY:pageY();setPart(null);pick={type:'all'};scopeFilter=null;place=tab==='settings'?tab:null;
  if(!place)setView(tab==='parts'?lastParts:tab);
  // Logo and small title are in place at once, they move only while scrolling
  root.classList.add('still');render();toY(scrolled[tab]||0);titleState();moved();
  setTimeout(()=>root.classList.remove('still'),120);
};
$('openTrash').onclick=()=>slide(true,()=>{place='trash';render();toY(0);titleState();moved()});
$('backBtn').onclick=back;
$('dropBtn').onclick=()=>act('trash',data.parts.find(p=>p.id===part));
$('addBtn').onclick=()=>{
  if(pick.type==='group')dialog(null,'',pick.value);
  else $({tools:'addTool',build:'addBuild'}[tabNow()]||'addPart').click();
};
$('emptyBtn').onclick=()=>{if(confirm(`Delete ${plural(trash().length,'item')} forever? This can’t be undone.`))update(d=>{d.trash=[];d.trashBuilds=[]})};
const sheet=open=>{for(const i of['sidebar','filter'])$(i).classList.toggle('open',open);$('filterBtn').setAttribute('aria-expanded',open)};
$('filterBtn').onclick=()=>{$('filter').scrollTop=0;sheet(!$('sidebar').classList.contains('open'))};
$('filterDone').onclick=$('shade').onclick=()=>sheet(false);
addEventListener('keydown',e=>{if(e.key==='Escape'){sheet(false);if(shortQuery.matches)showSide(false)}});

/* ---------- Actions on a part or a build ---------- */
const change=(p,fn)=>update(d=>{const q=d.parts.find(x=>x.id===p.id);if(q)fn(q)});
function actBuild(a,b){
  if(a==='edit')openBuildDialog(b.name);
  if(a==='trash')removeBuild(b.name);
  const gone=d=>{d.trashBuilds=d.trashBuilds.filter(x=>x.id!==b.id)};
  if(a==='restore'){
    const{trashedAt,parts,id,...own}=b;let n=2;
    if(data.builds.some(x=>same(x.name,b.name))){while(data.builds.some(x=>same(x.name,`${b.name} ${n}`)))n++;own.name=`${b.name} ${n}`} // the name is taken by now
    update(d=>{gone(d);bringBuild(d,own,parts)});notify(`${own.name} restored`,'',null,2500);
  }
  if(a==='forever'&&confirm(`Delete ${b.name} forever? This can’t be undone.`))update(gone);
}
function act(a,p,at){
  if(isBuild(p))return actBuild(a,p);
  if(a==='build')showMenu([...data.builds.map(b=>[p.build===b.name?'check':'none',b.name,()=>change(p,q=>{q.build=b.name})]),[p.build?'none':'check','Not installed',()=>change(p,q=>{q.build=''})]],at,'Add to build');
  if(a==='trash'){if(part!==p.id)return removePart(p);back();setTimeout(()=>removePart(p),calm.matches?0:SLIDE)} // first back to the list, then the row goes
  if(a==='restore'){
    update(d=>{d.trash=d.trash.filter(x=>x.id!==p.id);const{trashedAt,...q}=p;if(!d.builds.some(b=>b.name===q.build))q.build='';if(!d.parts.some(x=>x.id===q.id))d.parts.push(q)});
    notify(`${p.part} restored`,'',null,2500);
  }
  if(a==='forever'&&confirm(`Delete ${p.part} forever? This can’t be undone.`))update(d=>{d.trash=d.trash.filter(x=>x.id!==p.id)});
}
const textSize=()=>root.classList.toggle('bigText',parseFloat(getComputedStyle(root).fontSize)>=23);
textSize();for(const t of['resize','pageshow'])addEventListener(t,textSize);document.addEventListener('visibilitychange',textSize);
const partOf=row=>row.dataset.open!=null?data.builds.find(b=>b.name===row.dataset.open):row.dataset.trash?trash().find(p=>p.id===row.dataset.trash):data.parts.find(p=>p.id===row.dataset.id);
const ROWS='[data-id],[data-trash],[data-open]';

/* ---------- Context menu: right-click, or press and hold ---------- */
document.body.insertAdjacentHTML('beforeend','<div id="menuShade" hidden></div><div id="popMenu" role="menu" hidden></div>');
let menuBack=null,menuActions=[];
function showMenu(items,at,title=''){
  const m=$('popMenu');(document.querySelector('dialog[open]')||document.body).append($('menuShade'),m); // an open dialog blocks everything outside of it
  fresh=false;menuActions=items.map(i=>i[2]);menuBack=document.activeElement;
  m.innerHTML=(title?`<p>${title}</p>`:'')+items.map(([i,label,,red],n)=>`<button role="menuitem" data-n="${n}"${red?' class="red"':''}><span>${esc(label)}</span>${icon(i)}</button>`).join('');
  m.hidden=$('menuShade').hidden=false;m.scrollTop=0;
  if(at?.center)at={x:at.center-m.offsetWidth/2,y:at.y,from:at.center};
  const x=at?.x??innerWidth/2,y=at?.y??innerHeight/2;
  m.style.left=Math.max(12,Math.min(x,innerWidth-m.offsetWidth-12))+'px';
  m.style.top=Math.max(12,Math.min(y,innerHeight-m.offsetHeight-12))+'px';
  m.style.setProperty('--from',`${(at?.from??x)-m.offsetLeft}px ${y-m.offsetTop}px`); // grows out of the finger
  m.querySelector('button')?.focus({preventScroll:true});
}
function closeMenu(){if($('popMenu').hidden)return;$('popMenu').hidden=$('menuShade').hidden=true;if(menuBack?.isConnected)menuBack.focus({preventScroll:true})}
// The real switch of the system: it looks and ticks as everywhere on the device. Other browsers get a drawn one.
$('f-njs').setAttribute('switch','');
if(!SWITCH)$('f-njs').className='drawn';
// The circles in lists are switches underneath (see .opt), only switches make the phone tick.
const ticks=box=>{for(const e of box.querySelectorAll('.opt input'))e.setAttribute('switch','')};
new MutationObserver(()=>ticks($('b-list'))).observe($('b-list'),{childList:true});
// In the filter, what is already there stays and only gets its new number, otherwise a circle would lose its movement half way.
drawFacets=html=>{
  const t=document.createElement('template'),key=e=>e.dataset.k??e.dataset.all??e.firstElementChild?.dataset.o;t.innerHTML=html;
  ticks(t.content);
  const merge=(box,now)=>{
    const old=new Map([...box.children].map(e=>[key(e),e]));let at=box.firstElementChild;
    for(const n of[...now.children]){
      const o=old.get(key(n));old.delete(key(n));
      if(!o){box.insertBefore(n,at);continue}
      if(o===at)at=at.nextElementSibling;else box.insertBefore(o,at);
      if(o.matches('details')){o.firstElementChild.textContent=n.firstElementChild.textContent;merge(o.lastElementChild,n.lastElementChild)}
      else if(o.matches('label')){const c=n.firstElementChild.checked;if(o.firstElementChild.checked!==c)o.firstElementChild.checked=c;o.lastElementChild.textContent=n.lastElementChild.textContent}
      else o.textContent=n.textContent;
    }
    for(const e of old.values()){if(e===at)at=at.nextElementSibling;e.remove()}
  };
  merge($('facets'),t.content);
};
// Both forms start with the photo, as the page of a part does. Without a photo there is the icon of the menu.
$('partTitle').insertAdjacentHTML('afterend','<button type="button" class="pic" id="photoMenu"></button>');$('photoMenu').after($('photoHint'));
$('buildTitle').insertAdjacentHTML('afterend','<button type="button" class="pic" id="buildPhoto"></button>');
const picture=(url,sign)=>`${url?`<img src="${url}" alt="">`:`<span class="thumb">${icon(sign)}</span>`}<span>Edit photo</span>`;
// As soon as the new part has a group, by its name or by hand, the icon of the group takes the place of the general one
let grouped=false;
$('form').addEventListener('change',e=>{if(e.target===$('f-group'))grouped=true},true);
$('partDialog').addEventListener('close',()=>{grouped=false});
const formSign=()=>{const g=$('f-group').value;return TOOL_GROUPS.includes(g)?'tools':(grouped||pick.type==='group'||$('f-part').value.trim())&&GROUP_ICONS[g]||'parts'};
drawPhotos=()=>{$('photoMenu').innerHTML=picture(photo,formSign());$('buildPhoto').innerHTML=picture(buildPhoto,'builds')};
$('photoMenu').onclick=()=>photoSheet();
$('buildPhoto').onclick=()=>photoSheet(null,true);

/* ---------- Photo: a menu from below and the image search ---------- */
// photoOf: the part that gets the photo at once. Without it the photo goes into the open form, of a part or of a build.
let photoOf=null,forBuild=false;
function photoSheet(p=null,build=false){
  photoOf=p?.id??null;forBuild=build;const has=p?p.photo:build?buildPhoto:photo,sign=p?GROUP_ICONS[p.group]||'tools':build?'builds':formSign();
  $('photoNow').innerHTML=has?`<img src="${has}" alt="">`:icon(sign);$('photoNow').classList.toggle('photo',!!has);
  $('photoSheet').querySelector('[data-p=remove]').hidden=!has;$('photoError').hidden=true;$('photoSheet').showModal();
}
function setPhoto(url){
  if(forBuild){buildPhoto=url;drawPhotos();$('buildForm').dispatchEvent(new Event('change'));return}
  if(!photoOf){photo=url;photoJob++;showPhoto();hint('');$('form').dispatchEvent(new Event('change'));return}
  const id=photoOf,set=u=>update(d=>{const q=d.parts.find(x=>x.id===id);if(q)q.photo=u}),old=data.parts.find(x=>x.id===id)?.photo||'';
  set(url);if(old)notify(url?'Photo changed':'Photo removed','Undo',()=>set(old),5000);
}
$('photoSheet').onclick=e=>{
  const a=e.target.closest('[data-p]')?.dataset.p;
  if(a==='close')$('photoSheet').close();
  if(a==='take')$('photoCamera').click();
  if(a==='choose')$('photoPick').click();
  if(a==='remove'){$('photoSheet').close();setPhoto('')}
  if(a==='web'){$('photoSheet').close();webSearch()}
};
// A tap beside the sheet closes it
for(const i of['photoSheet','webDialog'])$(i).addEventListener('click',e=>{const r=$(i).getBoundingClientRect();if(e.target===$(i)&&(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))$(i).close()});
for(const i of['photoCamera','photoPick'])$(i).onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const url=await readPhoto(f);if($('photoSheet').open){$('photoSheet').close();setPhoto(url)}}catch{$('photoError').hidden=false}
};
// Google and the like do not let other pages search them. These bike shops have a public product search that every page may use, most of them the Storefront API of Shopify.
const SHOPS=['www.retro-gression.com','www.rivbike.com','dismountbikeshop.com'];
const SHOP_QUERY='query($q:String!){search(query:$q,first:30,types:PRODUCT){nodes{...on Product{title vendor images(first:3){nodes{thumb:url(transform:{maxWidth:300}) full:url(transform:{maxWidth:1000})}}}}}}';
const ask=(url,query,q,signal)=>fetch(url,{method:'POST',signal,credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables:{q}})})
  .then(r=>{if(!r.ok)throw 0;return r.json()}).then(r=>r.data);
const askShop=(shop,q,signal)=>ask(`https://${shop}/api/2026-01/graphql.json`,SHOP_QUERY,q,signal).then(d=>d.search.nodes);
// Blue Lug uses another system (Magento). It finds only what contains every word, so it is also asked without the last one, usually the kind of part.
// It names its images on store.bluelug.com. The same ones are on the address of the search, which lets other pages read them.
const BLUE_LUG='https://global.bluelug.com',BLUE_QUERY='query($q:String!){products(search:$q,pageSize:30){items{name image{url} media_gallery{url}}}}';
async function askBlueLug(q,signal){
  const words=q.split(/\s+/),asked=await Promise.allSettled([q,...words.length>2?[words.slice(0,-1).join(' ')]:[]].map(q=>ask(BLUE_LUG+'/graphql',BLUE_QUERY,q,signal).then(d=>d.products.items)));
  if(asked.every(a=>a.status==='rejected'))throw 0;
  return asked.flatMap(a=>a.value||[]).map(p=>({title:p.name.replaceAll('*',''),vendor:'',images:{nodes:[...new Set([p.image,...p.media_gallery||[]].filter(i=>i?.url).map(i=>BLUE_LUG+new URL(i.url).pathname))].map(u=>({thumb:u,full:u}))}}));
}
let webTimer=0,webStop=null,found=[],webJob=0;
const webText=t=>{$('webText').textContent=t;$('webText').hidden=!t};
function webSearch(){
  const p=data.parts.find(x=>x.id===photoOf);
  $('w-search').value=(forBuild?[$('b-name').value]:p?[p.brand,p.model,p.part]:['brand','model','part'].map(k=>$('f-'+k).value)).map(x=>x.trim()).filter(Boolean).join(' ');
  showField(false);$('webDialog').showModal();$('webDialog').scrollTop=0;findImages();
}
async function findImages(){
  clearTimeout(webTimer);webStop?.abort();webJob++;found=[];
  const q=$('w-search').value.trim(),stop=webStop=new AbortController,late=setTimeout(()=>stop.abort(),12000);
  $('webGoogle').href='https://www.google.com/search?udm=2&q='+encodeURIComponent(q);$('webGoogle').hidden=!q;
  webText('');$('webList').innerHTML=q?'<i></i>'.repeat(20):'';if(!q)return clearTimeout(late);
  const answers=await Promise.allSettled([...SHOPS.map(s=>askShop(s,q,stop.signal)),askBlueLug(q,stop.signal)]);clearTimeout(late);
  if(stop!==webStop)return; // there is a newer search
  // The best matches first: by the number of words of the search that are in the name of the product, then the first of every shop, the second of every shop …
  const words=q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1),seen=new Set;
  const all=answers.flatMap(a=>(a.value||[]).map((n,at)=>({n,at}))).map(({n,at})=>{const t=(n.title+' '+n.vendor).toLowerCase();return{n,at,hits:words.filter(w=>t.includes(w)).length}}).sort((a,b)=>b.hits-a.hits||a.at-b.at),best=all[0]?.hits||0;
  found=best?all.filter(a=>a.hits>=best/2).flatMap(({n,hits})=>n.images.nodes.slice(0,hits===best?3:1).map(i=>({...i,title:n.title}))).filter(i=>!seen.has(i.full)&&seen.add(i.full)).slice(0,80):[];
  $('webList').innerHTML=found.map((i,k)=>`<button type="button" data-k="${k}" aria-label="${esc(i.title)}"><img src="${esc(i.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('');
  if(!found.length)webText(answers.every(a=>a.status==='rejected')?'The search can’t be reached. Please check your connection.':'No images found. Try fewer words, or search on Google.');
}
$('w-search').addEventListener('input',()=>{clearTimeout(webTimer);webTimer=setTimeout(findImages,500)});
$('webForm').onsubmit=e=>{e.preventDefault();$('w-search').blur();findImages()};
$('webClose').onclick=()=>$('webDialog').close();
$('webDialog').addEventListener('close',()=>{clearTimeout(webTimer);webStop?.abort();webStop=null;webJob++;$('webList').innerHTML=''});
async function takeFromWeb(get,failed){
  const job=++webJob;webText('');
  try{const url=await readPhoto(await get());if(job===webJob){$('webDialog').close();setPhoto(url)}}
  catch{if(job===webJob){webText(failed);$('webDialog').scrollTo({top:0,behavior:'smooth'})}}
}
$('webList').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  for(const x of $('webList').children)x.classList.toggle('chosen',x===b);
  await takeFromWeb(()=>fetch(found[b.dataset.k].full,{credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw 0;return r.blob()}),'This image can’t be loaded. Please try another one.');
  b.classList.remove('chosen');
};
// Reading the clipboard directly, Safari hands out PNG only, and most images of the web are JPG. A real paste brings every kind.
// So the button pastes into a field nobody sees. If the browser does not let it, the field comes up and one can paste by hand.
const pasteField=$('webField');
const showField=on=>{pasteField.classList.toggle('shown',on);if(on)pasteField.scrollIntoView({block:'center',behavior:'smooth'})};
const NO_IMAGE='No image was copied, maybe only its link. Hold the image, choose “Copy”, then paste again.';
async function imageIn(files,html,text){
  const f=files.find(f=>f?.type.startsWith('image/'));if(f)return f;
  const src=[html&&new DOMParser().parseFromString(html,'text/html').querySelector('img')?.getAttribute('src'),text?.trim()].find(u=>/^(https:|data:image\/)/.test(u||''));if(!src)throw 0;
  const r=await fetch(src,{credentials:'omit',referrerPolicy:'no-referrer'}),b=await r.blob();if(!r.ok||!b.type.startsWith('image/'))throw 0;return b;
}
let pasted=false;
pasteField.addEventListener('paste',e=>{
  e.preventDefault();e.stopPropagation();pasted=true;const c=e.clipboardData,files=[...c.files,...[...c.items].filter(i=>i.kind==='file').map(i=>i.getAsFile())],html=c.getData('text/html'),text=c.getData('text/uri-list')||c.getData('text/plain');
  pasteField.blur();takeFromWeb(()=>imageIn(files,html,text),NO_IMAGE);
});
pasteField.addEventListener('input',()=>{pasteField.textContent=''}); // it only takes images
$('webPaste').onclick=async()=>{
  webText('');pasted=false;pasteField.focus({preventScroll:true});
  let ok=false;try{ok=document.execCommand('paste')}catch{}
  if(pasted)return;pasteField.blur();if(ok)return showField(true);
  try{
    const items=await navigator.clipboard.read(),i=items.find(i=>i.types.some(t=>t.startsWith('image/')));
    if(i)return takeFromWeb(()=>i.getType(i.types.find(t=>t.startsWith('image/'))),NO_IMAGE);
  }catch{}
  showField(true);
};
function partMenu(row,at){
  const p=partOf(row);if(!p)return;
  const I=(i,label,a,red)=>[i,label,()=>act(a,p,at),red];
  showMenu(row.dataset.trash?[I('restore','Restore','restore'),I('trash','Delete forever','forever',true)]
    :isBuild(p)?[I('edit','Edit build','edit'),I('trash','Delete build','trash',true)]
    :[...isTool(p)?[]:[I('build',p.build?'Change build …':'Add to build …','build')],I('trash',isTool(p)?'Delete tool':'Delete part','trash',true)],at);
}
// The finger that opened the menu must not press an entry when it is lifted. So a click counts only if it also began after the menu had opened.
// Waiting for the end of the first touch is not enough: iOS sometimes never reports it.
let fresh=false;
document.addEventListener('pointerdown',()=>{fresh=true;if(muted>Date.now())muted=0},true);
const mayPress=e=>fresh||!e.detail; // without detail: from the keyboard or VoiceOver
$('popMenu').onclick=e=>{if(!mayPress(e))return;const b=e.target.closest('button');if(b){const fn=menuActions[b.dataset.n];closeMenu();fn()}};
$('menuShade').onclick=e=>{if(mayPress(e))closeMenu()};
$('menuShade').oncontextmenu=$('popMenu').oncontextmenu=e=>{e.preventDefault();if(fresh&&e.target===$('menuShade'))closeMenu()};
$('popMenu').onkeydown=e=>{
  const l=[...$('popMenu').querySelectorAll('button')],i=l.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();l.at((i+(e.key==='ArrowDown'?1:-1))%l.length).focus()}
  else if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();closeMenu()}
};
for(const t of['wheel','resize'])addEventListener(t,e=>{if(!e.target.closest?.('#popMenu'))closeMenu()},{passive:true});
$('columns').addEventListener('contextmenu',e=>{
  const row=e.target.closest(ROWS);if(!row)return;e.preventDefault();if(TOUCH&&touch)return; // the timer below does it
  const r=row.getBoundingClientRect();hidePhoto();partMenu(row,e.clientX||e.clientY?{x:e.clientX,y:e.clientY}:{x:r.left+40,y:r.bottom});
});
const navMenu=(b,at)=>showMenu([['edit','Edit build',()=>openBuildDialog(b.dataset.value)],['trash','Delete build',()=>removeBuild(b.dataset.value),true]],at);
$('nav').addEventListener('contextmenu',e=>{const b=e.target.closest('[data-type=build]');if(!b)return;e.preventDefault();if(!navHold)navMenu(b,{x:e.clientX,y:e.clientY})});
// iOS has no such event for touch: press and hold does it
let navHold=0;
$('nav').addEventListener('touchstart',e=>{
  clearTimeout(navHold);navHold=0;const b=e.target.closest('[data-type=build]'),t=e.touches[0];if(!b||e.touches.length>1)return;
  navHold=setTimeout(()=>{muted=Date.now()+1e5;navMenu(b,{x:t.clientX-20,y:t.clientY+12})},480);
},{passive:true});
for(const t of['touchmove','touchend','touchcancel'])$('nav').addEventListener(t,()=>{clearTimeout(navHold);navHold=0},{passive:true});

/* ---------- Swipe ---------- */
let touch=null,openRow=null,muted=0,hold;
const slot=()=>Math.max(62,Math.min(88,62*parseFloat(getComputedStyle(root).fontSize)/17)); // room per button, 10 of it are the gap
// Row and buttons always move together: the buttons share exactly the room that the row gives free
function moveRow(o,at,ease){
  const{row,bar,s}=o,side=at>0?'lead':'trail',list=s[side],room=Math.max(0,Math.abs(at)-o.gap[side]);
  o.at=at;row.style.transition=ease?'':'none';row.style.transform=at?`translateX(${at}px)`:'';
  bar.classList.toggle('ease',!!ease);if(at){bar.classList.toggle('lead',at>0);bar.classList.toggle('trail',at<0)}
  bar.style.setProperty('--room',room+'px');
  const w=slot(),n=list.length; // one after the other, from the edge inwards
  if(at)[...bar.children[at>0?0:1].children].forEach((b,i)=>b.style.setProperty('--show',Math.max(0,Math.min(1,room/w-(at>0?i:n-1-i)))));
  else for(const b of bar.querySelectorAll('button'))b.style.setProperty('--show',0);
  bar.style.setProperty('--slot',w-10+'px');
}
const swipes=row=>{const p=partOf(row);return row.dataset.trash?{lead:[['restore','Restore']],trail:[['forever','Delete']]}
  :{lead:[],trail:[...isBuild(p)?[['edit','Edit']]:isTool(p)?[]:[['build','Build']],['trash','Delete']]}};
function closeRow(){if(!openRow)return;const o=openRow;openRow=null;o.bar.classList.remove('full');moveRow(o,0,true);setTimeout(()=>{o.bar.remove();if(openRow?.row!==o.row)o.row.classList.remove('moving')},340)}
function startSwipe(t){
  const{row}=t,s=swipes(row),bar=document.createElement('div'),b=([a,label])=>`<button tabindex="-1" class="do-${a}" data-act="${a}"><i>${icon({build:'build',edit:'edit',restore:'restore'}[a]||'trash')}</i><span>${label}</span></button>`;
  bar.className='swipeBar';bar.innerHTML=`<div>${s.lead.map(b).join('')}</div><div>${s.trail.map(b).join('')}</div>`;
  Object.assign(bar.style,{top:row.offsetTop+'px',height:row.offsetHeight+'px'});
  row.closest('section').prepend(bar);row.classList.add('moving');
  return{row,bar,s,at:0,gap:{lead:bar.offsetLeft,trail:bar.parentNode.offsetWidth-bar.offsetLeft-bar.offsetWidth}}; // gap: from the edge of the row to the buttons
}
// A row lights up when the finger rests on it or taps, not when it only starts to scroll
let lit=null,litTimer;
function light(row,after,off){clearTimeout(litTimer);if(lit&&lit!==row||!row){lit?.classList.remove('pressed');lit=null}if(row)litTimer=setTimeout(()=>{lit=row;row.classList.add('pressed');if(off)litTimer=setTimeout(light,off)},after)}
$('columns').addEventListener('touchstart',e=>{
  clearTimeout(hold);touch=null;light();
  if(e.target.closest('.swipeBar'))return;
  const row=e.target.closest(ROWS),t=e.touches[0];
  if(openRow&&openRow.row!==row){closeRow();muted=Date.now();return}
  if(!row||e.touches.length>1||t.clientX<EDGE)return;
  touch={row,x:t.clientX,y:t.clientY,base:openRow?openRow.at:0,at:0,on:false,seen:[]};light(row,110);
  hold=setTimeout(()=>{if(!touch||touch.on)return;const at={x:touch.x-60,y:touch.y+12};touch=null;light();closeRow();muted=Date.now()+1e5;partMenu(row,at)},480);
},{passive:true});
$('columns').addEventListener('touchmove',e=>{
  if(!touch)return;const t=e.touches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;
  if(Math.hypot(dx,dy)>4)light();
  if(!touch.on){
    if(Math.abs(dy)>8&&Math.abs(dy)>=Math.abs(dx)){clearTimeout(hold);touch=null;return}
    if(Math.abs(dx)<9)return;
    clearTimeout(hold);touch.on=true;touch.x=t.clientX;openRow??=startSwipe(touch); // starts without a jump
  }
  e.preventDefault();
  const w=touch.row.offsetWidth,to=touch.base+t.clientX-touch.x,soft=v=>v/(1+Math.abs(v)/60); // resistance where nothing is hidden
  const side=to>0?'lead':'trail',at=touch.at=openRow.s[side].length?Math.max(-w,Math.min(w,to)):soft(to);
  touch.seen=[...touch.seen.filter(p=>e.timeStamp-p[0]<90),[e.timeStamp,t.clientX]];
  moveRow(openRow,at);openRow.bar.classList.toggle('full',openRow.s[side].length>0&&Math.abs(at)>w*.6);
},{passive:false});
for(const t of['touchend','touchcancel'])$('columns').addEventListener(t,e=>{
  clearTimeout(hold);if(muted>Date.now())muted=Date.now();
  if(!touch){light();return}const m=touch;touch=null;if(!m.on){const c=e.changedTouches[0];t==='touchend'&&Math.hypot(c.clientX-m.x,c.clientY-m.y)<=4?light(m.row,0,160):light();return}
  muted=Date.now();const o=openRow,p=partOf(m.row),lead=m.at>0,dir=lead?1:-1,list=lead?o.s.lead:o.s.trail,open=slot()*list.length+o.gap[lead?'lead':'trail'];
  const[a,z]=[m.seen[0],m.seen.at(-1)],speed=a&&z[0]>a[0]&&e.timeStamp-z[0]<80?dir*(z[1]-a[1])/(z[0]-a[0]):0; // px per ms, positive = opening
  if(t!=='touchend'||!list.length)return closeRow();
  if(o.bar.classList.contains('full')&&speed>-.3){
    const a=list.at(-1)[0];if(a==='forever'){closeRow();return act(a,p)}
    moveRow(o,dir*(m.row.offsetWidth+8),true);setTimeout(()=>act(a,p),260);return;
  }
  o.bar.classList.remove('full');
  if(speed>.25||speed>-.25&&Math.abs(m.at)>open*.35)moveRow(o,dir*open,true);else closeRow();
});
document.addEventListener('touchend',()=>{if(muted>Date.now())muted=Date.now()},{passive:true});
addEventListener('scroll',()=>{if(openRow&&!touch?.on)closeRow()},{passive:true,capture:true});
$('columns').addEventListener('click',e=>{
  const stop=()=>{e.stopPropagation();e.preventDefault()};
  const a=e.target.closest('[data-act]');
  if(a){stop();const o=openRow,p=o&&partOf(o.row),r=a.getBoundingClientRect();closeRow();if(p)act(a.dataset.act,p,{x:r.left-120,y:r.bottom});return}
  if(Date.now()-muted<400)return stop();
  if(openRow){stop();return closeRow()}
  const d=e.target.closest('[data-do]')?.dataset.do;
  const o=e.target.closest('[data-open]');if(o){stop();return openBuild(o.dataset.open)}
  if(d){stop();return d==='edit'?$('editBtn').click():d==='clear'?$('reset').click():$('addBtn').click()}
  const k=e.target.closest('[data-f]')?.dataset.f;if(k){stop();return editField(data.parts.find(p=>p.id===part),k)}
  const row=e.target.closest(ROWS);if(!row)return;
  if(row.dataset.trash){stop();const r=row.getBoundingClientRect();return partMenu(row,{x:r.left+24,y:r.bottom-8})}
  stop();hidePhoto();if(!wide())return openPart(row.dataset.id);
  selected=row.dataset.id;detail();$('detail').scrollTop=0;
},true);
$('columns').addEventListener('keydown',e=>{
  if(!wide()||e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
  const l=[...$('columns').querySelectorAll('button.row')],i=l.indexOf(document.activeElement);if(i<0)return;
  e.preventDefault();const n=l[i+(e.key==='ArrowDown'?1:-1)];if(n){n.focus();if(n.dataset.id)n.click()}
});
// A tap on the status bar scrolls to the top everywhere in iOS, but in a web app it only moves the page, never a box in it. So the page, on which
// nothing can be seen moving, is a little longer than the display and rests at its end. When it goes up without a finger, that was such a tap.
const PAGE=document.scrollingElement,rest=()=>FULL&&!wide()&&root.dataset.tab?10:0; // 10: see min-height in ios.css
if(FULL){
  let fingers=0,quiet=0,back=0;const settle=()=>{if(!fingers&&PAGE.scrollTop!==rest())PAGE.scrollTop=rest()},hush=ms=>{quiet=Math.max(quiet,performance.now()+ms)};
  for(const t of['touchstart','touchend','touchcancel'])document.addEventListener(t,e=>{fingers=e.touches.length;hush(300)},{passive:true,capture:true});
  for(const t of['focusin','focusout'])document.addEventListener(t,e=>{if(typesText(e.target))hush(700)}); // the keyboard moves the page, too
  addEventListener('resize',()=>hush(500));
  document.addEventListener('scroll',e=>{
    if(e.target!==document||!rest())return;
    clearTimeout(back);back=setTimeout(settle,250);
    if(PAGE.scrollTop>=rest()-1||fingers||performance.now()<quiet||typesText(document.activeElement))return;
    hush(400);const open=[...document.querySelectorAll('dialog[open],#filter.open')].at(-1);
    (open||APP_BOX).scrollTo({top:0,behavior:calm.matches?'auto':'smooth'});
  },{passive:true});
  new MutationObserver(settle).observe(root,{attributes:true,attributeFilter:['data-tab']});
  document.addEventListener('visibilitychange',()=>setTimeout(settle,300));
  wideQuery.addEventListener('change',()=>setTimeout(settle,300));
}
// The small title in the bar appears when the large one has gone below it
function titleState(){const r=(part&&$('columns').querySelector('.partInfo h2')||$('titleText')).getBoundingClientRect();root.classList.toggle('scrolled',!r.height||r.bottom<(FULL?$('navbar').getBoundingClientRect().bottom+10:70))}
new IntersectionObserver(titleState,{rootMargin:'-70px 0px 0px'}).observe($('titleText'));

const moved=()=>{
  root.classList.toggle('moved',(boxed()?APP_BOX.scrollTop:lockedAt??scrollY)>4);if(part||FULL)titleState();
  const d=$('detail'),h=d.querySelector('h2'),bar=d.querySelector('.acts');
  d.classList.toggle('moved',d.scrollTop>4);d.classList.toggle('titled',!!bar&&h.getBoundingClientRect().bottom<bar.getBoundingClientRect().bottom);
};
addEventListener('scroll',moved,{passive:true,capture:true});

// While a sheet is open the page behind it stays put. Fingers cannot move it, that is enough as long as nobody types: fixing the page
// makes iOS draw it anew, and for one frame the rows shine through at the top. Only before the keyboard comes the page is fixed (typing),
// because iOS would push it up. The contents of the sheet end above the keyboard.
document.addEventListener('touchmove',e=>{
  if(!e.cancelable||e.touches.length>1||!sheets()||boxed())return;
  const t=e.touches[0],box=e.target.closest('dialog'),r=box?.getBoundingClientRect(); // the shade around a sheet belongs to it, too, but lets the page scroll
  if(!r||t.clientY>=r.top&&t.clientY<=r.bottom)for(let b=e.target;b&&b!==document.body&&b!==root;b=b.parentElement)if(b.scrollHeight>b.clientHeight+1&&/auto|scroll/.test(getComputedStyle(b).overflowY)||b.type==='range')return;
  e.preventDefault();
},{passive:false});
function lock(typing){
  const open=!boxed()&&sheets()>0&&(typing===true||lockedAt!==null);
  if(open===(lockedAt!==null))return;
  if(open){lockedAt=scrollY;document.body.style.top=-lockedAt+'px';root.classList.add('locked');scrollTo(0,0)}
  else{const y=lockedAt;lockedAt=null;root.classList.remove('locked');document.body.style.top='';scrollTo(0,y)}
}
const watch=new MutationObserver(()=>{lock();statusBar()});
for(const d of document.querySelectorAll('dialog'))watch.observe(d,{attributes:true,attributeFilter:['open']});
watch.observe($('sidebar'),{attributes:true,attributeFilter:['class']});
const typesText=e=>e?.matches?.('textarea,input:not([type=checkbox],[type=file])');
// Scrolls only inside the sheet, and only as far as needed
function reveal(e){
  const box=e.closest('dialog,#filter');if(!box||document.activeElement!==e)return;
  const r=e.getBoundingClientRect(),b=box.getBoundingClientRect(),over=r.bottom+20-Math.min(b.bottom,innerHeight-keyboard),under=b.top+72-r.top;
  if(under>0)box.scrollBy({top:-under,behavior:'smooth'});else if(over>0)box.scrollBy({top:over,behavior:'smooth'});
}
let keyboard=0,closing;
function fitKeyboard(){
  const v=visualViewport,gap=innerHeight-v.height,now=v.scale<1.05&&gap>100?Math.round(gap):0;
  if((lockedAt!==null||boxed())&&v.scale<1.05&&(Math.abs(PAGE.scrollTop-rest())>1||v.offsetTop>1))PAGE.scrollTop=rest(); // iOS pushed the page up for the keyboard: only the columns and sheets may scroll
  clearTimeout(closing);
  if(now===keyboard)return;
  const set=()=>{keyboard=now;root.style.setProperty('--keyboard',now+'px')};
  if(!now){closing=setTimeout(set,typesText(document.activeElement)?250:0);return} // may only be switching fields
  set();if(typesText(document.activeElement))reveal(document.activeElement);
}
if(window.visualViewport)for(const t of['resize','scroll'])visualViewport.addEventListener(t,fitKeyboard);

// iOS moves the whole page towards a field that gets the focus. For that one moment the field
// pretends to be at the top, so iOS sees no reason to scroll.
if(TOUCH){
  const inSheet=e=>typesText(e)&&(e.id==='search'||e.closest('dialog,#filter'));
  const park=e=>{if(e.id!=='search')lock(true);e.style.transform='translateY(-2000px)';requestAnimationFrame(()=>{e.style.transform='';if(keyboard)requestAnimationFrame(()=>reveal(e))})};
  let tap=null;
  document.addEventListener('touchstart',e=>{const t=e.touches[0];tap=e.touches.length===1?[t.clientX,t.clientY]:null},{passive:true,capture:true});
  document.addEventListener('touchend',e=>{
    const f=e.target,t=e.changedTouches[0];
    if(!tap||!inSheet(f)||f===document.activeElement||Math.hypot(t.clientX-tap[0],t.clientY-tap[1])>10)return;
    e.preventDefault();if(f.id==='search')searching(true);park(f);f.focus({preventScroll:true}); // the search is at the top before the keyboard comes
    if(f.setSelectionRange)f.setSelectionRange(f.value.length,f.value.length);
    requestAnimationFrame(()=>f.click()); // opens the suggestions, as a normal tap would
  },{passive:false,capture:true});
  document.addEventListener('focus',e=>{if(inSheet(e.target)&&!e.target.style.transform)park(e.target)},true);
}

// Scrolling through the results puts the keyboard away, the search text stays
if(TOUCH){
  let y=null;
  document.addEventListener('touchstart',e=>{y=document.activeElement===$('search')&&e.target!==$('search')&&e.touches.length===1?e.touches[0].clientY:null},{passive:true,capture:true});
  document.addEventListener('touchmove',e=>{if(y!==null&&Math.abs(e.touches[0].clientY-y)>10){y=null;$('search').blur()}},{passive:true,capture:true});
}

// Pulling from the left edge goes back. A copy of the page follows the finger, the page before it is already underneath.
// The finger lies on a strip of its own (#edge), which stays when the page below is drawn again. Safari can lose a touch whose element is gone, and then the copy would stay where it is.
const EDGE=28;let pulling=null; // ends the pull that is under way
(FULL?APP_BOX:document.body).insertAdjacentHTML(FULL?'afterbegin':'beforeend','<div id="edge" aria-hidden="true"></div>'); // in the box that scrolls, so that a finger there can scroll, too
$('edge').onclick=e=>{$('edge').style.display='none';const under=document.elementFromPoint(e.clientX,e.clientY);$('edge').style.display='';(under?.closest('button,a,label')||under)?.click()};
function pullBack(e){
  const start=e.touches[0],began=e.timeStamp,target=e.target,was=[place,pick,scopeFilter],open=part,to=backY();let s=null,x=0,seen=[],y=0;
  const begin=()=>{y=pageY();s=stage(()=>{goBack();render();toY(to);titleState();moved()},false);s.at(0)};
  const move=e=>{
    const t=e.touches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY;
    if(!s){
      if(e.touches.length>1||!e.cancelable||Math.abs(dy)>8&&Math.abs(dy)>=Math.abs(dx)||dx<-8)return stop();
      if(dx>0&&dx>=Math.abs(dy))e.preventDefault(); // from the first move on, otherwise iOS starts to scroll and takes the touch away
      if(dx<8)return;
      begin();
    }
    if(e.cancelable)e.preventDefault();waitForMore();x=Math.max(0,Math.min(innerWidth,dx));seen=[...seen.filter(p=>e.timeStamp-p[0]<90),[e.timeStamp,t.clientX]];
    s.at(x/(innerWidth+60));
  };
  // Whatever happens to the touch, the page never stays half way: without news from the finger the pull ends by itself
  let quiet=0;const waitForMore=()=>{clearTimeout(quiet);quiet=setTimeout(()=>pulling?.(),900)};
  const stop=()=>{clearTimeout(quiet);target.removeEventListener('touchmove',move);for(const t of['touchend','touchcancel'])target.removeEventListener(t,end);pulling=null};
  const end=e=>{
    stop();if(!s)return;muted=Date.now();
    const[a,z]=[seen.length>1?seen[0]:[began,start.clientX],seen.at(-1)],speed=z[0]>a[0]&&e.timeStamp-z[0]<80?(z[1]-a[1])/(z[0]-a[0]):0;
    const lost=e.type!=='touchend',back=lost?z[1]>=a[1]:speed>-.2&&(x>innerWidth/2||x>30&&speed>.3);
    s.glide(x/(innerWidth+60),back?1:0,()=>{if(back)return;before=null;[place,pick,scopeFilter]=was;if(open)setPart(open);render();toY(y);titleState();moved()});
  };
  target.addEventListener('touchmove',move,{passive:false});for(const t of['touchend','touchcancel'])target.addEventListener(t,end);
  pulling=()=>end({type:'touchcancel',timeStamp:performance.now()});
}
// A pull whose end never arrived is put back with the next touch, or when the app goes to the background
if(TOUCH)for(const t of['touchstart','visibilitychange'])document.addEventListener(t,e=>{pulling?.()},{passive:true,capture:true});
if(TOUCH)document.addEventListener('touchstart',e=>{
  if(deep()&&searchedAt===null&&!sheets()&&e.touches.length===1&&e.touches[0].clientX<EDGE&&!e.target.closest('#tabs,#popMenu,#menuShade,#toast'))pullBack(e);
},{passive:true});

// The bar of a sheet has two round buttons: a cross and a filled tick. The words stay for VoiceOver.
for(const b of document.querySelectorAll('dialog>*>.buttons:last-child>.button'))b.innerHTML=icon(b.matches('.filled')?'check':'close')+`<span>${esc(b.textContent)}</span>`;
// The question before changes are lost grows out of the cross and goes back into it
document.body.insertAdjacentHTML('beforeend',`<div id="askBox" hidden><div></div><section id="ask" role="alertdialog" aria-labelledby="askText"><div><p id="askText">Are you sure you want to discard changes?</p><button type="button">Discard changes</button></div>${icon('close')}</section></div>`);
let asking=null;
// It lies in the sheet and moves with it. Sizes count from the sheet, so they are right while the sheet is still on its way.
const askRect=(s,a,b)=>{const r=b.getBoundingClientRect(),d=s.getBoundingClientRect(),n=v=>v+'px',x=r.left-d.left,y=r.top-d.top,X=Math.max(4,x-6),Y=Math.max(4,y-6);
  a.style.left=n(X);a.style.top=n(Y);
  return[{left:n(x),top:n(y),width:n(r.width),height:n(r.height),borderRadius:n(r.height/2)},{left:n(X),top:n(Y),width:n(a.offsetWidth),height:n(a.offsetHeight),borderRadius:'36px'}]};
const askNow=a=>{const c=getComputedStyle(a),t=getComputedStyle(a.children[0]).opacity;return[{left:c.left,top:c.top,width:c.width,height:c.height,borderRadius:c.borderRadius},+t]}; // where a running animation is
function askDiscard(s,yes){
  if(asking)return;
  const box=$('askBox'),a=$('ask'),b=s.querySelector('.buttons:last-child>.button:not(.filled)'),[text,cross]=a.children,was=box.hidden?null:askNow(a);
  for(const x of a.getAnimations({subtree:true}))x.cancel();
  document.activeElement?.blur?.();
  if(box.parentNode!==s)s.append(box);box.style.top=s.scrollTop+'px';s.style.overflow='hidden';box.hidden=false;text.style.width='';
  const[small,big]=askRect(s,a,b);text.style.width=big.width;b.style.visibility='hidden';asking={s,b,yes};
  if(!calm.matches){
    a.animate([was?was[0]:small,big],{duration:420,easing:'cubic-bezier(.3,1.28,.5,1)'});
    text.animate([{opacity:was?was[1]:0,filter:'blur(8px)',transform:'scale(.8)'},{opacity:1,filter:'none',transform:'none'}],{duration:260,delay:was?0:70,easing:EASE,fill:'backwards'});
    cross.animate([{opacity:was?1-was[1]:1},{opacity:0,transform:'scale(1.4)'}],{duration:170});
  }
  a.querySelector('button').focus({preventScroll:true});
}
function endAsk(now){
  const box=$('askBox'),a=$('ask');if(!asking){if(now)box.hidden=true;return}
  const{s,b}=asking;asking=null;
  const end=()=>{if(asking)return;box.hidden=true;b.style.visibility='';s.style.overflow='';if(!now)b.focus({preventScroll:true})};
  if(now||calm.matches)return end();
  const was=askNow(a);for(const x of a.getAnimations({subtree:true}))x.cancel();
  const[small]=askRect(s,a,b),o={duration:240,easing:EASE,fill:'forwards'};
  a.children[0].animate([{opacity:was[1]},{opacity:0,filter:'blur(6px)'}],{...o,duration:110});a.children[1].animate([{opacity:0},{opacity:1}],{...o,delay:90,duration:150});
  a.animate([was[0],small],o).onfinish=end;
}
$('ask').querySelector('button').onclick=()=>{const{yes}=asking??{};endAsk(true);yes?.()};

// Sheets close when they are pulled down anywhere. A scrolled sheet scrolls first, it moves only from its top.
$('photoRemove').addEventListener('click',()=>$('form').dispatchEvent(new Event('change')));
for(const s of[...document.querySelectorAll('dialog'),$('filter')]){
  let from=null,on=false,dy=0,changed=false,seen=[],ended=0;
  const isDialog=s.tagName==='DIALOG',close=()=>isDialog?s.close():sheet(false);
  for(const t of['input','change'])s.addEventListener(t,e=>{if(s.id!=='photoSheet'&&e.target.type!=='search'){changed=isDialog;s.classList.toggle('dirty',changed)}},true); // dirty: the tick stands out
  s.addEventListener('close',()=>{changed=false;setTimeout(()=>s.classList.toggle('dirty',changed),450);closeMenu();endAsk(true);s.style.overflow='';const b=s.querySelector('.buttons:last-child>.button:not(.filled)');if(b)b.style.visibility=''});
  s.addEventListener('click',e=>{if(asking&&!e.target.closest('#ask')){e.stopPropagation();endAsk()}}); // beside it: go on editing
  s.addEventListener('cancel',e=>{if(e.target!==s)return;if(asking){e.preventDefault();endAsk()}else if(changed){e.preventDefault();askDiscard(s,close)}}); // Escape
  s.querySelector('.buttons:last-child>.button:not(.filled)')?.addEventListener('click',e=>{if(changed){e.preventDefault();e.stopImmediatePropagation();askDiscard(s,close)}},true);
  const atTop=e=>{for(;e&&e!==s;e=e.parentElement)if(e.scrollTop>0)return false;return s.scrollTop<=0};
  s.addEventListener('touchstart',e=>{
    const t=e.touches[0],x=e.target;from=null;on=false;dy=0;
    if(e.touches.length>1||x.closest('#popMenu,#menuShade,#options')||typesText(x)&&x===document.activeElement)return;
    if(asking||t.clientY-s.getBoundingClientRect().top<64||atTop(x)){from={x:t.clientX,y:t.clientY};seen=[[e.timeStamp,t.clientY]]}
  },{passive:true});
  s.addEventListener('touchmove',e=>{
    if(!from)return;const t=e.touches[0],down=t.clientY-from.y;
    if(!on){if(down<=0||down<Math.abs(t.clientX-from.x)||!e.cancelable||e.touches.length>1){if(down||t.clientX!==from.x)from=null;return}on=true;s.classList.add('dragging');endAsk()}
    e.preventDefault();dy=Math.max(0,down);
    seen=[...seen.filter(p=>e.timeStamp-p[0]<90),[e.timeStamp,t.clientY]];
    s.style.transform=`translateY(${changed?dy**.7:dy}px)`; // unsaved changes give resistance
  },{passive:false});
  for(const t of['touchend','touchcancel'])s.addEventListener(t,e=>{
    if(!on)return;on=false;from=null;ended=Date.now();s.classList.remove('dragging');s.style.transform='';
    const[a,z]=[seen[0],seen.at(-1)],speed=z[0]>a[0]&&e.timeStamp-z[0]<80?(z[1]-a[1])/(z[0]-a[0]):0;
    if(changed){if(t==='touchend'&&speed>-.2&&(dy>90||dy>24&&speed>.25))askDiscard(s,close);return} // grows out of the cross while the sheet springs back
    if(t!=='touchend'||speed<-.2||!(dy>Math.min(160,s.offsetHeight*.3)||dy>40&&speed>.5))return;
    close();
  });
  s.addEventListener('click',e=>{if(Date.now()-ended<350){e.preventDefault();e.stopPropagation()}},true); // the finger that pulled does not press
}
}
