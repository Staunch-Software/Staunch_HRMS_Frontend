import React, { useState } from "react";
import { css, dateTime, Facts, Form, Input, Load, options, Rows, scope, services, title, useAction } from "./Controls";
import { Interviews, Joiners, Offers, Pipeline } from "./Hiring";
import { ApplyFilters } from "./RecruitmentActions";
import Candidates from "./Candidates";
import { Preferences } from "./Publishing";

export const screens={dashboard:"Overview",candidates:"Candidates",applications:"Pipeline",
  interviews:"Interviews",offers:"Offers",prejoin:"Joining",integrations:"Channels",careers:"Careers & settings"};

function FailedMail({base,api,refresh}) {
  const [offset,page]=useState(0);
  return <section className={css.box}>
    <h3>Failed candidate emails</h3>
    <p>Check the mail service before retrying. Each message goes back into the queue for a fresh recipient and expiry check.</p>
    <Load path={base+"/deliveries?offset="+offset}>{rows=><>
      <Rows items={rows.map(r=>({id:r.id,queued:dateTime(r.queued),attempts:r.attempts,
        action:<Form submit="Retry delivery" onSave={async()=>{await api.post("/deliveries/"+r.id+"/retry",{});refresh();}}/>
      }))}/>
      <div className={css.row}><button disabled={!offset} onClick={()=>page(offset-50)}>Previous</button>
        <button disabled={rows.length!==50} onClick={()=>page(offset+50)}>Next</button></div>
    </>}</Load>
  </section>;
}

function Reports({base,config,api}) {
  const [query,apply]=useState("");
  const [open,toggle]=useState(false);
  const {run,busy,feedback}=useAction();
  const path="/reports?"+query;
  const values=new URLSearchParams(query);
  return <details className={css.box} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>Filter reports and export</summary>
    {open && <Load path={base+"/reports"}>{choices=><>
      <ApplyFilters query={query} setQuery={apply} key={query}>
        <Input name="department_id" label="Department" choices={options(config.departments||[])} defaultValue={values.get("department_id")||""}/>
        <Input name="opening_id" label="Vacancy" choices={options(choices.jobs)} defaultValue={values.get("opening_id")||""}/>
        <Input name="location" choices={choices.locations} defaultValue={values.get("location")||""}/>
        <Input name="source" label="Primary source" choices={choices.sources} defaultValue={values.get("source")||""}/>
        <Input name="from_date" label="Received from" type="date" defaultValue={values.get("from_date")||""}/>
        <Input name="to_date" label="Received through" type="date" defaultValue={values.get("to_date")||""}/>
      </ApplyFilters>
      <p>Dates include the whole UTC day. Stages show the current status of applications received in this period.
        Multiple submissions can belong to one application. Costs require confirmed spending and all applications for the vacancy.</p>
      {feedback}
      <Load path={base+path}>{data=><>
        {config.rights?.export && <button disabled={busy} onClick={()=>run(()=>api.download(path+(query?"&":"")+"export=true"))}>
          Export filtered workbook</button>}
        <div className={css.grid}>{Object.entries(data.summary).map(([k,v])=>
          <div key={k} className={css.stat}><span>{k}</span><strong>{v??"—"}</strong></div>)}</div>
        <h4>Vacancy performance and spending</h4>
        <Rows items={data.positions.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v??"—"])))}/>
        <h4>Source performance</h4><Rows items={data.performance}/>
        <div className={css.grid}>
          <Rows items={Object.entries(data.stages).map(([stage,applications])=>({stage,applications}))}/>
          <Rows items={Object.entries(data.channels).map(([channel,submissions])=>({channel,submissions}))}/>
        </div>
      </>}</Load>
    </>}</Load>}
  </details>;
}

