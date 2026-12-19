import React, { useState } from "react";
import { Link } from "react-router-dom";
import { css, Form, Input, Load, options, scope, services, title, useAction } from "./Controls";

function Questions({initial}) {
  const [questions,set] = useState(initial);
  return <div className={css.stack}>
    <h4>Screening questions</h4>
    {questions.map((q,i)=><div className={css.row} key={i}>
      <Input name={"q"+i} label="Question" required value={q.label} onChange={e=>set(questions.map((x,j)=>i===j?{...x,label:e.target.value}:x))}/>
      <Input name={"type"+i} label="Response" choices={["text","number","boolean"]} required value={q.type}
        onChange={e=>set(questions.map((x,j)=>i===j?{...x,type:e.target.value}:x))}/>
      <Input name={"required"+i} type="checkbox" label="Required" checked={q.required}
        onChange={e=>set(questions.map((x,j)=>i===j?{...x,required:e.target.checked}:x))}/>
      <button type="button" onClick={()=>set(questions.filter((_,j)=>j!==i))}>Remove</button>
    </div>)}
    <input type="hidden" name="questions" value={JSON.stringify(questions)}/>
    <button type="button" onClick={()=>set([...questions,{label:"",type:"text",required:false}])}>Add question</button>
  </div>;
}

const fields = "title description city country workplace_type employment_type salary_min salary_max experience_min experience_max skills qualifications benefits deadline visibility".split(" ");

