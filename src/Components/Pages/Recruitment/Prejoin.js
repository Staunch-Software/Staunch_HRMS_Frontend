import React, { useEffect, useState } from "react";
import { Preview } from "./RecruitmentActions";
import Turnstile, { resetTurnstile } from "./Turnstile";
import { css, fileLabel, Form, Input, Load, publicApi, READABLE_FILES, title, useAction } from "./Controls";

export function Verification({record:r, api, reload, staff=false}) {
  const [values, set] = useState(r.draft);
  const [evidence, setEvidence] = useState("");
  const {run, feedback, busy} = useAction();
  const path = staff ? "/prejoin/" + r.id : "/me";
  const editable = ["INVITED","DRAFT","RETURNED"].includes(r.status);
  const reviewing = staff && ["SUBMITTED","RETURNED"].includes(r.status);
  const optional = k => r.optional_documents?.includes(k);
  const submittedDocs = r.checklist.filter(k => !optional(k) || r.files.some(d => d.field === k));
  const verified = k => r.reviews[k]?.status === "VERIFIED";
  const canEdit = k => editable && !verified(k) && (r.status !== "RETURNED" ||
    ["RETURNED","CORRECTED"].includes(r.reviews[k]?.status));
  function review(k) {
    const item = r.reviews[k];
    return <>
      {item && <p className={item.status === "RETURNED" ? css.error : css.notice}>{title(item.status)} {item.reason}</p>}
      {((reviewing && !item) || (staff && verified(k) && (reviewing || r.status==="VERIFIED"))) && <Form submit={null} onSave={async ({reason}, _, action) => {
        await api.post(path + "/review", {item:k, version:r.version, action, reason});
        reload();
      }}>
        <Input name="reason" label="Review note · required for corrections"/>
        <div className={css.row}>{!item && <button value="VERIFIED">Verify</button>}<button value="RETURNED">Return for correction</button></div>
      </Form>}
    </>;
  }
  return <div className={css.stack}>
    <div className={css.box}><h2>{r.name}</h2><p>{r.title} · {r.company}</p>
      <p>{r.email} · Joining {r.planned_date}</p>
      <span className={css.pill}>{title(r.status)} · {Object.keys(r.reviews).filter(verified).length} of {Object.keys(r.fields).length+submittedDocs.length} verified</span>
      {staff && editable && <Input name="evidence" label="Consent evidence for assisted entry" value={evidence} onChange={e=>setEvidence(e.target.value)}/>}
    </div>
    <nav className={css.steps} aria-label="Jump to section">{[...Object.keys(r.fields),"Documents"].map((section,i)=>
      <a href={"#section-"+r.id+"-"+i} onClick={e=>{e.preventDefault(); document.getElementById("section-"+r.id+"-"+i)?.focus();}} key={section}>
        {i+1}. {section}{verified(section)?" ✓":""}</a>)}</nav>
    <div className={staff?css.splitReview:css.stack}><div className={css.stack}>
    {Object.entries(r.fields).map(([section,fields],index) =>
      <section className={css.box} key={section} tabIndex={-1} id={"section-"+r.id+"-"+index}>
        <h3>{section}</h3>
        <div className={css.grid}>{fields.map(name => <Input key={name} name={name}
          type={["start_date","end_date","date_of_birth"].includes(name) ? "date" : "text"}
          label={title(name) + (r.required.includes(name) ? " *" : "")}
          value={values[name] || ""} readOnly={!canEdit(section)}
          onChange={e => set({...values,[name]:e.target.value})}/>)}</div>
        {review(section)}
      </section>)}
    </div><div className={css.stack}>
    <h3 tabIndex={-1} id={"section-"+r.id+"-"+Object.keys(r.fields).length}>Documents · PDF, JPEG or PNG up to {r.document_mb||5} MB</h3>
    {r.checklist.map(field => {
      const file = r.files.find(d => d.field === field);
      return <section key={field} className={css.box}>
        <div className={css.row}><strong>{field}{optional(field) && " (optional)"}</strong>{file && fileLabel(file.status, staff)}
          {staff && READABLE_FILES.includes(file?.status) && <Preview id={file.id} api={api} label="Preview document"/>}
          {staff && READABLE_FILES.includes(file?.status) && <button onClick={()=>run(()=>api.download("/files/"+file.id))}>Open document</button>}
        </div>
        {canEdit(field) && <Form submit={file ? "Replace" : "Upload"} onSave={async (_, form) => {
          if(form.get("file")?.size>(r.document_mb||5)*1024*1024) throw Error("Document exceeds the file limit.");
          if (staff) form.append("evidence", evidence);
          await api.post(path + "/files?" + new URLSearchParams({field,version:r.version}),form);
          reload(true);
        }}><Input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required/></Form>}
        {file && review(field)}
      </section>;
    })}
    </div></div>
    {feedback}
    {editable && <section className={css.box}>
      <p>{r.notice}</p>
      <Form submit="Submit for verification" onSave={async ({consent})=>{
        await api.put(path, {values, evidence, version:r.version, submit:true, consent:!!consent});
        reload();
      }}>
        <Input name="consent" type="checkbox" required label="I confirm the information is correct and agree to the declaration."/>
        <div className={css.row}><button type="button" disabled={busy} onClick={()=>run(async()=>{
          await api.put(path, {values,evidence,version:r.version});
          reload();
        },"Draft saved")}>Save draft</button><small>* Required at submission</small></div>
      </Form>
    </section>}
  </div>;
}