function Dashboard({base,config,screen,api,refresh}) {
  const [offset,page]=useState(0);
  return <Load path={base+"/dashboard"}>{data=><>
    {screen==="dashboard" ? <>
      <div className={css.grid}>{Object.entries(data.metrics).map(([label,value])=>
        <section className={css.stat} key={label}><span>{label}</span><strong>{value??"—"}</strong></section>)}</div>
      <div className={css.grid}>
        <section className={css.box}><h3>Current pipeline</h3><Rows items={Object.entries(data.stages).map(([stage,count])=>({stage:title(stage),count}))}/></section>
        <section className={css.box}><h3>Source performance</h3>
          <Rows items={Object.entries(data.sources).map(([source,applications])=>({source,applications,joined:data.hires[source]||0}))}/>
        </section>
      </div>
      <Reports {...{api,base,config}}/>
      {!!data.pending.length && <div className={css.box}>Pay profiles pending for employee IDs {data.pending.join(", ")}</div>}
      {config.admin && data.metrics["Failed candidate emails"]>0 &&
        <FailedMail base={base} api={api} refresh={refresh}/>}
      {(config.admin||config.rights?.audit) && <section className={css.box}>
        <h3>Activity log</h3><Load path={base+"/audit?offset="+offset}>{rows=><>
          <Rows items={rows.map(r=>({...r,at:dateTime(r.at)}))}/>
          <div className={css.row}><button disabled={!offset} onClick={()=>page(offset-100)}>Previous</button>
            <button disabled={rows.length!==100} onClick={()=>page(offset+100)}>Next</button></div>
        </>}</Load>
      </section>}
    </> : <section className={css.box}><h3>Channel status</h3>
      <p>Manage manual listings, approved provider actions and closures from Vacancies.</p>
      <Load path={base+"/channels"}>{result=><>
        <Rows items={result.boards.map(b=>({channel:b.name,access:b.enabled?"Authorized":"Manual only",actions:b.supported.join(", ")}))}/>
        <h4>Delivery history</h4>
        <Rows items={result.operations.map(o=>({vacancy:o.opening_id,channel:o.channel,action:o.action,state:o.state,
          result:o.result,attempts:o.attempts,retry:config.admin && ["BLOCKED","REVIEW","DEAD"].includes(o.state) ?
            <Form submit="Reconcile" onSave={async()=>{await api.post("/channels/"+o.id+"/retry",{});refresh();}}/> : "—"}))}/>
      </>}</Load>
      <Rows items={data.channels.map(c=>({...c,updated:dateTime(c.updated)}))}/>
    </section>}
  </>}</Load>;
}

const pages={dashboard:Dashboard,candidates:Candidates,applications:Pipeline,interviews:Interviews,
  offers:Offers,prejoin:Joiners,careers:Preferences,integrations:Dashboard};

export default function Workspace({company,screen,portal}) {
  const [version,update]=useState(0);
  const [notice,notify]=useState("");
  const base=scope(company.id);
  const Component=pages[screen];
  const props={company,screen,base,portal,api:services(base),refresh(message){
    notify(message||"Changes saved.");update(n=>n+1);
  }};
  return <section className={css.workspace}>
    {notice && <div role="status" className={css.notice}>{notice}</div>}
    {portal && company.role==="MANAGER" && <details className={css.box}>
      <summary>My vacancies and candidates</summary>
      <Load path={base+"/manager-applications"} refresh={version}>{rows=>rows.length ?
        rows.map(r=><article className={css.box} key={r.id}>
          <h3>{r.candidate} · {r.vacancy}</h3><p>{title(r.stage)}</p>
          {r.feedback.map((f,i)=><Facts key={i} values={f}/>)}
        </article>):<p>No candidates yet.</p>}</Load>
    </details>}
    {portal ? <Interviews key={version} {...props}/> :
      <Load path={base+"/settings"} refresh={version}>{config=>screen==="offers"&&config.rights?.offer===false?<p>Offer access is restricted for your account.</p>:<Component key={version} config={config} {...props}/>}</Load>}
  </section>;
}
