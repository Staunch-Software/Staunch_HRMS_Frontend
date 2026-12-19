import React, { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { css, dateTime, Facts, Form, Input, Load, options, Rows, title, useAction } from "./Controls";
import { Actions, Filters, Preview, useSelection } from "./RecruitmentActions";
import { RecordForm } from "./Prejoin";

function Schedule({config, api, refresh, application, meeting}) {
  const create = !!application;
  const [round,setRound]=useState("");
  const preset=application?.plan?.find(r=>String(r.number)===round);
  return <details><summary>{create?"Schedule interview":"Reschedule"}</summary>
    <Form submit={create?"Schedule round":"Change time"} onSave={async (v,fd)=>{
      const {interviewers, title, template, ...schedule}=v;
      schedule.starts_at=new Date(schedule.starts_at).toISOString();
      if (create) await api.post("/applications/"+application.id+"/interviews",{
        ...schedule,title,...(preset?{round_number:preset.number,mode:preset.mode}:{}),interviewers:fd.getAll("interviewers").map(Number)
      });
      else await api.post("/interviews/"+meeting.id,{version:meeting.version,action:"RESCHEDULED",schedule});
      refresh();
    }}>
      <div className={css.grid}>
        {create && <>
          {!!application.plan?.length && <>
            <Input name="template" label="Required round · leave blank for an additional round"
              choices={application.plan.map(r=>[r.number,r.number+" · "+r.title])}
              value={round} onChange={e=>setRound(e.target.value)}/>
            {preset && <p>{preset.criteria.join(" · ")} · Rate from 1 to {preset.rating_max}</p>}
          </>}
          <Input key={"title"+round} name="title" label="Round name" required defaultValue={preset?.title} readOnly={!!preset}/>
          <Input multiple name="interviewers" choices={options(config.members)} required/></>}
        <Input name="starts_at" label={"Start time · "+Intl.DateTimeFormat().resolvedOptions().timeZone} type="datetime-local" required/>
        <Input name="minutes" type="number" min="10" max="480" defaultValue="45" required/>
        <Input name="zone" label="Invitation time zone" defaultValue={meeting?.zone||config.config?.timezone||"Asia/Kolkata"} required/>
        <Input key={"mode"+round} name="mode" choices={["OFFICE","VIRTUAL","PHONE"]} disabled={!!preset}
          defaultValue={preset?.mode||meeting?.mode||""} required/>
        <Input name="location" label="Place, phone or meeting URL" defaultValue={meeting?.location} required/>
        {config.admin && <Input name="override" label="Conflict override reason"/>}
      </div>
    </Form>
  </details>;
}

export function Interviews(props) {
  const {api, base, config, refresh, portal}=props;
  const [view,setView]=useState("");
  return <><Input label="Interview filter" name="view" choices={["UPCOMING","MY_FEEDBACK_DUE","DONE","CANCELLED","NO_SHOW"]}
    value={view} onChange={e=>setView(e.target.value)}/>
    <Load path={base+"/interviews"+(portal?"?mine=true":"")}>{all=>{
    const rows=all.filter(m=>!view || (view==="UPCOMING"?["CONFIRMED","RESCHEDULED","SCHEDULED"].includes(m.status)
      :view==="MY_FEEDBACK_DUE"?m.can_score:m.status===view));
    return rows.length ? rows.map(m=>{
    const path="/interviews/"+m.id;
    return <article className={css.box} key={m.id}>
      <div className={css.row}><h3>{m.name} · {m.title}</h3><span className={css.pill}>{title(m.status)}</span></div>
      <p>{[m.starts_at,m.ends_at].map(d=>new Date(d).toLocaleString(config?.config?.locale||"en-IN",
        {timeZone:m.zone||config?.config?.timezone})).join(" – ")} {m.zone} · {title(m.mode)} · {m.location}</p>
      {!portal && ["SCHEDULED","RESCHEDULED","CONFIRMED"].includes(m.status) && <>
        <Schedule {...props} meeting={m}/>
        <Form submit={null} onSave={async(v,_,action)=>{
          await api.post(path,{...v,action,version:m.version}); refresh();
        }}>
          <Input name="reason" label="Reason for cancellation or no-show"/>
          <div className={css.row}>{["CONFIRMED","DONE","CANCELLED","NO_SHOW"].map(a=>
            <button value={a} key={a}>{title(a)}</button>)}</div>
        </Form>
      </>}
      {(m.can_score||m.can_revise) && <details open={!!m.can_score}><summary>{m.can_revise?"Revise my feedback":"My scorecard"}</summary>
        <Form submit={m.can_revise?"Save revision":"Submit feedback"} onSave={async v=>{
        const ratings=Object.fromEntries(m.criteria.map((name,i)=>[name,Number(v["r"+i])]));
        await api.post(path+"/feedback",{ratings,comments:v.comments,recommendation:v.recommendation,
          ...(m.can_revise?{revision:m.revisions,reason:v.reason}:{})});refresh();
      }}>
        <div className={css.grid}>{m.criteria.map((name,i)=><Input key={name} label={name} name={"r"+i}
          choices={Array.from({length:m.rating_max||5},(_,n)=>String(n+1))} defaultValue={m.own_score?.ratings[name]} required/>)}</div>
        <Input type="area" name="comments" defaultValue={m.own_score?.comments} required/>
        <Input name="recommendation" choices={["Strong yes","Yes","No","Strong no"]} defaultValue={m.own_score?.recommendation} required/>
        {m.can_revise && <Input name="reason" label="Reason for revision" required/>}
      </Form></details>}
      {m.scores.map(s=><details key={s.user_id}><summary>
        {config?.members?.find(x=>x.id===s.user_id)?.name || "Interviewer "+s.user_id} · {s.feedback?"Submitted":"Pending or private"}
      </summary>{s.feedback && <Facts values={s.feedback}/>}</details>)}
    </article>;
  }) : <p>No matching interviews.</p>;}}</Load></>;
}

function Breakup({data}) {
  return <div className={css.box}><strong>{data.group} · Annual CTC ₹{data.annual_cost}</strong>
    <Rows items={data.lines}/><Facts values={data.totals}/></div>;
}

function Salary({config, api, refresh, application, pay, path}) {
  const [preview,set]=useState(null);
  const defaults=pay?.offer?.profile||{};
  return <Form submit={null} onSave={async(v,_,action)=>{
    const {pay_group_id,location_id,annual_ctc,joining_date,expires_on,terms,reason,effective_from,extra,...fields}=v;
    const profile=Object.fromEntries(Object.entries(fields).filter(([,value])=>value!==""));
    if(extra) profile.extra=JSON.parse(extra);
    const payload=pay?{effective_from,profile,pay_group_id,reason}:
      {profile,pay_group_id,location_id,annual_ctc,joining_date,expires_on,terms,version:application.version};
    const url=pay?path+"/pay":"/applications/"+application.id+"/offer";
    if(action!=="save" || preview?.key!==JSON.stringify(payload)){
      set({data:await api.post(url+"-preview",payload), key:JSON.stringify(payload)});
    } else {await api.post(pay?url:url+"s",payload);refresh();}
  }}>
    <div className={css.grid}>
      <Input name="pay_group_id" label="Pay group" choices={options(config.groups.filter(g=>config.config.pay_groups.includes(g.id)))} defaultValue={pay?.pay_group_id||""} required/>
      {pay ? <Input name="effective_from" type="date" defaultValue={pay.effective_from} required/> : <>
        <Input name="location_id" label="Work location" choices={options(config.locations.filter(l=>config.config.locations.includes(l.id)))} required/>
        <Input name="annual_ctc" label="Annual CTC (INR)" type="number" step="0.01" min="0" required/>
        <Input name="joining_date" type="date" required/><Input name="expires_on" type="date" required/>
      </>}
      {["monthly_salary","daily_wage","fixed_monthly_amount","pf_cap","skill_level","pf_applicable","esi_applicable"].map(k=>
        <Input key={k} name={k} defaultValue={String(defaults[k]??"")} choices={k.endsWith("applicable")?["true","false"]:null}/>)}
    </div>
    <Input name="extra" label="Additional formula inputs (JSON)" defaultValue={JSON.stringify(defaults.extra||{})}/>
    {pay ? <Input name="reason" label="How were component differences resolved?"/> :
      <Input type="area" name="terms" defaultValue={config.config.terms}/>}
    {preview && (pay?<><h4>Approved offer</h4><Breakup data={preview.data.original}/><h4>Effective calculation</h4>
      <Breakup data={preview.data.current}/>{preview.data.changed && <p>Differences require a resolution note.</p>}</>:
      <><Breakup data={preview.data.breakup}/><p>{preview.data.within_budget?"Within the approved range":"Outside the approved range"}</p></>)}
    <div className={css.row}><button value="preview">Calculate preview</button>
      {preview && <button value="save" className={css.primary}>{pay?"Save pay profile":"Create offer draft"}</button>}</div>
    <small>Changed inputs refresh the preview before saving.</small>
  </Form>;
}

function Application({app,select,...props}) {
  const {api,refresh}=props;
  return <article className={css.box}>
    <div className={css.row}>{select}<strong>{app.name}</strong><span className={css.pill}>{title(app.stage)}</span></div>
    <p>{app.job} · {app.source} · {props.config.recruiters?.find(r=>r.id===app.owner_id)?.name||"Unassigned"}</p>
    {app.tags?.length>0 && <p>{app.tags.join(" · ")}</p>}
    <Preview api={api} id={app.resume_id}/>
    {app.can_reopen && <Form submit="Reopen application" onSave={async v=>{
      await api.post("/applications/"+app.id+"/move",{...v,stage:"REOPEN",version:app.version}); refresh();
    }}><Input name="reason" label="Reason to reopen" required/></Form>}
    {!!app.moves.length && <Form submit="Move" onSave={async v=>{
      await api.post("/applications/"+app.id+"/move",{...v,version:app.version}); refresh();
    }}>
      <div className={css.grid}><Input name="stage" label="Next stage" choices={app.moves} required/>
        <Input name="reason" list={"reasons-"+app.id}/><datalist id={"reasons-"+app.id}>
          {props.config.config?.rejection_reasons?.map(r=><option key={r} value={r}/>)}</datalist></div>
    </Form>}
    {app.stage==="INTERVIEW" && <Schedule {...props} application={app}/>}
    {props.config.rights?.offer!==false && ["SELECTED","OFFER"].includes(app.stage) && <details><summary>Prepare offer or revision</summary><Salary {...props} application={app}/></details>}
    <details><summary>Stage history</summary><Rows items={app.history.map(e=>({...e,at:dateTime(e.at)}))}/></details>
  </article>;
}

function ApplicationList({results,board,search,...props}) {
  const [filters,setFilters]=useState({});
  const [drag,setDrag]=useState(null);
  const {feedback,run,busy}=useAction();
  const apps=results.filter(a=>[a.name,a.job,a.stage,a.source,...(a.tags||[])].join(" ").toLowerCase().includes(search.toLowerCase())
    && Object.entries(filters).every(([k,v])=>!v||(k==="tag"?
      a.tags?.some(t=>t.toLowerCase()===v.trim().toLowerCase()):String(a[k])===v)));
  const selection=useSelection(apps);
  const stages=Array.from(new Set(results.flatMap(a=>[a.stage,...a.moves])));
  const choices={stages,sources:Array.from(new Set(results.map(a=>a.source).filter(Boolean))),
    vacancies:Array.from(new Map(results.filter(a=>a.opening_id).map(a=>[a.opening_id,{id:a.opening_id,name:a.job}])).values())};
  const card=a=><div key={a.id} draggable={board&&!!a.moves.length&&!busy}
    onDragStart={e=>{e.dataTransfer.setData("text/plain",String(a.id));setDrag(a);}} onDragEnd={()=>setDrag(null)}>
    <Application app={a} select={selection.check(a)} {...props}/></div>;
  return <>
    <Filters choices={choices} filters={filters} change={(k,v)=>setFilters({...filters,[k]:v})} config={props.config}/>
    {feedback}
    {!apps.length?<p>No matching applications.</p>:<>
      <Actions items={apps} selection={selection} scope="applications" {...props}/>
      {board?<><p>Drag a card to a highlighted stage. Use Move to record a reason or change the stage with the keyboard.</p>
        <div className={css.board}>{stages.map(stage=>{
          const active=drag?.moves.includes(stage)&&!["REJECTED","WITHDRAWN","HOLD"].includes(stage);
          return <section className={css.lane} key={stage} aria-current={active?"true":undefined}
            onDragOver={e=>{if(active)e.preventDefault();}}
            onDrop={e=>{
              e.preventDefault();
              if(!active||busy)return;
              const app=drag;
              setDrag(null);
              run(async()=>{await props.api.post("/applications/"+app.id+"/move",{stage,version:app.version});props.refresh();});
            }}><h3>{title(stage)}</h3>{apps.filter(a=>a.stage===stage).map(card)}</section>;
        })}</div></>:apps.map(card)}
    </>}
  </>;
}

export function Pipeline(props) {
  const [board,toggle]=useState(false);
  const [search,filter]=useState("");
  const [params,change]=useSearchParams();
  const opening=params.get("opening");
  return <>
    <div className={css.row}>
      <button onClick={()=>toggle(!board)}>Show {board?"list":"board"}</button>
      {opening && <button onClick={()=>change({company:params.get("company")})}>All vacancies</button>}
      <Link to={"../candidates?company="+props.company.id} relative="path">Add candidate</Link>
    </div>
    <Input name="filter" label="Filter candidates, vacancies or stages" type="search" value={search} onChange={e=>filter(e.target.value)}/>
    <Load path={props.base+"/applications"+(opening?"?opening_id="+encodeURIComponent(opening):"")}>{results=>
      <ApplicationList {...props} results={results} board={board} search={search}/>}</Load>
  </>;
}

const actions={DRAFT:["SUBMIT","CANCEL"],PENDING:["APPROVE","REJECT"],APPROVED:["SEND","CANCEL"],SENT:["ACCEPT","NEGOTIATE","DECLINE","CANCEL"]};

export function Offers({base,api,refresh,applicationId}) {
  const {run,feedback}=useAction();
  return <>{feedback}<Load path={base+"/offers"}>{all=>{
    const rows=applicationId?all.filter(o=>o.application_id===applicationId):all;
    return rows.length?rows.map(o=>{
    const path="/offers/"+o.id;
    const snapshot=o.snapshot;
    return <article key={o.id} className={css.box}>
      <div className={css.row}><h3>{snapshot.candidate} · {snapshot.title}</h3>
        <span className={css.pill}>{title(o.status)} · v{o.revision}</span></div>
      <p>₹{o.annual_ctc} per year · Expires {o.expires_on} · Starts {o.joining_date}</p>
      {snapshot.breakup && <details><summary>Salary and terms</summary><Breakup data={snapshot.breakup}/><p>{snapshot.terms}</p></details>}
      {o.status==="PENDING" && o.approval_route && <p>Approval step {o.approval_route.indexOf(o.current_approver)+1} of {o.approval_route.length}</p>}
      {o.has_pdf && <button onClick={()=>run(()=>api.download(path+"/letter"))}>Download offer PDF</button>}
      {actions[o.status] && (o.status!=="PENDING"||o.can_approve) &&
        <Form submit={null} onSave={async(v,_,action)=>{await api.post(path,{...v,action,version:o.version});refresh();}}>
          {o.status==="APPROVED" && <Input type="email" name="verified_email" label="Confirm candidate email before sending"/>}
          <Input name="reason" label="Reason or evidence of candidate response"/>
          <div className={css.row}>{actions[o.status].map(a=><button key={a} value={a}>{title(a)}</button>)}</div>
        </Form>}
      <details><summary>History</summary><Rows items={o.history.map(e=>({...e,at:dateTime(e.at)}))}/></details>
    </article>;
  }):<p>Prepare the first offer from a selected application in Pipeline.</p>;}}</Load></>;
}

function Onboarding({r,...props}) {
  const path="/prejoin/"+r.id;
  const {base,api,refresh}=props;
  const [preview,setPreview]=useState(null);
  const [revision,updateVersion]=useState(r.version);
  const [code,changeCode]=useState("");
  return <div className={css.stack}>
    {r.employee_id ? <Load path={base+path+"/pay"}>{pay=><>
      <strong>Employee {pay.employee_id} · {pay.status}</strong>
      {!pay.current_group && <Salary {...props} pay={pay} path={path}/>}
    </>}</Load> : !["NO_SHOW","CANCELLED"].includes(r.status) && <>
      <Form submit="Apply action" onSave={async v=>{
        await api.post(path+"/review",{...v,version:revision,planned_date:v.planned_date||null}); refresh();
      }}>
        <div className={css.grid}>
          <Input name="action" choices={["RESEND","REVOKE","DEFER","NO_SHOW","CANCELLED"]} required/>
          <Input name="planned_date" type="date" label="New date for deferral"/><Input name="reason"/>
        </div>
      </Form>
      <RecordForm id={r.id} staff api={api} base={base} onChange={current=>{setPreview(null);updateVersion(current.version);}}/>
      {props.config.rights?.offer!==false && <Form submit="Preview joining" onSave={async()=>{
        const value=code.trim();
        const result=await api.get(path+"/preview"+(value?"?employee_code="+encodeURIComponent(value):""));
        changeCode(result.employee_code);
        setPreview(result);
      }}>
        <Input name="employee_code" label="Employee code (leave blank to generate)" maxLength={30}
          value={code} onChange={e=>{changeCode(e.target.value);setPreview(null);}}/>
      </Form>}
      {preview && <div className={css.box}>
        <Facts values={{remaining:preview.remaining,planned_date:preview.planned_date,mapping:preview.mapping,offer:preview.offer}}/>
        <Form submit="Confirm joining and create employee" onSave={async()=>{
          await api.post(path+"/join",{confirmed:true,version:preview.version,joining_date:preview.planned_date,employee_code:preview.employee_code}); refresh();
        }}>
          <Input name="confirm" label="I confirm the employee joined on the indicated date" type="checkbox" required/>
        </Form>
      </div>}
    </>}
  </div>;
}

export function Joiners(props) {
  const {recordId}=useParams();
  const [id,select]=useState(Number(recordId)||null);
  return <Load path={props.base+"/prejoin"}>{rows=>rows.length ? rows.map(r=>
    <article key={r.id} className={css.box}>
      <div className={css.row}>
        <strong>{r.name} · {r.title}</strong>{r.planned_date}<span className={css.pill}>{title(r.status)}</span>
        {(!r.employee_id||props.config.rights?.offer!==false) && <button onClick={()=>select(r.id===id?null:r.id)}>{r.id===id?"Close":r.employee_id?"Pay profile":"Review"}</button>}
      </div>
      {r.id===id && <Onboarding r={r} {...props}/>}
    </article>):<p>Accepted offers will appear here.</p>}</Load>;
}
