import React, { useState, useEffect } from "react";
import { css, Form, Input, options, title, useAction } from "./Controls";

export function Preview({api,id,label="Preview résumé"}) {
  const [content,set]=useState(null);
  const {run,feedback,busy}=useAction();
  useEffect(()=>{
    if (!content) return;
    const timeout=setTimeout(()=>set(null),90000);
    return ()=>{clearTimeout(timeout); if(content.url) URL.revokeObjectURL(content.url);};
  },[content]);
  if(!id) return null;
  return <div className={css.preview}>
    <button type="button" disabled={busy} onClick={()=>content?set(null):run(async()=>{
      const path="/files/"+id;
      const response=await api.post(path+"/preview",await api.post(path+"/ticket",{}));
      if(response.mime) {
        const bytes=Uint8Array.from(atob(response.data),c=>c.charCodeAt(0));
        set({mime:response.mime,url:URL.createObjectURL(new Blob([bytes],{type:response.mime}))});
      } else set({text:response.text});
    })}>{content?"Close preview":label}</button>
    {feedback}
    {content && <div className={css.view}>
      {content.mime==="application/pdf"?<object type="application/pdf" data={content.url} aria-label="PDF document">
        <p>PDF preview is unavailable in this browser. Use Download.</p></object>:
        content.url?<img alt="Uploaded document" src={content.url}/>:<p className={css.copy}>{content.text||"No preview text available."}</p>}
      <button type="button" onClick={()=>run(()=>api.download("/files/"+id))}>Download</button>
    </div>}
  </div>;
}

export function useSelection(items) {
  const [picked,pick]=useState([]);
  const rows=items.filter(item=>picked.includes(item.id));
  function check(item) {
    return <Input type="checkbox" name={"pick-"+item.id} label={"Select "+item.name+" · "+item.id}
      checked={picked.includes(item.id)} onChange={e=>pick(e.target.checked?[...picked,item.id]:picked.filter(id=>id!==item.id))}/>;
  }
  return {rows,pick,check};
}

export function Actions({items,selection,scope,api,refresh,config}) {
  const {rows,pick}=selection;
  const [action,choose]=useState("TAG");
  const choices=["TAG","UNTAG","NOTE",...(scope==="applications"?["ASSIGN","MOVE"]:[])];
  const moves=Array.from(new Set(rows.flatMap(row=>row.moves||[])));
  return <div className={css.box}>
    <div className={css.row}>
      <strong>{rows.length} of {items.length} selected</strong>
      <button onClick={()=>pick(items.slice(0,100).map(i=>i.id))}>Select visible{items.length>100?" (first 100)":""}</button>
      {!!rows.length && <button onClick={()=>pick([])}>Clear selection</button>}
    </div>
    {!!rows.length && <Form submit="Apply to selection" onSave={async v=>{
      const records=rows.map(({id,version})=>({id,version}));
      const results=await api.post("/bulk/"+scope,{...v,records});
      refresh(results.map(r=>"#"+r.id+" · "+r.status).join("  /  "));
    }}>
      <div className={css.grid}>
        <Input name="action" choices={choices} required value={action} onChange={e=>choose(e.target.value)}/>
        {["TAG","UNTAG"].includes(action)&&<Input name="value" label="Tag" maxLength={50} required/>}
        {action==="ASSIGN"&&<Input name="owner_id" label="Recruiter" choices={options(config.recruiters)} required/>}
        {action==="MOVE"&&<Input name="value" label="Move selected to" choices={moves} required/>}
        {["MOVE","NOTE"].includes(action)&&<Input name="reason" label={action==="NOTE"?"Candidate note":"Reason"} type="area" required={action==="NOTE"}/>}
      </div>
    </Form>}
  </div>;
}

export function Filters({filters,change,config,choices}) {
  return <div className={css.grid}>
    {["source","stage","owner_id","opening_id","tag"].map(k=><Input key={k} name={k} label={
      ({owner_id:"Recruiter",opening_id:"Vacancy"})[k]||title(k)}
      choices={({source:choices.sources,stage:choices.stages,owner_id:options(config.recruiters||[]),
        opening_id:options(choices.vacancies||[])})[k]} value={filters[k]||""}
      onChange={e=>change(k,e.target.value)}/>)}
  </div>;
}

export function ApplyFilters({children,query,setQuery}) {
  return <div className={css.box}>
    <Form submit="Apply filters" onSave={v=>setQuery(new URLSearchParams(Object.entries(v).filter(([,value])=>value)).toString())}>
      <div className={css.grid}>{children}</div>
    </Form>
    {query && <button onClick={()=>setQuery("")}>Clear filters</button>}
  </div>;
}