function Manage({job, pub, settings, base, path, done}) {
  const api = services(base);
  const {run,feedback,busy}=useAction();
  const {revision,approved,pending,postings} = pub;
  const actions = [];
  if(pending && settings.admin) actions.push("APPROVE","REJECT");
  if(!pending && ["DRAFT","PAUSED","OPEN","APPROVED"].includes(job.status) && job.version!==approved) actions.push("SUBMIT");
  if(!pending && job.status==="APPROVED") actions.push("OPEN");
  if(job.status==="OPEN") actions.push("PAUSE","CLOSE");
  if(["PAUSED","CLOSED"].includes(job.status)) actions.push("REOPEN");
  if(job.status==="PAUSED") actions.push("CLOSE");
  if(["PENDING","DRAFT","APPROVED"].includes(job.status)) actions.push("CANCEL");
  if(settings.admin && ["CANCELLED","REJECTED"].includes(job.status)) actions.push("REOPEN");
  if(["CLOSED","FILLED"].includes(job.status)) actions.push("ARCHIVE");
  const share = async data=>{await api.post(path+"/share",data); done();};
  return <div className={css.workspace}>
    <h3>Vacancy revision {job.version}</h3>
    <p>Approved revision {approved || "—"} · Awaiting approval {pending || "—"} · {job.filled_count} of {job.target_count} filled</p>
    {pub.proposed_count!==job.target_count && pub.proposed_count && <p>Proposed positions {pub.proposed_count}</p>}
    <p>{job.currency} {job.salary_min} – {job.salary_max} · {job.experience_min}–{job.experience_max} years</p>
    {pub.questions.map(q=><p key={q.label}>{q.label} · {q.type}{q.required?" · Required":""}</p>)}
    {pub.reason && <p>{pub.reason}</p>}
    {!!actions.length && <Form submit={null} onSave={async ({reason},_,action)=>{
      await api.post(path+"/lifecycle",{revision,action,reason}); done();
    }}>
      <Input name="reason" label="Reason for rejection, pause or closure"/>
      <div className={css.row}>{actions.map(a=><button key={a} value={a}>{a==="SUBMIT"?"Submit for approval":title(a)}</button>)}</div>
    </Form>}
    {!pending && ["OPEN","DRAFT","PAUSED","APPROVED"].includes(job.status) && <details><summary>Edit as new revision</summary>
      <Form submit="Save new revision" onSave={async v=>{
        const values=Object.fromEntries(fields.map(k=>[k,v[k]]));
        await api.put(path+"/version",{revision,...values,target_count:Number(v.target_count),questions:JSON.parse(v.questions)}); done();
      }}>
        <div className={css.grid}>{fields.map(k=><Input key={k} name={k} defaultValue={job[k]}
          choices={({visibility:["PUBLIC","INTERNAL"],workplace_type:["REMOTE","HYBRID","ONSITE"]})[k]}
          type={k==="deadline"?"date":k==="description"?"area":"text"} readOnly={k==="employment_type"}/>)}</div>
        <Input name="target_count" type="number" min={job.target_count} defaultValue={pub.proposed_count||job.target_count}
          label="Positions within the approved headcount and budget" required/>
        <Questions initial={pub.questions}/>
      </Form>
    </details>}
    <Link to={"/app/recruitment/applications?company="+settings.tenant+"&opening="+job.id}>View pipeline</Link>
    <h3>Publishing channels</h3>
    <Load path={base+"/channels"}>{data=>data.boards.filter(b=>b.enabled).map(board=>
      <Form key={board.name} submit="Queue approved action" onSave={async v=>{
        await api.post(path+"/channel",{version:approved,action:v.action,channel:board.name,authorize_charge:!!v.charge});
        done();
      }}>
        <Input name="action" label={board.name} required choices={board.supported.map(a=>[a,title(a)+(board.free.includes(a)?"":" · charge approval required")])}/>
        {settings.admin && <Input name="charge" type="checkbox" label="I authorize the applicable charge or credit for this action"/>}
      </Form>)}</Load>
    {postings.map(p=><div key={p.channel} className={css.box}>
      <strong>{p.channel}</strong> · {title(p.confirmed)} · Target {title(p.desired)}
      <p>Revision {p.version} · Updated {new Date(p.updated).toLocaleString()} {p.external_id && " · "+p.external_id}</p>
      <p><a href={p.share_url} target="_blank" rel="noreferrer">Open tracking link</a></p>
      <div className={css.row}>
        {pub.public_copy && p.desired==="LIVE" && <button disabled={busy} onClick={()=>run(()=>navigator.clipboard.writeText(
          [pub.public_copy.title,pub.public_copy.city,pub.public_copy.description,"Apply by "+pub.public_copy.deadline,p.share_url].join("\n\n")),
          "Approved job description copied")}>Copy job description</button>}
        <button disabled={busy} onClick={()=>run(()=>navigator.clipboard.writeText(p.share_url),"Link copied")}>Copy link</button>
        {p.url && <a href={p.url} rel="noreferrer" target="_blank">View listing</a>}
        {p.confirmed==="MANUAL" && p.desired!=="LIVE" && <button onClick={()=>run(()=>share({action:"CONFIRM_CLOSED",channel:p.channel}))}>Confirm external closure</button>}
      </div>
    </div>)}
    {feedback}
    {settings.admin && pub.public_copy && <details>
      <summary>Confirmed advertising cost · {pub.spend==null?"Unknown":pub.public_copy.currency+" "+pub.spend}</summary>
      <p>Enter the total already paid for this vacancy across all channels. No charge will be made.</p>
      <Form submit="Record cost" onSave={async v=>{
        await api.put(path+"/spend",{evidence:v.evidence,amount:v.amount||null,revision});done();
      }}>
        <Input name="amount" label={"Actual spend in "+pub.public_copy.currency+" · leave blank if unknown"} type="number" step="0.01" min="0" defaultValue={pub.spend??""}/>
        <Input name="evidence" label="Invoice or correction reference" required maxLength="150"/>
      </Form>
    </details>}
    {job.status==="OPEN" && <Form submit="Update manual sharing" onSave={v=>share({...v,url:v.url||null})}>
      <p>LinkedIn and Naukri use manual sharing until partner access is approved.</p>
      <div className={css.grid}>
        <Input name="channel" choices={["LINKEDIN","NAUKRI"]} required/>
        <Input name="action" choices={[["LINK","Create tracking link"],["RECORD","Record published listing"]]} required/>
        <Input name="url" type="url" label="Published listing URL"/>
      </div>
    </Form>}
  </div>;
}

export function Publication({tenantId,job,done}) {
  const base=scope(tenantId), path="/openings/"+job.id;
  return <Load path={base+"/settings"}>{settings=><Load path={base+path+"/publication"}>
    {pub=><Manage {...{job,pub,base,path,done}} settings={{...settings,tenant:tenantId}}/>}
  </Load>}</Load>;
}

