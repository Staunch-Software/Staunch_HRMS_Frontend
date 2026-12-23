import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BriefcaseBusiness, CalendarClock, Files, UserCheck, Users } from "lucide-react";
import { title } from "./Controls";
import styles from "./HiringOverview.module.css";

const highlights = [
  ["Open vacancies", BriefcaseBusiness, "openings"],
  ["Applications", Files, "applications"],
  ["Unique applicants", Users, "candidates"],
  ["Positions filled", UserCheck, "prejoin"],
];
const colors = ["#ffb361", "#85c8ec", "#ffdb50", "#b5a5ef", "#77dac6", "#9fcd87", "#ffc1c2"];
const standard = ["APPLIED", "INTERVIEW", "SELECTED", "OFFER", "PREJOIN", "JOINED"];
const outcomes = ["HOLD", "REJECTED", "WITHDRAWN", "NO_SHOW", "DECLINED"];

function Pipeline({ rows, href, stages }) {
  const keys = Object.keys(stages);
  const custom = keys.filter(key => !standard.includes(key) && !outcomes.includes(key));
  const columns = ["APPLIED", ...custom, ...standard.slice(1), ...outcomes.filter(key => keys.includes(key))];
  return <section className={styles.panel}>
    <header><h3>Hiring pipeline</h3><Link to={href} aria-label="Open pipeline"><ArrowUpRight size={18}/></Link></header>
    {rows.length === 0 ? <p>No vacancies to display.</p> :
      <div className={styles.flow} role="region" aria-label="Applications by current stage" tabIndex={0}>
        <table style={{minWidth: 172 + columns.length * 76}}>
          <thead><tr><th scope="col">Vacancy</th>{columns.map(key =>
            <th key={key} scope="col">{title(key)}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">
              <Link to={href + "&opening=" + row.id}>{row.title}</Link>
              <small>{title(row.status)} · {row.filled} of {row.target} filled</small>
            </th>
            {columns.map((key, index) => <td key={key} data-stage={title(key)}>
              <span style={{"--stage": colors[index % colors.length]}} data-empty={!row.stages[key]}>
                {row.stages[key] || 0}
              </span>
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>}
  </section>;
}

function Sources({ sources, hires }) {
  const rows = Object.entries(sources).sort((a,b) => b[1] - a[1]);
  const total = rows.reduce((sum,[,count]) => sum + count,0);
  let cumulative = 0;
  const stops = rows.map(([,count], index) => {
    const start = cumulative;
    cumulative += 100 * count / (total || 1);
    return colors[index % colors.length] + " " + start + "% " + cumulative + "%";
  });
  return <section className={styles.panel}>
    <header><h3>Candidate sources</h3></header>
    {!total ? <p>No applications yet.</p> : <div className={styles.sources}>
      <div className={styles.donut} style={{background:"conic-gradient("+stops.join(",")+")"}}>
        <div><strong>{total}</strong>Applications</div>
      </div>
      <div className={styles.legend}>
        {rows.map(([source, count], index) => <div key={source}>
          <span style={{background:colors[index % colors.length]}} />
          <strong>{source || "Unspecified"}</strong>
          <span>{count} applied · {hires[source] || 0} joined</span>
        </div>)}
      </div>
    </div>}
  </section>;
}

function Schedule({ entries, href }) {
  return <section className={styles.panel}>
    <header><h3>Upcoming interviews</h3><Link to={href} aria-label="Open interviews"><ArrowUpRight size={18}/></Link></header>
    {!entries.length ? <div className={styles.empty}><CalendarClock size={24} aria-hidden="true"/>No upcoming interviews</div> :
      <ul className={styles.meetings}>
        {entries.map(meeting => {
          const start = new Date(meeting.starts_at);
          return <li key={meeting.id}>
            <time dateTime={meeting.starts_at}>{start.toLocaleDateString(undefined,{month:"short"})}<strong>{start.getDate()}</strong></time>
            <div><strong>{meeting.title}</strong>
              <small>{start.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",timeZoneName:"short"})} · {meeting.vacancy}</small>
            </div>
          </li>;
        })}
      </ul>}
  </section>;
}

export default function HiringOverview({ data, company }) {
  const href = page => "/app/recruitment/" + page + "?company=" + company.id;
  const { metrics, pipeline = [], stages = {}, upcoming = [], sources = {}, hires = {} } = data;
  const other = Object.entries(metrics).filter(([label]) => !highlights.some(([name]) => name === label));
  return <div className={styles.overview}>
    <div className={styles.tiles}>
      {highlights.map(([label, Icon, page]) => <Link key={label} className={styles.tile} to={href(page)}>
        <span>{label}</span><i><Icon size={18} aria-hidden="true"/></i>
        <strong>{metrics[label] ?? "—"}</strong>
      </Link>)}
    </div>
    <div className={styles.columns}>
      <Pipeline rows={pipeline} href={href("applications")} stages={stages}/>
      <Schedule entries={upcoming} href={href("interviews")} />
      <Sources sources={sources} hires={hires} />
      <section className={styles.panel}>
        <header><h3>Hiring activity</h3></header>
        <div className={styles.activity}>
          {["Approvals pending", "Feedback pending", "Joining in 7 days", "Acceptance rate (%)"].map(key =>
            <div key={key}><span>{key.replace(" (%)","")}</span>
              <strong>{metrics[key] == null ? "—" : metrics[key] + (key.endsWith("(%)") ? "%" : "")}</strong></div>)}
        </div>
      </section>
    </div>
    <details className={styles.more}>
      <summary>All hiring metrics and delivery status</summary>
      <div className={styles.metrics}>{other.map(([label, value]) =>
        <div key={label}><span>{label}</span><strong>{value ?? "—"}</strong></div>)}</div>
    </details>
  </div>;
}
