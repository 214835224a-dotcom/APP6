import React, { useEffect, useMemo, useState } from 'react'
import sample from './sample.json'

const STORAGE='study_en_dataset_v1'
function useLocal(key, initial){
  const [v,setV]=useState(()=>{try{const s=localStorage.getItem(key);return s?JSON.parse(s):initial}catch{return initial}})
  useEffect(()=>{try{localStorage.setItem(key, JSON.stringify(v))}catch{}},[key,v])
  return [v,setV]
}

export default function App(){
  const [dataset,setDataset]=useLocal(STORAGE, sample)
  const [mode,setMode]=useState('mix') // word | sentence | mix
  const pool=useMemo(()=>dataset.filter(i=>mode==='mix'?true:i.type===mode),[dataset,mode])
  const [idx,setIdx]=useState(0)
  const [showCn,setShowCn]=useState(false)

  useEffect(()=>{
    if('serviceWorker' in navigator){
      window.addEventListener('load', ()=> navigator.serviceWorker.register('/sw.js').catch(()=>{}))
    }
  },[])
  useEffect(()=>{ setIdx(0); setShowCn(false) },[mode,dataset])

  const item = pool.length? pool[idx % pool.length] : null
  const next = ()=>{ setIdx(i=>i+1); setShowCn(false) }

  const onImport=(e)=>{
    const f=e.target.files?.[0]; if(!f) return
    const reader=new FileReader()
    reader.onload=()=>{
      try{
        const text=String(reader.result||'')
        let items=[]
        if(f.name.endsWith('.json')){
          items=JSON.parse(text)
        }else{
          items=parseCSV(text)
        }
        const clean=items.map(x=>({
          type:(x.type||'word').toLowerCase().includes('sent')?'sentence':'word',
          en:(x.en||'').trim(), cn:(x.cn||'').trim()
        })).filter(x=>x.en && x.cn)
        if(clean.length){ setDataset(clean); alert('导入成功：'+clean.length+' 条') } else { alert('没有读到有效数据（需要列 type,en,cn）') }
      }catch(err){ alert('导入失败：'+err.message) }
      e.target.value=''
    }
    reader.readAsText(f,'utf-8')
  }

  return (
    <div className="wrap">
      <header>
        <h1>English Study Trainer</h1>
        <div className="row">
          <select value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="mix">Mix</option>
            <option value="word">Words only</option>
            <option value="sentence">Sentences only</option>
          </select>
          <input type="file" accept=".csv,.json" onChange={onImport} title="导入 CSV/JSON：列 type,en,cn" />
        </div>
      </header>

      <div className="card">
        {!item && <div className="muted">No items. 导入 CSV/JSON（模板 import-template.csv）。</div>}
        {item && (<>
          <div className="muted">{item.type.toUpperCase()}</div>
          <div className="prompt">{item.en}</div>
          {showCn && <div className="trans">{item.cn}</div>}
          <div className="row" style={{marginTop:12}}>
            <button className="primary" onClick={()=>setShowCn(s=>!s)}>{showCn?'隐藏中文':'显示中文'}</button>
            <button onClick={next}>换一个</button>
          </div>
        </>)}
      </div>

      <div className="card" style={{marginTop:12}}>
        <div className="muted">CSV 需三列：type,en,cn；type 写 word 或 sentence。支持导入 JSON 数组。</div>
      </div>

      <footer>Built for quick daily practice · 数据保存在你的浏览器本地</footer>
    </div>
  )
}

function parseCSV(text){
  const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim().length>0)
  if(lines.length===0) return []
  const headers=lines[0].split(',').map(h=>h.trim().toLowerCase())
  const t=headers.indexOf('type'), en=headers.indexOf('en'), cn=headers.indexOf('cn')
  const out=[]
  for(let i=1;i<lines.length;i++){
    const cols=splitCSVLine(lines[i])
    out.push({ type: cols[t]||'word', en: cols[en]||'', cn: cols[cn]||'' })
  }
  return out
}
function splitCSVLine(line){
  const res=[]; let cur=''; let inside=false
  for(let i=0;i<line.length;i++){
    const ch=line[i]
    if(ch==='"'){ inside=!inside; continue }
    if(ch===',' && !inside){ res.push(cur); cur=''; continue }
    cur+=ch
  }
  res.push(cur)
  return res.map(s=>s.trim())
}
