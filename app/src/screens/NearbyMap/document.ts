import type { MapItem } from "@yellow-trip/contract/schemas";
import type { Position } from "../../location";

declare const process: { env: Record<string, string | undefined> };
export type MapProps = {
  browserKey?: string;
  items: MapItem[];
  point?: Position;
  selected?: string;
  reset: number;
  onSelect: (id: string) => void;
};
export function updateMap({ items, point, selected, reset }: MapProps) {
  const state = {
    shops: items.map(({ id, name, lat, lng, rating }) => ({
      id,
      name,
      lat,
      lng,
      rating,
    })),
    user: point ? { lat: Number(point.lat), lng: Number(point.lng) } : null,
    selected,
    reset,
  };
  return JSON.stringify(state).replace(/</g, "\\u003c");
}
export function mapDocument(browserKey?: string) {
  const key = browserKey || process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY || "";
  return `<!DOCTYPE html><html lang="zh"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>
html,body,#map,#grid{height:100%;margin:0;overflow:hidden}
body{background:#eef3e9;font:12px system-ui}
#grid{position:absolute;inset:0;background:linear-gradient(#b9c9be44 1px,transparent 1px),linear-gradient(90deg,#b9c9be44 1px,transparent 1px);background-size:32px 32px}
#notice{position:absolute;bottom:8px;left:10px;color:#485f58;background:#fffe;border-radius:8px;padding:4px 9px}
.pin{position:absolute;transform:translate(-50%,-100%);border:2px solid white;background:#fffdf9;color:#302a23;border-radius:18px;padding:6px 9px;white-space:nowrap;font:600 12px system-ui;box-shadow:0 3px 10px #4a3e2330;cursor:pointer}
.pin:after{content:'';position:absolute;bottom:-6px;left:calc(50% - 5px);border:5px solid transparent;border-top:6px solid white;border-bottom:none}
.pin span{display:inline-block;max-width:76px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.pin b{color:#74470A}
.pin.active{background:#FDD803;border-color:#292413;z-index:100}
.pin.active:after{border-top-color:#292413}
.me{position:absolute;width:14px;height:14px;border-radius:50%;border:3px solid white;background:#287afa;box-shadow:0 0 0 10px #287afa25;transform:translate(-50%,-50%)}
</style>
<div id="map"></div><div id="grid"></div><div id="notice">正在加载 Google 地图…</div>
<script>
const grid=document.getElementById('grid'),notice=document.getElementById('notice');
let data={shops:[]},map,overlay,failed=false;
function send(id){
 if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(id);
 else parent.postMessage(id,'*');
}
function draw(host,project){
 host.replaceChildren();
 function place(el,p){const xy=project(p);el.style.left=xy.x+'px';el.style.top=xy.y+'px';host.appendChild(el)}
 if(data.user){const dot=document.createElement('div');dot.className='me';place(dot,data.user)}
 const used=[];
 for(const s of [...data.shops].sort((a,b)=>Number(b.id===data.selected)-Number(a.id===data.selected))){
  const xy=project(s);
  if(used.some(p=>Math.abs(xy.x-p.x)<142&&Math.abs(xy.y-p.y)<39))continue;
  used.push(xy);
  const el=document.createElement('button');el.className='pin'+(data.selected===s.id?' active':'');
  const name=document.createElement('span');name.textContent=s.name;el.appendChild(name);
  const badge=document.createElement('b');badge.textContent=s.rating===null?'':' ★ '+s.rating.toFixed(1);el.appendChild(badge);
  el.onclick=e=>{e.stopPropagation();send(s.id)};
  if(map)google.maps.OverlayView.preventMapHitsAndGesturesFrom(el);
  place(el,s);
 }
}
function points(){return data.user?[data.user,...data.shops]:data.shops}
function diagram(){
 const all=points();
 if(!all.length){grid.replaceChildren();return}
 const first=all[0],cos=Math.cos(first.lat*Math.PI/180);
 const x=p=>((p.lng-first.lng+540)%360-180)*cos,y=p=>first.lat-p.lat;
 const xs=all.map(x),ys=all.map(y);
 const mid=a=>(Math.max(...a)+Math.min(...a))/2,span=a=>Math.max(.001,Math.max(...a)-Math.min(...a));
 const scale=Math.max(1,Math.min((innerWidth-150)/span(xs),(innerHeight-130)/span(ys)));
 draw(grid,p=>({x:innerWidth/2+(x(p)-mid(xs))*scale,y:innerHeight/2+(y(p)-mid(ys))*scale}));
}
function fit(){
 if(!map)return diagram();
 const all=points();
 if(!all.length)return;
 const bounds=new google.maps.LatLngBounds();
 all.forEach(p=>bounds.extend({lat:p.lat,lng:p.lng}));
 map.fitBounds(bounds,{top:56,left:70,right:70,bottom:46});
}
window.update=function(next){
 const changed=next.reset!==data.reset||JSON.stringify(next.user)!==JSON.stringify(data.user)||next.shops.map(s=>s.id).join()!==data.shops.map(s=>s.id).join();
 const selected=next.shops.find(s=>s.id===next.selected);
 data=next;
 if(!map)return diagram();
 if(selected)map.panTo({lat:selected.lat,lng:selected.lng});
 else if(changed)fit();
 overlay.draw();
};
window.addEventListener('message',e=>{if(e.source===parent&&parent!==window&&typeof e.data==='string')window.update(JSON.parse(e.data))});
window.addEventListener('resize',()=>{if(!map)diagram()});
grid.onclick=()=>send('');
function fallback(){
 failed=true;map=null;grid.hidden=false;notice.hidden=false;
 notice.textContent='位置示意 · Google 底图不可用';diagram();
}
window.gm_authFailure=fallback;
window.initMap=function(){
 if(failed)return;
 try{
 map=new google.maps.Map(document.getElementById('map'),{center:data.user||{lat:22.54,lng:114.06},zoom:13,maxZoom:18,disableDefaultUI:true,gestureHandling:'greedy',clickableIcons:false,styles:[{featureType:'poi',stylers:[{visibility:'off'}]}]});
 map.addListener('click',()=>send(''));
 const layer=document.createElement('div');layer.style.position='absolute';
 overlay=new google.maps.OverlayView();
 overlay.onAdd=function(){this.getPanes().overlayMouseTarget.appendChild(layer)};
 overlay.onRemove=()=>layer.remove();
 overlay.draw=function(){
  const proj=this.getProjection();
  if(proj && this.getMap())draw(layer,p=>proj.fromLatLngToDivPixel(new google.maps.LatLng(p.lat,p.lng)));
 };
 overlay.setMap(map);
 google.maps.event.addListenerOnce(map,'tilesloaded',()=>{if(!failed){grid.hidden=true;notice.hidden=true}});
 fit();
 }catch{fallback()}
};
const key=${JSON.stringify(key).replace(/</g, "\\u003c")};
if(key){
 const script=document.createElement('script');
 script.src='https://maps.googleapis.com/maps/api/js?loading=async&language=zh-CN&callback=initMap&key='+encodeURIComponent(key);
 script.onerror=fallback;document.head.appendChild(script);
 setTimeout(()=>{if(!grid.hidden)fallback()},12000);
}else fallback();
</script></html>`;
}