export function RecordForm({id, session, base, api, staff, onChange}) {
  const [record, set] = useState(null);
  const {run, feedback} = useAction();
  const path = staff ? "/prejoin/" + id : "/me";
  const full = staff ? base + path : "/public/prejoin/me";
  return <Load path={full} session={session}>{original => <>
    {feedback}
    <Verification staff={staff} record={record || original} api={api}
      reload={()=>run(async()=>{ const current=await api.get(path); set(current); onChange?.(current); }, "Changes saved")}/>
  </>}</Load>;
}

export default function Prejoin() {
  const [token] = useState(()=>window.location.hash.slice(1));
  const [session, setSession] = useState("");
  const [sent, setSent] = useState(false);
  const [siteKey, setSiteKey] = useState("");
  const [captcha, setCaptcha] = useState("");
  const {feedback,run,busy} = useAction();
  useEffect(()=>{
    window.history.replaceState(null,"",window.location.pathname);
    publicApi("/prejoin/captcha").then(r=>setSiteKey(r.site_key||"")).catch(()=>{});
  },[]);
  useEffect(()=>{
    if(!session) return undefined;
    const timer = setTimeout(()=>setSession(""), 7200000);
    return ()=>clearTimeout(timer);
  },[session]);
  const call = (path, body, method) => publicApi("/prejoin"+path,body,session,method);
  const api = {get:p=>call(p),post:(p,b)=>call(p,b),put:(p,b)=>call(p,b,"PUT")};
  return <main className={css.workspace+" "+css.public}>
    <div className={css.content}>
      <header className={css.hero}><h1>Pre-joining</h1><p>Complete your details before your first day.</p></header>
      {session ? <>
        <RecordForm api={api} session={session}/>
        <button onClick={()=>run(async()=>{await call("/logout",{});setSession("");setSent(false);})}>Sign out</button>
      </> : <section className={css.box}>
        <h2>Verify your email</h2>
        {token ? <>
          <Turnstile siteKey={siteKey} action="otp" onToken={setCaptcha}/>
          <button disabled={busy || (!!siteKey && !captcha)} onClick={()=>run(async()=>{
            try { await publicApi("/prejoin/otp",{token},undefined,undefined,captcha); setSent(true); }
            finally { setCaptcha(""); resetTurnstile(); }
          },"Check your email for a six-digit code. It expires in 10 minutes.")}>{sent?"Resend code":"Send verification code"}</button>
        </> : <p>Open the personal link in your invitation email.</p>}
        {sent && <Form submit="Verify and continue" onSave={async ({code})=>{
          const result=await publicApi("/prejoin/verify",{token,code});
          setSession(result.session);
        }}><Input name="code" label="Verification code" autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6}"/></Form>}
      </section>}
      {feedback}
    </div>
  </main>;
}
