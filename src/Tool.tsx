import { useState } from "react";
import { Result, shareText, useBackup } from "./Workspace";
import { trackEvent } from "./lib/track";
type Net={rtt:number;loss:number;resume:boolean;drop:boolean};
type Data={net:Net;saved:{name:string;net:Net}[]};
const initial=():Data=>({net:{rtt:18,loss:0,resume:false,drop:false},saved:[]});
const presets={"Hyderabad ↔ Mumbai":{rtt:18,loss:0},"India ↔ US-East":{rtt:210,loss:0},"Mobile 4G lossy":{rtt:65,loss:3},"Local LAN / WireGuard":{rtt:1.5,loss:0}};
function net(v:unknown):v is Net{
 if(!v||typeof v!=="object")return false;
 const o=v as Net;return Number.isFinite(o.rtt)&&o.rtt>=1&&o.rtt<=300&&Number.isFinite(o.loss)&&o.loss>=0&&o.loss<=10&&typeof o.resume==="boolean"&&typeof o.drop==="boolean";
}
function valid(v:unknown):v is Data{
 if(!v||typeof v!=="object")return false;
 const d=v as Data;return net(d.net)&&Array.isArray(d.saved)&&d.saved.length<=20&&d.saved.every(r=>r&&typeof r.name==="string"&&r.name.length<=55&&net(r.net));
}
type Event={name:string;start:number;dir:1|-1};
function ladder(quic:boolean,resume:boolean):Event[]{
 if(quic)return resume?[{name:"Initial + early request",start:0,dir:1},{name:"First response byte",start:.5,dir:-1}]:[
  {name:"Initial + TLS ClientHello",start:0,dir:1},{name:"Server handshake",start:.5,dir:-1},{name:"HTTP/3 request",start:1,dir:1},{name:"First response byte",start:1.5,dir:-1},
 ];
 return [
  {name:"TCP SYN",start:0,dir:1},{name:"TCP SYN-ACK",start:.5,dir:-1},
  {name:resume?"ACK + TLS + early request":"ACK + TLS ClientHello",start:1,dir:1},
  {name:resume?"First response byte":"TLS server flight",start:1.5,dir:-1},
  ...(resume?[]:[{name:"HTTP/2 request",start:2,dir:1 as const},{name:"First response byte",start:2.5,dir:-1 as const}]),
 ];
}
function Diagram({title,events,retry,affected,rtt,version}:{title:string;events:Event[];retry:boolean;affected:boolean;rtt:number;version:number}){
 const visible=events.map((e,i)=>retry&&affected&&i===events.length-1?{...e,start:e.start+1}:e);
 const y=(time:number)=>43+time*57;
 return <article className="ui-card tool-panel"><h2>{title}</h2><svg className="tool-chart race-chart" key={version} viewBox="0 0 410 300" role="img" aria-label={title+" packet ladder"}>
 <text x="31" y="25">Client</text><text x="336" y="25">Server</text><path d="M51 38V278 M356 38V278" fill="none" stroke="var(--border)"/>
 {visible.map((e,i)=><g key={e.name} style={{animationDelay:(i*.19)+"s"}}><line x1={e.dir===1?51:356} x2={e.dir===1?356:51} y1={y(e.start)} y2={y(e.start+.5)} stroke="var(--accent)" strokeWidth="2"/>
 <circle cx={e.dir===1?356:51} cy={y(e.start+.5)} r="4" fill="var(--accent)"/>
 <text x="203" y={y(e.start+.25)-6} textAnchor="middle">{e.name}</text></g>)}
 {retry&&affected&&<text x="203" y={y(visible.at(-1)!.start-.53)} textAnchor="middle">Retransmission delay · {rtt} ms</text>}
 </svg></article>;
}
export default function Tool(){
 const {value,save,controls,setNotice}=useBackup(valid,initial),[race,setRace]=useState({version:0,lost:false}),[name,setName]=useState("");
 const o=value.net,tcp=ladder(false,o.resume),quic=ladder(true,o.resume);
 const lost=o.drop||race.lost;
 const tcpRtt=tcp.at(-1)!.start+.5+(lost?1:0),quicRtt=quic.at(-1)!.start+.5+(lost?1:0);
 const independent=quic.at(-1)!.start+.5;
 const ms=(n:number)=>+(n*o.rtt).toFixed(2);
 function set(p:Net){save({...value,net:p});setRace({lost:false,version:race.version+1});}
 return <><section className="ui-card tool-panel"><h2>Network conditions</h2>
 <div className="tool-actions">{Object.entries(presets).map(([name,p])=><button className="button-outline" key={name} onClick={()=>set({...o,...p})}>{name}</button>)}</div>
 <label className="tool-field">Round trip · {o.rtt} ms<input aria-label="RTT" type="range" min="1" max="300" step=".5" value={o.rtt} onChange={e=>set({...o,rtt:Number(e.target.value)})}/></label>
 <label className="tool-field">Packet loss · {o.loss}%<input aria-label="Packet loss" type="range" min="0" max="10" step=".25" value={o.loss} onChange={e=>set({...o,loss:Number(e.target.value)})}/></label>
 <div className="tool-actions"><label><input type="checkbox" checked={o.resume} onChange={e=>set({...o,resume:e.target.checked})}/> 0-RTT session resumption</label>
 <label><input type="checkbox" checked={o.drop} onChange={e=>set({...o,drop:e.target.checked})}/> Simulate Packet Drop</label>
 <button className="ui-btn-primary" onClick={()=>{setRace({version:race.version+1,lost:Math.random()*100<o.loss});trackEvent("activate");}}>Run handshake race</button></div>
 <div className="tool-result-grid"><Result label="HTTP/2 first byte">{ms(tcpRtt)} ms · {tcpRtt} RTT</Result>
 <Result label="HTTP/3 first byte on affected stream">{ms(quicRtt)} ms · {quicRtt} RTT</Result>
 <Result label="HTTP/3 unaffected stream">{ms(independent)} ms · {independent} RTT</Result>
 <Result label="Affected-stream QUIC savings">{ms(tcpRtt-quicRtt)} ms</Result></div>
 <p className="tool-help">{lost?"A response packet on stream A is dropped. TCP delivery stalls both streams. QUIC stream B can deliver while stream A waits.":"All modeled packets were delivered."} The simulator uses symmetric delay, zero server processing, and one extra RTT per modeled recovery. Early data assumes an eligible, accepted resumption.</p>
 </section><div className="tool-columns race-columns"><Diagram title="HTTP/2 · TCP and TLS 1.3" events={tcp} retry={lost} affected rtt={o.rtt} version={race.version}/>
 <Diagram title="HTTP/3 · QUIC" events={quic} retry={lost} affected rtt={o.rtt} version={race.version}/></div>
 <section className="ui-card tool-panel"><button className="button-outline" onClick={async()=>{try{await shareText("Handshake comparison · "+o.rtt+" ms RTT\nTCP/TLS "+ms(tcpRtt)+" ms · QUIC "+ms(quicRtt)+" ms\n"+location.origin);setNotice("Comparison copied.");}catch{setNotice("Couldn’t copy the comparison.");}}}>Share Comparison</button>
 <form onSubmit={e=>{e.preventDefault();if(!name.trim())return;save({...value,saved:[{name:name.trim(),net:o},...value.saved.filter(p=>p.name!==name.trim())].slice(0,20)});setName("");setNotice("Preset saved.");}}>
 <label className="tool-field">Preset name<input maxLength={55} value={name} onChange={e=>setName(e.target.value)}/></label><button className="button-outline" disabled={!name.trim()}>Save preset</button></form>
 <div className="tool-actions">{value.saved.map(s=><button className="button-outline" key={s.name} onClick={()=>set(s.net)}>{s.name}</button>)}</div>
 <p className="tool-help"><a href="https://www.rfc-editor.org/rfc/rfc9000.html">QUIC transport</a> · <a href="https://www.rfc-editor.org/rfc/rfc8446.html">TLS 1.3</a></p></section>{controls}</>;
}
