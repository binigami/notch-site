import { useId } from 'react';
import type { ArtKind } from '../../lib/skins/repository';
export type ShellMode = 'Notch'|'Island'|'Dock';
export const normalMode=(kind:ArtKind):ShellMode=>kind==='vector'||kind==='relay'?'Dock':kind==='ceramic'?'Island':'Notch';
type Props={kind:ArtKind;mode?:ShellMode;backdrop?:'dark'|'light';expanded?:boolean;large?:boolean;plain?:boolean};

// Scalable product studies. Everything on the plate is geometry, not a remote image or video.
export function SkinPlate({kind,mode=normalMode(kind),backdrop,expanded=false,large=false,plain=false}:Props) {
  const id='sp'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const ref=(part:string)=>'url(#'+id+part+')';
  const light=backdrop?backdrop==='light':kind==='ceramic'||kind==='relay';
  const base=light?'#d7d7d4':kind==='tidal'?'#263032':'#242526';
  const hill=light?'#e7e6e2':'#3b3d3e';
  const edge=light?'#999b98':'#646665';
  const shell=kind==='ceramic'?'#edece7':kind==='relay'?'#d4d1c9':'#262829';
  const accent=kind==='vector'?'#a8d467':kind==='relay'?'#c24438':kind==='tidal'?'#a4bcb9':kind==='field'?'#c4baa0':'#e4e3dc';
  const contourColor=light?'#666b68':'#9ba19f';
  const band=mode==='Notch'; const w=band?206:177;
  const h=expanded?88:band?43:47;
  const x=-w/2,y=-h/2;
  const facePath=band?
    `M ${x-9} ${y} Q ${x} ${y} ${x+1} ${y+8} L ${x+3} ${-y-15} Q ${x+4} ${-y} ${x+20} ${-y} H ${-x-20} Q ${-x-4} ${-y} ${-x-3} ${-y-15} L ${-x-1} ${y+8} Q ${-x} ${y} ${-x+9} ${y} Z`:
    `M ${x+h/2} ${y} H ${-x-h/2} A ${h/2} ${h/2} 0 0 1 ${-x-h/2} ${-y} H ${x+h/2} A ${h/2} ${h/2} 0 0 1 ${x+h/2} ${y} Z`;
  const renderFace=(scale=1,xx=0,yy=0)=> <g transform={`translate(${xx} ${yy}) scale(${scale})`}>
    <ellipse cy={h/2+11} rx={w*.4} ry="4" fill={ref('shadow')} />
    <path d={facePath} transform="translate(0 3.6)" fill="#111213" stroke="#101112" strokeWidth="2"/>
    <path d={facePath} fill={ref('bezel')} stroke={ref('edge')} strokeWidth="1.4"/>
    <path d={facePath} transform="translate(0 -0.5) scale(.975 .87)" fill={ref('glass')} stroke={kind==='ceramic'?'#b1b0a8':'#5b5e5e'} strokeWidth=".7"/>
    {kind==='tidal'&&<g transform="scale(.93 .78)" clipPath={ref('faceclip')}>{Array.from({length:24},(_,i)=><path key={i} d={`M -120 ${-25+i*2.3} C -45 -33 -12 35 22 5 S 90 ${-3-i*2} 120 ${i*1.2}`} fill="none" stroke="#a2bfba" strokeWidth=".7" opacity=".63"/>)}</g>}
    <g transform={`translate(0 ${expanded?-15:0})`}>
      <circle cx={x+24} cy=".4" r="4.2" fill="none" stroke={accent} opacity=".85"/>
      <circle cx={x+24} cy=".4" r="1.35" fill={accent}/>
      {Array.from({length:9},(_,i)=><rect key={i} x={x+40+i*3.3} y={-[3,6,10,8,14,10,6,9,3][i]/2} width="1.4" height={[3,6,10,8,14,10,6,9,3][i]} rx=".7" fill={accent} opacity=".83"/>)}
      <text x={-x-21} y="3.6" textAnchor="end" fill={kind==='ceramic'||kind==='relay'?'#232524':'#e8eae7'} fontFamily="system-ui,sans-serif" fontSize="11" fontWeight="550" letterSpacing="1.1">09:41</text>
    </g>
    {expanded&&<g transform="translate(0 12)" opacity=".85"><path d="M-55 0H55" stroke={accent} strokeWidth=".6"/><rect x="-55" y="8" width="49" height="2" rx="1" fill={accent}/><rect x="-55" y="14" width="31" height="2" rx="1" fill={accent} opacity=".5"/><path d="M36 8v11m4-11v11m7-10 7 4-7 4z" stroke={accent} strokeWidth="1.4" fill="none"/></g>}
  </g>;
  const orb=(radius=53,cx=0,cy=0)=> <g transform={`translate(${cx} ${cy}) scale(${radius/53})`}>
    <ellipse cy="60" rx="47" ry="6" fill={ref('shadow')}/>
    {expanded&&<g>{[58,63].map(r=><circle key={r} r={r} fill="none" stroke={accent} strokeWidth=".8" strokeDasharray="33 6" opacity=".6"/>)}</g>}
    {kind==='relay'?<g transform="rotate(-15)"><circle r="52" fill={ref('orb')} stroke="#777673" strokeWidth="1.2"/>
      <g clipPath={ref('sphere')}><path d="M-58-56H58V-2Q0 16-58 0Z" fill={ref('lacquer')}/>
      <path d="M-56-5Q0 13 56-7L58 2Q0 25-58 4Z" fill="#232423" stroke="#474742" strokeWidth=".7"/>
      <path d="M-45 -22Q-34-43 -14-47" fill="none" stroke="#f4b2a8" strokeWidth="3" strokeLinecap="round" opacity=".72"/>
      <ellipse cx="-8" cy="7" rx="14" ry="14.6" fill="#242624" stroke="#434441"/>
      <circle cx="-8" cy="7" r="9.6" fill={ref('orb')} stroke="#e8e6db" strokeWidth="1.1"/><circle cx="-8" cy="7" r="5.7" fill="none" stroke="#93918b" strokeWidth="1"/></g>
    </g>:<g><circle r="53" fill={ref('bezel')} stroke={ref('edge')} strokeWidth="1.5"/><circle r="47.5" fill="#242724" stroke="#888c7d" strokeWidth="1.1"/>
      {Array.from({length:60},(_,i)=><line key={i} transform={`rotate(${i*6})`} x1="0" x2="0" y1="-43.7" y2={i%5===0?-39:-42} stroke={i%5===0?'#d4d8ca':'#919689'} strokeWidth={i%5===0?1.6:.7}/>)}
      <circle r="36.4" fill="#151716" stroke="#5c6258" strokeWidth="1.3"/>
      {kind==='vector'?<g transform="rotate(-14)">
        <path d="M-24-19Q-11-28 15-24L1-4Z M-13 24Q5 28 25 17L4 2Z" fill={ref('lime')} stroke="#c9df99" strokeWidth=".75"/>
        <path d="M-22-15-3-1-12 20M16-22 6-3 23 12" stroke="#586943" strokeWidth="1.6" fill="none"/>
        <circle r="3" fill="#a7c57f"/><circle r="1" fill="#415331"/>
      </g>:<g stroke={accent} fill="none" strokeWidth="2"><path d="M-13 13V-9h10v21H8V-14h7"/><circle r="28" strokeWidth=".65" opacity=".5"/></g>}
    </g>}
  </g>;
  return <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" className={'skin-plate '+(large?'large':'')} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'ground'} x1="0%" y1="100%" x2="88%" y2="0%"><stop stopColor={base}/><stop offset="1" stopColor={hill}/></linearGradient>
      <linearGradient id={id+'bezel'} x2="0.4" y2="1"><stop stopColor={kind==='ceramic'?'#f4f3ee':'#727571'}/><stop offset=".18" stopColor={shell}/><stop offset=".52" stopColor={kind==='ceramic'?'#c3c3bb':'#181a1a'}/><stop offset=".93" stopColor={kind==='ceramic'?'#a5a59e':'#111213'}/><stop offset="1" stopColor="#686c69"/></linearGradient>
      <linearGradient id={id+'edge'} x2="1" y2=".7"><stop stopColor="#cbcec6"/><stop offset=".45" stopColor="#333635"/><stop offset=".78" stopColor="#969991"/><stop offset="1" stopColor="#444743"/></linearGradient>
      <linearGradient id={id+'glass'} x2=".86" y2="1"><stop stopColor={kind==='ceramic'||kind==='relay'?'#e4e3d9':'#3a3d3e'}/><stop offset=".37" stopColor={kind==='ceramic'||kind==='relay'?'#bfbfb7':'#222526'}/><stop offset=".54" stopColor={kind==='ceramic'||kind==='relay'?'#e3e3dc':'#1e2021'}/><stop offset="1" stopColor={kind==='ceramic'||kind==='relay'?'#d3d3cc':'#101213'}/></linearGradient>
      <radialGradient id={id+'shadow'}><stop stopColor="#000" stopOpacity=".58"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
      <radialGradient id={id+'lacquer'} cx=".32" cy=".18" r=".91"><stop stopColor="#e26e56"/><stop offset=".52" stopColor="#bd473b"/><stop offset="1" stopColor="#742921"/></radialGradient>
      <radialGradient id={id+'orb'} cx=".34" cy=".22" r=".84"><stop stopColor="#faf9ed"/><stop offset=".58" stopColor="#e0dfd4"/><stop offset=".85" stopColor="#b9b9ae"/><stop offset="1" stopColor="#858880"/></radialGradient>
      <linearGradient id={id+'lime'} x2=".8" y2="1"><stop stopColor="#d3e9ac"/><stop offset=".5" stopColor="#a4c772"/><stop offset="1" stopColor="#658744"/></linearGradient>
      <clipPath id={id+'sphere'}><circle r="52"/></clipPath><clipPath id={id+'faceclip'}><path d={facePath}/></clipPath>
    </defs>
    <rect width="400" height="230" fill={ref('ground')}/>
    {!plain&&<g fill="none" stroke={contourColor} strokeWidth=".65">
      {Array.from({length:kind==='tidal'?42:31},(_,i)=>{
        const d=kind==='tidal'?`M-12 ${120+i*3}C66 ${115+i*4} 76 ${-17+i*2.1} 166 ${41+i*3.6}S 276 ${203+i*1.4} 412 ${14+i*3.8}`
        :kind==='ceramic'||kind==='field'?`M${-245+i*8} 245 104 ${70+i*1.45} 316 ${306+i*2.2} M${163+i*7} -17 264 ${75+i*1.35} 414 ${-39+i*4.3}`
        :kind==='relay'?`M${-105+i*6.5} 242Q${66+i*6} ${135+i*4.15} ${84+i*6} ${71+i*1.6}T${179+i*7.4} -24`
        :kind==='vector'?`M${-108+i*13} 266 245 ${126+i*2} 416 ${142+i*3}`
        :`M${-150+i*7} 248 154 ${90+i*2.5} 430 ${-60+i*4.6}`;
        return <path key={i} d={d} opacity={kind==='tidal'?.46:i%5===0?.23:.12}/>;
      })}
    </g>}
    <g stroke={edge} strokeWidth=".7" fill="none" opacity=".76"><path d="M17 31V22H26M374 22H383V31M383 199V208H374M26 208H17V199"/><path d="M196 22h8m-4 182v8" opacity=".6"/></g>
    <g className="skin-object" transform="translate(200 115)">
      {kind==='field'&&!large?<>{renderFace(.72,-18,-21)}{orb(25,57,24)}</>:mode==='Dock'?orb():renderFace()}
    </g>
  </svg>;
}
