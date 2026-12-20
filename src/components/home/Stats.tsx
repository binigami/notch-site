import {CountUp} from '../ui/MotionPrimitives';
const specs=[{n:3,unit:'',label:'Shell shapes'},{n:2,unit:'',label:'Independent windows'},{n:0,unit:'',label:'CDNs at runtime'}];
export default function Stats(){return <div className="spec-stats">{specs.map(s=><div className="stat" key={s.label}><CountUp value={s.n} suffix={s.unit}/><span>{s.label}</span></div>)}</div>}