function RoundTemplates({settings:s}) {
  const [items,setItems]=useState(()=>(s.config.rounds||[]).map(r=>({...r,criteria:r.criteria.join("\n")})));
  const change=(i,patch)=>setItems(items.map((item,j)=>j===i?{...item,...patch}:item));
  return <section className={css.stack}>
    <h3>Interview templates</h3>
    <p>Use a department default or a complete set of rounds for one designation. Designation rounds take precedence. Existing interview plans stay unchanged.</p>
    {items.map((r,i)=><fieldset key={i} className={css.box}>
      <legend>Round {r.number} · {r.title || "New round"}</legend>
      <div className={css.grid}>
        <Input label="Department" choices={options(s.departments)} required value={r.department_id}
          onChange={e=>change(i,{department_id:e.target.value,designation_id:""})}/>
        <Input label="Designation · blank for department default"
          choices={options(s.designations.filter(p=>p.department_id===Number(r.department_id)))}
          value={r.designation_id||""} onChange={e=>change(i,{designation_id:e.target.value})}/>
        <Input label="Round number" type="number" min="1" max="30" required value={r.number} onChange={e=>change(i,{number:e.target.value})}/>
        <Input label="Round name" required value={r.title} onChange={e=>change(i,{title:e.target.value})}/>
        <Input label="Interview mode" choices={["OFFICE","PHONE","VIRTUAL"]} required value={r.mode} onChange={e=>change(i,{mode:e.target.value})}/>
        <Input label="Highest rating · scale starts at 1" type="number" required min="2" max="10" value={r.rating_max} onChange={e=>change(i,{rating_max:e.target.value})}/>
      </div>
      <Input label="Ordered criteria · one per line" type="area" value={r.criteria} required onChange={e=>change(i,{criteria:e.target.value})}/>
      <button type="button" onClick={()=>setItems(items.filter((_,j)=>j!==i))}>Remove round</button>
    </fieldset>)}
    <input type="hidden" name="rounds" value={JSON.stringify(items.map(r=>({...r,designation_id:r.designation_id||null,
      criteria:r.criteria.split("\n").map(x=>x.trim()).filter(Boolean)})))}/>
    <div><button type="button" onClick={()=>setItems([...items,{number:1,title:"",department_id:"",mode:"OFFICE",
      rating_max:5,criteria:s.config.criteria.join("\n")}])}>Add interview round</button></div>
  </section>;
}

