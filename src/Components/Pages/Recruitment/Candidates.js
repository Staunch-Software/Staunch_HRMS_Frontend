import React, { useState } from "react";
import { Actions, Filters, Preview, useSelection } from "./RecruitmentActions";
import { useParams } from "react-router-dom";
import DataImportModal from "../../Shared/DataImportModal";
import { Offers } from "./Hiring";
import { Rows, css, Form, Input, Load, options, keyForRequest, dateTime, Facts, useAction, useDebounced, READABLE_FILES, fileLabel } from "./Controls";

function PersonForm({person={}, api, refresh, jobs, config}) {
  const [key] = useState(keyForRequest);
  return <Form submit={person.id?"Update details":"Save candidate"} onSave={async values=>{
    const data=Object.fromEntries(Object.entries(values).filter(([,v])=>v!==""));
    if(person.id) await api.put("/candidates/"+person.id+"?version="+person.version, data);
    else await api.post("/candidates",{...data,key});
    refresh();
  }}>
    <div className={css.grid}>
      {["name","email","mobile","experience","company","expected_ctc","current_ctc","notice_days","referral_employee_id","former_employee_id","notes"].map(k=>
        <Input key={k} name={k} defaultValue={person[k]??""} type={k==="email"?"email":"text"} required={k==="name"}/>)}
      {!person.id && <>
        <Input name="source" defaultValue="Manual" list="source-options" required/>
        <datalist id="source-options">{config.config?.sources?.map(s=><option key={s} value={s}/>)}</datalist>
        <Input name="opening_id" label="Vacancy · optional" choices={options(jobs)}/>
      </>}
    </div>
  </Form>;
}

function Import({api,refresh,config}) {
  const [batch,set]=useState();
  const [result,commit]=useState();
  const {feedback,run}=useAction();
  const [open,toggle]=useState(false);
  const close=()=>{toggle(false);set(null);commit(null);if(result) refresh("Workbook processed.");};
  return <><button onClick={()=>toggle(true)}>Import Excel workbook</button>
    {open && <DataImportModal title="Candidate workbook" preview={batch} result={result} onClose={close}>
    <div className={css.workspace}>
    <button onClick={()=>run(()=>api.download("/import/template"))}>Download template</button>
    {feedback}
    {!result && <Form submit="Preview rows" onSave={async (_,fd)=>{set(null);set(await api.post("/import/preview",fd));}}>
      <Input type="file" name="file" accept=".xlsx" required/>
    </Form>}
    {batch && <>
      <p>{["CREATE","REVIEW","INVALID"].map(k=>k+" · "+batch.rows.filter(r=>r.action===k).length).join(" / ")}</p>
      <button onClick={()=>run(()=>api.download("/import/"+batch.id+"/errors"))}>Download errors and review rows</button>
      {result?<><Facts values={result}/><button onClick={close}>Done</button></>:
        <Form key={batch.id} submit="Import selected rows" onSave={async (_,fd)=>{
          const rows=fd.getAll("rows").map(Number);
          if(!rows.length) throw Error("Select at least one row.");
          const matches=Object.fromEntries(rows.filter(n=>fd.get("match-"+n)).map(n=>[n,Number(fd.get("match-"+n))]));
          commit(await api.post("/import/"+batch.id+"/commit",{rows,matches}));
        }}>
          <p>Check the rows to import. Leave a possible match blank to send the selected row for review.</p>
          <div className={css.scroll}>{batch.rows.map(r=><div key={r.number}>
            <Input name="rows" type="checkbox" value={r.number}
              label={[r.number,r.name,r.person?.email,r.person?.mobile,r.action,r.error].join(" ")}
              defaultChecked={r.action==="CREATE"} disabled={r.action==="INVALID"}/>
            {config.rights?.match!==false && !!r.options?.length && <Input name={"match-"+r.number}
              label="Confirm existing profile" choices={r.options.map(id=>[id,r.match_labels?.[id]||"Candidate #"+id])}/>}
          </div>)}</div>
        </Form>}
    </>}
    </div></DataImportModal>}
  </>;
}

