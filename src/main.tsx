import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import { Moon, Sun, Activity } from "lucide-react"
import { CrossAxisTable } from "./cross-axis/cross-axis-table"
import type { CrossAxisColumn } from "./cross-axis/cross-axis-table"
import "./demo.css"

type Service = { id:string; name:string; cpu:number; memory:number; latency:number; health:"Healthy"|"Elevated"|"Degraded" }
const data: Service[] = [
  {id:"svc-auth-01",name:"Auth service",cpu:12.4,memory:.82,latency:18.2,health:"Healthy"},
  {id:"svc-gateway-02",name:"API gateway",cpu:64.8,memory:2.14,latency:42.6,health:"Elevated"},
  {id:"svc-db-03",name:"Database",cpu:38.2,memory:8.42,latency:12.8,health:"Healthy"},
  {id:"svc-worker-04",name:"Worker pool",cpu:24.6,memory:4.16,latency:28.4,health:"Healthy"},
  {id:"svc-cache-05",name:"Cache layer",cpu:8.1,memory:1.28,latency:2.1,health:"Healthy"},
  {id:"svc-search-06",name:"Search index",cpu:81.4,memory:6.32,latency:91.4,health:"Degraded"},
  {id:"svc-events-07",name:"Event broker",cpu:21.7,memory:3.21,latency:8.7,health:"Healthy"},
  {id:"svc-files-08",name:"Object storage",cpu:17.3,memory:1.81,latency:22.2,health:"Healthy"},
]
const columns: CrossAxisColumn<Service>[] = [
  {id:"cpu",label:"CPU usage",unit:"Percent",accessor:r=>r.cpu,format:v=>Number(v).toFixed(1)+"%",render:v=><><span className="demo-number">{Number(v).toFixed(1)}<small>%</small></span><span className="demo-meter"><i style={{width:Math.max(0,Math.min(100,Number(v)))+"%"}}/></span></>,width:150},
  {id:"memory",label:"Memory",unit:"GiB",accessor:r=>r.memory,format:v=>Number(v).toFixed(2)+" GiB",render:v=><span className="demo-number">{Number(v).toFixed(2)}</span>},
  {id:"latency",label:"Latency",unit:"P95 · ms",accessor:r=>r.latency,format:v=>Number(v).toFixed(1)+" ms",render:v=><span className="demo-number">{Number(v).toFixed(1)}</span>},
  {id:"health",label:"Health",unit:"State",accessor:r=>r.health,render:v=><span className="demo-health" data-health={v}><i/>{String(v)}</span>,width:138},
]
const getId = (row:Service)=>row.id
const getLabel = (row:Service)=>row.name
const getDesc = (row:Service)=>row.id
function App() {
  const [dark,setDark] = useState(true)
  return <div className="demo-shell" data-theme={dark?"dark":"light"}>
    <header className="demo-header"><div className="demo-brand"><span className="demo-logo"><Activity size={17}/></span><div>Cross-Axis <small>COMPONENT LAB</small></div></div><button className="demo-theme" onClick={()=>setDark(!dark)} aria-label={dark?"Switch to light theme":"Switch to dark theme"}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button></header>
    <main className="demo-main"><div className="demo-intro"><span className="demo-kicker">DESIGN SYSTEM / DATA DISPLAY</span><h1>Data in two dimensions.</h1><p>A relational table with opposing directional axes and a dynamic intersection.</p></div>
      <div className="demo-stats"><div><small>ACTIVE SERVICES</small><strong>08</strong></div><div><small>METRIC DIMENSIONS</small><strong>04</strong></div><div><small>ENVIRONMENT</small><strong className="demo-env"><i/>Production</strong></div></div>
      <CrossAxisTable data={data} columns={columns} getRowId={getId} getRowLabel={getLabel} getRowDescription={getDesc} title="Service telemetry" description="Resource utilization across active services." rowHeader="Service identifier" defaultPageSize={5} defaultSelection={{rowId:"svc-gateway-02",columnId:"cpu"}} toolbarEnd={<span className="demo-live"><i/>Sample telemetry</span>}/>
      <div className="demo-hint"><span>Keyboard navigation</span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd><span>Move</span><kbd>Enter</kbd><span>Select</span><kbd>Esc</kbd><span>Clear</span></div>
    </main></div>
}
createRoot(document.getElementById("root")!).render(<StrictMode><App/></StrictMode>)