export function Preferences({config:s,api,refresh}) {
  const c=s.config;
  const [route,setRoute]=useState(s.config.offer_approvers||[]);
  const lists=["stages","criteria","documents","optional_documents","sources","rejection_reasons"];
  return <div className={css.box}>
    <div className={css.row}><h2>Company careers site</h2>{s.active && <a target="_blank" rel="noreferrer" href={"/careers/"+s.slug}>Visit careers site</a>}</div>
    <p>Hosted at /careers/{s.slug} · {s.active?"Active":"Inactive"}</p>
    {s.domain && <p>Custom host {s.domain} · {s.verified_until ? "Verification expires "+new Date(s.verified_until).toLocaleString() : "Pending DNS verification"}</p>}
    {s.admin ? <Form submit="Save company settings" onSave={async (v,fd)=>{
      const {active, ...config}=v;
      delete config.addApprover;
      for(const k of lists) config[k]=(config[k]||"").split("\n").map(x=>x.trim()).filter(Boolean);
      for(const k of ["pay_groups","locations"]) config[k]=fd.getAll(k).map(Number);
      for(const k of ["retention_days","logo","banner"]) config[k]=config[k]||null;
      config.allow_reapply=!!config.allow_reapply;
      config.staff_email=!!config.staff_email;
      config.staff_in_app=!!config.staff_in_app;
      config.offer_approvers=route;
      config.optional_fields=fd.getAll("optional_fields");
      config.rounds=JSON.parse(v.rounds);
      for(const k of ["export_users","audit_users","offer_users","match_users"]){
        const selected=fd.getAll(k);
        config[k]=selected.includes("all")?null:selected.map(Number);
      }
      await api.put("/settings",{config,active:!!active,version:s.version});refresh();
    }}>
      <Input type="checkbox" name="active" label="Enable public applications for approved vacancies" defaultChecked={s.active}/>
      <div className={css.grid}>
        {["logo","banner","color","contact"].map(k=><Input key={k} name={k} type={k==="color"?"color":["logo","banner"].includes(k)?"url":"text"} defaultValue={c[k]||""}/>)}
      </div>
      {["introduction","benefits","privacy","terms"].map(k=><Input key={k} name={k} type="area" defaultValue={c[k]}/>)}
      <h3>Regional settings and alerts</h3>
      <div className={css.grid}>
        <Input name="locale" label="Locale" defaultValue={c.locale||"en-IN"} placeholder="en-IN" required/>
        <Input name="timezone" label="Default time zone" defaultValue={c.timezone||"Asia/Kolkata"} required/>
        <Input type="checkbox" name="staff_email" label="Staff email alerts" defaultChecked={c.staff_email!==false}/>
        <Input type="checkbox" name="staff_in_app" label="Staff in-app alerts" defaultChecked={c.staff_in_app!==false}/>
      </div>
      <h3>Offer approval order</h3>
      <p>Leave empty to use the company HR approver. Each reviewer must have offer access.</p>
      <ol>{route.map(id=><li key={id}>{s.recruiters.find(u=>u.id===id)?.name||id}
        <button type="button" onClick={()=>setRoute(route.filter(v=>v!==id))}>Remove</button></li>)}</ol>
      <Input name="addApprover" label="Append reviewer" value="" choices={options((s.recruiters||[]).filter(u=>!route.includes(u.id)))}
        onChange={e=>{if(e.target.value)setRoute([...route,Number(e.target.value)]);}}/>
      <h3>Hiring defaults</h3>
      <div className={css.grid}>{lists.map(k=><Input name={k} key={k} label={(k==="documents"?"Required documents":title(k))+" · one per line"} type="area" defaultValue={(c[k]||[]).join("\n")}/>)}</div>
      <div className={css.grid}>
        <Input name="pay_groups" multiple choices={options(s.groups)} defaultValue={c.pay_groups.map(String)}/>
        <Input name="locations" multiple choices={options(s.locations)} defaultValue={c.locations.map(String)}/>
        <Input name="link_days" type="number" min="1" max="30" defaultValue={c.link_days} required/>
        <Input name="retention_days" type="number" min="1" max="3650" label="Approved retention days · blank disables erasure" defaultValue={c.retention_days||""}/>
      </div>
      <RoundTemplates settings={s}/>
      <h3>Application and upload policy</h3>
      <div className={css.grid}>
        <Input name="optional_fields" label="Optional application fields" multiple choices={["company","experience","notice_days"]} defaultValue={c.optional_fields}/>
        <Input name="resume_mb" label="Résumé limit in MB" type="number" min="1" max="10" required defaultValue={c.resume_mb||10}/>
        <Input name="document_mb" label="Pre-joining file limit in MB" type="number" min="1" max="5" required defaultValue={c.document_mb||5}/>
      </div>
      <h3>Recruiter permissions</h3>
      <p>The company administrator retains access. A blank selection limits that permission to the administrator.</p>
      <div className={css.grid}>{Object.entries({export_users:"Export reports",audit_users:"Read audit history",offer_users:"Offers and employee conversion",match_users:"Resolve candidate matches"}).map(([k,label])=>
        <Input key={k} name={k} label={label} multiple choices={[...(["offer_users","match_users"].includes(k)?[["all","All active recruiters"]]:[]),...options(s.recruiters)]}
          defaultValue={c[k]==null?["all"]:c[k].map(String)}/>)}</div>
      <p>When retention is enabled, maintenance anonymizes inactive, unheld candidates after this period. Joined employees are excluded.</p>
      <Input name="allow_reapply" type="checkbox" label="Allow reapplication after a closed application" defaultChecked={c.allow_reapply}/>
    </Form> : <p>The assigned HR approver manages these settings.</p>}
  </div>;
}
