import React, { useEffect, useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { css, Form, Input, keyForRequest, Load, publicApi, title } from "./Controls";
import Turnstile, { resetTurnstile } from "./Turnstile";

function touch(params) {
  let referrer="";
  try { if(document.referrer) referrer=new URL(document.referrer).origin; } catch {}
  return {source:(params.get("source")||"").slice(0,100),
    campaign:(params.get("utm_campaign")||params.get("campaign")||"").slice(0,120),referrer};
}

function journey(slug,job,params) {
  const key="careers:"+slug+":"+(job||"listing");
  const current=touch(params);
  const fresh={first_touch:current,last_touch:current};
  try {
    const previous=JSON.parse(sessionStorage.getItem(key)||"null");
    const result=previous?.first_touch && previous?.last_touch ?
      {first_touch:previous.first_touch,last_touch:current.source||current.campaign?current:previous.last_touch}:fresh;
    sessionStorage.setItem(key,JSON.stringify(result));
    return result;
  } catch { return fresh; }
}

function Apply({path, job, site, traffic}) {
  const [key] = useState(keyForRequest);
  const [sent, setSent] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const fields=site.optional_fields||["company","experience"];
  if (sent) return <div className={css.notice} role="status">Thank you. Your application was received. Reference {sent}</div>;
  return <section className={css.box}>
    <h2>Apply for {job.title}</h2>
    <Form submit="Send application" onSave={async values => {
      const answers = Object.fromEntries(job.questions.map(({label, type}, i) => {
        const value = values["answer" + i];
        return [label, !value ? "" : type === "number" ? Number(value) : type === "boolean" ? value === "yes" : value];
      }));
      const form = new FormData();
      const {name, email, mobile, resume} = values;
      if(resume?.size > (site.resume_mb||10)*1024*1024) throw Error("This résumé exceeds the file limit.");
      const optional=Object.fromEntries(fields.filter(k=>values[k]).map(k=>[k,values[k]]));
      form.append("resume", resume);
      form.append("payload", JSON.stringify({key, version:job.version, consent:!!values.consent, notice:site.notice,
        person:{name, email, mobile, ...optional}, answers, source:traffic.last_touch.source,...traffic}));
      if (site.captcha_site_key && !captcha) throw Error("Complete the verification check first.");
      try {
        const result = await publicApi(path + "/apply", form, undefined, undefined, captcha);
        setSent(result.reference || key.slice(-8));
      } catch (error) {
        setCaptcha(""); resetTurnstile();
        throw error;
      }
    }}>
      <div className={css.grid}>
        <Input name="name" label="Full name" required autoComplete="name"/>
        <Input name="email" type="email" required autoComplete="email"/>
        <Input name="mobile" type="tel" required autoComplete="tel"/>
        {fields.includes("company") && <Input name="company" label="Current employer"/>}
        {fields.includes("experience") && <Input name="experience" label="Years of experience" type="number" min="0" step="0.1"/>}
        {fields.includes("notice_days") && <Input name="notice_days" label="Notice period in days" type="number" min="0" max="730"/>}
        <Input name="resume" label={"Résumé · PDF or DOCX, up to "+(site.resume_mb||10)+" MB"} type="file" accept=".pdf,.docx" required/>
      </div>
      {job.questions.map((q,i) => <Input key={q.label} name={"answer"+i} label={q.label} required={q.required}
        type={q.type === "number" ? "number" : "text"} choices={q.type === "boolean" ? ["yes","no"] : null}/>)}
      <p className={css.copy}>{site.privacy}</p>
      <Input name="consent" type="checkbox" label="I agree to the use of my details for recruitment as described above." required/>
      <Turnstile siteKey={site.captcha_site_key} action="apply" onToken={setCaptcha}/>
    </Form>
  </section>;
}

function Site({site, slug, job, path}) {
  const [search, setSearch] = useState("");
  const [filters,setFilters]=useState({});
  const list = site.items.filter(j => [j.title,j.city,j.skills].join(" ").toLowerCase().includes(search.toLowerCase()) &&
    Object.entries(filters).every(([key,value])=>!value || j[key]===value));
  const home = "/careers/" + slug;
  const [params] = useSearchParams();
  const [traffic] = useState(()=>journey(slug,job,params));
  const query=new URLSearchParams();
  if(traffic.last_touch.source) query.set("source",traffic.last_touch.source);
  if(traffic.last_touch.campaign) query.set("utm_campaign",traffic.last_touch.campaign);
  useEffect(() => {
    document.head.querySelector('script[data-job]')?.remove();
    const previous = document.title;
    document.title = (job ? site.items[0].title : "Careers") + " · " + site.company;
    return () => { document.title = previous; };
  }, [job, site]);
  const banner = site.banner ? {backgroundImage:"linear-gradient(90deg,#1d1d20fa,#1d1d2080),url(" + JSON.stringify(site.banner) + ")",backgroundSize:"cover"} : {};
  return <div className={css.content} style={{"--brand":site.color}}>
    {job && <Link to={home}>← All jobs</Link>}
    <header className={css.hero} style={banner}>
      {site.logo && <img src={site.logo} referrerPolicy="no-referrer" alt={site.company}/>}
      <h1>{job ? site.items[0].title : "Careers at " + site.company}</h1>
      <p>{job ? site.company : site.introduction}</p>
    </header>
    {!job && <><h2>Open positions ({list.length})</h2><div className={css.grid}>
      <Input name="search" type="search" label="Search by role, city or skill" value={search} onChange={e=>setSearch(e.target.value)}/>
      {["city","workplace_type","employment_type"].map(k=><Input key={k} name={k} choices={Array.from(new Set(site.items.map(j=>j[k]).filter(Boolean))).sort()}
        value={filters[k]||""} onChange={e=>setFilters({...filters,[k]:e.target.value})}/>)}
    </div></>}
    {!list.length && <div className={css.noResults} role="status">
      <p>{site.items.length ? "No openings match this search." : "There are no open positions at the moment."}</p>
      {!!site.items.length && <button type="button" onClick={()=>{setSearch("");setFilters({});}}>Clear filters</button>}
    </div>}
    {list.map(item => <article className={css.box} key={item.slug}>
      {!job && <h2><Link className={css.jobLink} to={{pathname:home + "/" + item.slug,search:query.toString()}}>{item.title}<ArrowUpRight size={21} aria-hidden="true"/></Link></h2>}
      <div className={css.row}><span className={css.pill}><MapPin size={14} aria-hidden="true"/>{[item.city, item.country].filter(Boolean).join(", ")}</span>
        {title(item.workplace_type)} · {title(item.employment_type)} · {item.experience_min}–{item.experience_max} years
        {item.deadline && <small>Apply by {item.deadline}</small>}</div>
      {job && <>
        <script type="application/ld+json">{JSON.stringify({"@context":"https://schema.org","@type":"JobPosting",
          title:item.title,description:item.description,datePosted:item.posted,validThrough:item.deadline,
          hiringOrganization:{"@type":"Organization",name:site.company,logo:site.logo},
          jobLocation:{"@type":"Place",address:{"@type":"PostalAddress",addressLocality:item.city,addressCountry:item.country}}
        }).replace(/</g,"\\u003c")}</script>
        {["description","skills","qualifications","benefits"].map(k=>item[k] &&
          <section key={k}><h3>{title(k)}</h3><p className={css.copy}>{item[k]}</p></section>)}
      </>}
    </article>)}
    {job && <Apply traffic={traffic} site={site} path={path} job={list[0]}/>}
    {site.benefits && <section><h2>Benefits</h2><p className={css.copy}>{site.benefits}</p></section>}
    {site.contact && <footer>{site.contact}</footer>}
  </div>;
}

export default function Careers() {
  const {slug, job} = useParams();
  const path = "/careers/" + slug + "/jobs" + (job ? "/" + job : "");
  return <main className={css.workspace + " " + css.public}>
    {slug ? <Load path={"/public" + path}>{site => <Site key={path+window.location.search} {...{site,slug,job,path}}/>}</Load> :
      <Load path="/public/careers/domain">{result => <Navigate to={{pathname:"/careers/" + result.slug,search:window.location.search}} replace/>}</Load>}
  </main>;
}
