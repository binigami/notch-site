import {useEffect,useRef,type ReactNode} from 'react';
import {X} from 'lucide-react';
interface Props{open:boolean; onDismiss:()=>void; labelId:string; children:ReactNode; returnFocus:HTMLElement|null}
export default function Dialog({open,onDismiss,labelId,children,returnFocus}:Props){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=ref.current;
    if(!node || !open)return;
    if(!node.open) node.showModal();
    return ()=>{ if(node.open)node.close(); if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true}); };
  },[open,returnFocus]);
  return <dialog className="studio-dialog" ref={ref} aria-labelledby={labelId}
    onCancel={e=>{e.preventDefault();onDismiss();}}
    onClick={e=>{if(e.target===ref.current && ref.current){const r=ref.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onDismiss();}}}>
    <button className="studio-x" type="button" onClick={onDismiss} aria-label="Close dialog"><X size={18}/></button>{children}
  </dialog>;
}