function History({api,base,person:p,refresh,config}) {
  const path="/candidates/"+p.id;
  const [offer,open]=useState(null);
  const {run,feedback}=useAction();
  return <div className={css.stack}>
    <PersonForm {...{person:p,api,refresh}}/>
    <p>PDF or Word résumé up to {config.config?.resume_mb||10} MB</p>
    <Form submit="Upload résumé" onSave={async (_,fd)=>{await api.post(path+"/resume",fd);refresh();}}>
      <Input type="file" name="file" accept=".pdf,.docx" required/>
    </Form>
    {config.admin && <Form submit={p.hold?"Release retention hold":"Place retention hold"} onSave={async v=>{
      await api.post(path+"/hold",{...v,hold:!p.hold}); refresh();
    }}><Input name="reason" label="Policy reason" required/></Form>}
    <h4>Timeline</h4>
    <Load path={base+path+"/timeline"}>{events=><Rows items={events.map(e=>({
      at:dateTime(e.at),action:e.action,by:e.actor,application:e.application,reason:e.reason}))}/>}</Load>
    <h4>Application history</h4>{feedback}
    <Load path={base+path+"/history"}>{items=>items.map(s=><section key={s.id} className={css.box}>
      <p>{dateTime(s.at)} · {s.source} via {s.channel} · {s.status}</p>
      <Facts values={s.answers.answers||{}}/>
      {s.answers.first_touch && <details><summary>Source history</summary>
        <Facts values={{first_touch:s.answers.first_touch,last_touch:s.answers.last_touch}}/>
      </details>}
      {s.matched && config.rights?.match!==false && <details>
        <summary>Correct a mistaken match</summary>
        <p>Provide verified contact details for the distinct person. This keeps the original profile and moves this submission to a new candidate.</p>
        <Form submit="Separate submission" onSave={async v=>{
          await api.post("/reviews/"+s.id+"/separate",{...v,candidate_id:p.id});refresh();
        }}>
          <Input name="email" type="email"/><Input name="mobile"/><Input name="reason" required/>
        </Form>
      </details>}
      {s.application_id && config.rights?.offer!==false && <>
        <button onClick={()=>open(offer===s.id?null:s.id)}>Offer history</button>
        {offer===s.id && <Offers {...{base,api,refresh}} applicationId={s.application_id}/>}
      </>}
      {s.files.map(f=><div className={css.row} key={f.id}>
        {READABLE_FILES.includes(f.status) && <Preview api={api} id={f.id} label={"Preview "+f.field}/>}
        <button disabled={!READABLE_FILES.includes(f.status)} onClick={()=>run(()=>api.download("/files/"+f.id))}>
        {f.field} · {fileLabel(f.status)}</button></div>)}
    </section>)}</Load>
  </div>;
}

function CandidateRows({people,...props}) {
  const {recordId}=useParams();
  const [selected,select]=useState(Number(recordId)||null);
  const selection=useSelection(people);
  if(!people.length)return <p>No candidates found.</p>;
  return <>
    <Actions items={people} selection={selection} scope="candidates" {...props}/>
    {people.map(p=><section className={css.box} key={p.id}>
      <div className={css.row}>{selection.check(p)}<strong>{p.name}</strong>{p.email} {p.mobile}
        <span>{p.source}</span>{p.tags?.map(t=><span key={t} className={css.pill}>{t}</span>)}
        <button onClick={()=>select(selected===p.id?null:p.id)}>{selected===p.id?"Close":"View record"}</button>
      </div>
      <Preview api={props.api} id={p.resume_id}/>
      {selected===p.id && <History {...props} person={p}/>}
    </section>)}
  </>;
}

export default function Candidates(props) {
  const {base,api,refresh,config}=props;
  const {recordId}=useParams();
  const single=recordId && "/candidates?candidate_id="+encodeURIComponent(recordId);
  const [filters,setFilters]=useState({}), [offset,page]=useState(0);
  const change=(k,value)=>{setFilters({...filters,[k]:value});page(0);};
  const filterCount = Object.entries(filters).filter(([key, value]) => key !== "q" && value).length;
  const settled=useDebounced(filters);
  const query=new URLSearchParams(Object.entries(settled).filter(([,v])=>v));
  query.set("offset",offset);
  if(single) return <Load key={single} path={base+single}>{people=><CandidateRows people={people} {...props}/>}</Load>;
  return <Load path={base+"/candidate-filters"}>{choices=><>
    <div className={css.box}>
      <details><summary>Add candidate</summary><PersonForm {...props} jobs={choices.vacancies.filter(j=>j.status==="OPEN")}/></details>
      <Import {...props}/>
      {config.rights?.match!==false && <Load path={base+"/reviews"}>{rows=><details><summary>Review potential matches ({rows.length})</summary>
        {rows.map(r=><Form key={r.id} submit={null} onSave={async(v,_,decision)=>{
          await api.post("/reviews/"+r.id,{...v,candidate_id:v.candidate_id||null,decision}); refresh();
        }}>
          <Facts values={r.person}/>
          <Input name="candidate_id" label="Matching candidate" choices={r.options.map(p=>[p.id,[p.name,p.email,p.mobile].join(" · ")])}/>
          <Input name="reason" required/><div className={css.row}><button value="LINK">Link</button><button value="DISMISS">Dismiss</button></div>
        </Form>)}</details>}</Load>}
    </div>
    <div className={css.box}>
      <Input name="q" type="search" label="Name, contact, employer or tag" value={filters.q||""} onChange={e=>change("q",e.target.value)}/>
      <details>
        <summary>More filters{filterCount > 0 && " (" + filterCount + ")"}</summary>
        <Filters {...{filters,change,config,choices}}/>
      <div className={css.grid}>
        {["experience_min","experience_max"].map(k=><Input key={k} name={k} type="number" min="0" step="any"
          value={filters[k]||""} onChange={e=>change(k,e.target.value)}/>)}
        <Input name="hold" label="Retention" choices={[["true","On hold"],["false","No hold"]]}
          value={filters.hold||""} onChange={e=>change("hold",e.target.value)}/>
      </div>
      </details>
      {(filterCount > 0 || filters.q) && <button onClick={()=>{setFilters({});page(0);}}>Clear filters</button>}
    </div>
    <Load path={base+"/candidates?"+query}>{people=><>
      <CandidateRows people={people} {...props}/>
      <div className={css.row}><button disabled={!offset} onClick={()=>page(offset-50)}>Previous</button>
        <button disabled={people.length<50} onClick={()=>page(offset+50)}>Next</button></div>
    </>}</Load>
  </>}</Load>;
}
