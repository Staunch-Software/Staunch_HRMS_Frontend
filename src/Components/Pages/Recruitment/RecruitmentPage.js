import React, { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Briefcase, FilePlus2 } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState, Modal, Page, PageHeader, formatDate } from "../../../ui";
import {
  changeRequest, createOpening, createRequest, decideRequest, getRequest, listCompanies, listDepartments,
  listOpenings, listRequests, submitRequest, updateRequest,
} from "./recruitmentApi";
import { DecisionForm, OpeningForm, RequestForm, label } from "./RecruitmentForms";
import Workspace, { screens } from "./Workspace";
import { Form, Input, Load, scope } from "./Controls";
import { Publication } from "./Publishing";
import styles from "./Recruitment.module.css";

const PAGE_SIZE = 20;
const STATUS_FILTERS = ["DRAFT", "PENDING", "APPROVED", "RETURNED", "REJECTED", "CANCELLED"];
const STATUS_TONES = { PENDING: "warning", APPROVED: "success", RETURNED: "warning", REJECTED: "danger" };

function Status({ value }) {
  return <Badge tone={STATUS_TONES[value] || "neutral"}>{label(value)}</Badge>;
}

function useAsync(load, refresh = 0) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  useEffect(() => {
    let active = true;
    setState({ data: null, error: "", loading: true });
    load().then((data) => {
      if (active) setState({ data, error: "", loading: false });
    }).catch((err) => {
      if (active) setState({ data: null, error: err.message, loading: false });
    });
    return () => { active = false; };
  }, [load, refresh]);
  return state;
}

function Pager({ offset, total, onChange }) {
  if (total <= PAGE_SIZE && !offset) return null;
  return (
    <div className={styles.pager}>
      <span>{offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}</span>
      <Button size="sm" variant="secondary" disabled={!offset} onClick={() => onChange(offset - PAGE_SIZE)}>Previous</Button>
      <Button size="sm" variant="secondary" disabled={offset + PAGE_SIZE >= total} onClick={() => onChange(offset + PAGE_SIZE)}>Next</Button>
    </div>
  );
}

function Facts({ entries }) {
  return (
    <dl className={styles.facts}>
      {entries.map(([title, value]) => (
        <div key={title}><dt>{title}</dt><dd>{value || "—"}</dd></div>
      ))}
    </dl>
  );
}

function RequestDetails({ request, actions }) {
  const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: request.currency }).format;
  const { approvals } = request;
  return (
    <div className={styles.form}>
      <Status value={request.status} />
      <Facts entries={[
        ["Department", request.department_name], ["Hiring manager", request.hiring_manager_name],
        ["Hiring request type", label(request.request_type)], ["Employment type", label(request.employment_type)],
        ["Work location", request.work_location], ["Target joining date", formatDate(request.target_join_date)],
        ["Headcount allocated", `${request.allocated_count} of ${request.headcount}`],
        ["Annual budget allocated", `${currency(request.allocated_budget)} of ${currency(request.annual_budget)}`],
        ["Annual salary range", `${currency(request.salary_min)} – ${currency(request.salary_max)}`],
        ["Experience (years)", `${request.experience_min} – ${request.experience_max}`],
        ["Qualifications", request.qualifications], ["Skills", request.skills],
        ...(request.replacement_employee_name ? [["Replacement employee", request.replacement_employee_name]] : []),
        ["Hiring justification", request.justification],
      ]} />
      {approvals.length > 0 && (
        <section>
          <h3>Approval history</h3>
          <ol className={styles.history}>
            {approvals.map((step) => (
              <li key={`${step.revision}-${step.sequence}`}>
                <div className={styles.historyHeading}>
                  <strong>{label(step.role)}</strong>
                  <span>Revision {step.revision} · Step {step.sequence}</span>
                  {step.decision && <Status value={step.decision} />}
                  {step.decided_at && <span>{formatDate(step.decided_at)}</span>}
                </div>
                {step.reason && <p>{step.reason}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {actions}
    </div>
  );
}

function Openings({ tenantId }) {
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(null);
  const [revision, refresh] = useState(0);
  const state = useAsync(useCallback(() => listOpenings(tenantId, offset), [tenantId, offset]), revision);
  if (state.loading) return <p role="status">Loading vacancies…</p>;
  if (state.error) return <Alert tone="danger">{state.error}</Alert>;
  return (
    <>
      {state.data.items.length === 0 ? (
        <Card><EmptyState icon={Briefcase} title="No vacancies yet"
          text="Open an approved hiring request to create its first draft vacancy." /></Card>
      ) : (
        <Card className={styles.tableCard}>
          <div className={styles.tableScroll}>
            <table>
              <thead><tr><th>Vacancy</th><th>Location</th><th>Openings</th><th>Status</th></tr></thead>
              <tbody>
                {state.data.items.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <button type="button" className={styles.rowLink} onClick={() => setSelected(row)}>{row.title}</button>
                      <small>{row.code}</small>
                    </th>
                    <td>{row.city}</td><td>{row.target_count}</td><td><Status value={row.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager offset={offset} total={state.data.total} onChange={setOffset} />
        </Card>
      )}
      {selected && (
        <Modal open size="lg" title={selected.title} subtitle={selected.code} onClose={() => setSelected(null)}>
          <Facts entries={[
            ["Status", label(selected.status)], ["Location", `${selected.city}, ${selected.country}`],
            ["Workplace type", label(selected.workplace_type)], ["Employment type", label(selected.employment_type)],
            ["Openings", selected.target_count], ["Application deadline", formatDate(selected.deadline)],
            ["Intended visibility", label(selected.visibility)], ["Description", selected.description],
            ["Skills", selected.skills], ["Qualifications", selected.qualifications], ["Benefits", selected.benefits],
          ]} />
          <Publication tenantId={tenantId} job={selected} done={() => { setSelected(null); refresh(v=>v+1); }} />
        </Modal>
      )}
    </>
  );
}

function Requests({ tenantId, createVisible, onCloseCreate, onOpenings }) {
  const [dialog, setDialog] = useState(null);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [actionError, setActionError] = useState("");
  const [working, setWorking] = useState(false);
  const departments = useAsync(useCallback(() => listDepartments(tenantId), [tenantId]));
  const requests = useAsync(useCallback(() => listRequests(tenantId, {
    offset, q: search, ...(status ? { status } : {}),
  }), [tenantId, offset, search, status]), refresh);

  const refreshList = () => setRefresh((value) => value + 1);
  const show = (mode, request = selected) => {
    setActionError("");
    setSelected(request);
    setDialog(mode);
  };
  const openRequest = async (row) => {
    show("details", row);
    try {
      const latest = await getRequest(tenantId, row.id);
      setSelected((current) => current?.id === latest.id && current.version <= latest.version ? latest : current);
    } catch (err) {
      setActionError(err.message);
    }
  };
  const saved = (row, message) => {
    setFeedback(message);
    onCloseCreate();
    refreshList();
    show("details", row);
  };
  const close = () => {
    onCloseCreate();
    show(null, null);
  };
  const sendForApproval = async () => {
    setWorking(true);
    setActionError("");
    try {
      saved(await submitRequest(tenantId, selected.id, selected.version), "Hiring request submitted.");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setWorking(false);
    }
  };
  const open = createVisible ? "create" : dialog;
  const formAvailable = departments.data?.length > 0;
  const editor = open === "create" || open === "edit";
  const title = {
    create: "New hiring request", edit: "Revise hiring request", decision: "Record approval decision",
    opening: "Create draft vacancy", details: selected?.designation_name,
  }[open];

  return (
    <>
      <div className={styles.filters}>
        <label>Search requests<input type="search" value={search} placeholder="Request ID, department or designation"
          onChange={(event) => { setSearch(event.target.value); setOffset(0); }} /></label>
        <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setOffset(0); }}>
          <option value="">All statuses</option>
          {STATUS_FILTERS.map((value) => <option key={value} value={value}>{label(value)}</option>)}
        </select></label>
      </div>
      {feedback && <Alert tone="success" onClose={() => setFeedback("")}>{feedback}</Alert>}
      {requests.loading && <p role="status">Loading hiring requests…</p>}
      {requests.error && <Alert tone="danger" action={<Button variant="secondary" onClick={refreshList}>Retry</Button>}>{requests.error}</Alert>}
      {requests.data && (
        requests.data.items.length === 0 ? (
          <Card><EmptyState icon={Briefcase} title={search || status ? "No matching requests" : "No hiring requests yet"} /></Card>
        ) : (
          <Card className={styles.tableCard}>
            <div className={styles.tableScroll}>
              <table>
                <thead><tr><th>Hiring request</th><th>Department</th><th>Headcount</th><th>Status</th><th>Target joining</th></tr></thead>
                <tbody>
                  {requests.data.items.map((row) => (
                    <tr key={row.id}>
                      <th scope="row">
                        <button type="button" className={styles.rowLink} onClick={() => openRequest(row)}>{row.designation_name}</button>
                        <small>{row.code}</small>
                      </th>
                      <td>{row.department_name}</td><td>{row.headcount}</td>
                      <td><Status value={row.status} /></td><td>{formatDate(row.target_join_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager offset={offset} total={requests.data.total} onChange={setOffset} />
          </Card>
        )
      )}
      {open && (
        <Modal key={open} open size="lg" title={title}
          subtitle={selected && open !== "create" ? `${selected.code} · Revision ${selected.revision}` : undefined} onClose={close}>
          {editor && (
            departments.loading ? <p role="status">Loading departments…</p> :
              formAvailable ? (
                <RequestForm tenantId={tenantId} departments={departments.data}
                  request={open === "edit" ? selected : null} onCancel={() => open === "edit" ? show("details") : close()}
                  onSave={async (data) => {
                    const row = open === "edit" ? await updateRequest(tenantId, selected.id, { ...data, version: selected.version }) :
                      await createRequest(tenantId, data);
                    saved(row, open === "edit" ? "Hiring request revision saved." : "Hiring request draft saved.");
                  }} />
              ) : <Alert tone={departments.error ? "danger" : "info"}>
                {departments.error || "Your account does not have an active department for hiring requests."}
              </Alert>
          )}
          {open === "details" && selected && (
            <>
              {actionError && <Alert tone="danger" action={<Button variant="secondary" onClick={() => openRequest(selected)}>Refresh</Button>}>
                {actionError}
              </Alert>}
              <RequestDetails request={selected} actions={
                <div className={styles.actions}>
                  {selected.can_edit && <Button variant="secondary" onClick={() => show("edit")}>Revise request</Button>}
                  {selected.can_submit && <Button loading={working} onClick={sendForApproval}>Submit for approval</Button>}
                  {selected.can_decide && <Button onClick={() => show("decision")}>Record decision</Button>}
                  {selected.can_create_opening && <Button onClick={() => show("opening")}>Create draft vacancy</Button>}
                </div>
              } />
              {selected.approved_revision && selected.approved_revision!==selected.revision &&
                <p>Revision {selected.approved_revision} remains in effect until the proposed increase is approved.</p>}
              {selected.can_amend && <details><summary>Increase headcount or annual budget</summary>
                <Form submit="Save revision for approval" onSave={async v=>saved(await changeRequest(tenantId,selected.id,
                  {...v,action:"AMEND",version:selected.version}),"Revision saved. Submit it for approval.")}>
                  <Input name="headcount" type="number" label="Revised headcount" min="1" defaultValue={selected.headcount} required/>
                  <Input name="annual_budget" type="number" step="0.01" label="Revised annual budget" defaultValue={selected.annual_budget} required/>
                  <Input name="reason" label="Justification" required/>
                </Form>
              </details>}
              {(selected.can_cancel||selected.can_reopen) && <details><summary>{selected.can_reopen?"Reopen":"Cancel"} request revision</summary>
                <Form submit={selected.can_reopen?"Reopen for revision":"Confirm cancellation"} onSave={async v=>
                  saved(await changeRequest(tenantId,selected.id,{...v,action:selected.can_reopen?"REOPEN":"CANCEL",version:selected.version}),
                    "Request updated.")}>
                  <Input name="reason" required/>
                </Form>
              </details>}
            </>
          )}
          {open === "decision" && (
            <DecisionForm request={selected} onCancel={() => show("details")} onSave={async (data) =>
              saved(await decideRequest(tenantId, selected.id, data), "Approval decision recorded.")} />
          )}
          {open === "opening" && (
            <OpeningForm request={selected} onCancel={() => show("details")} onSave={async (data) => {
              await createOpening(tenantId, data);
              close();
              onOpenings();
            }} />
          )}
        </Modal>
      )}
    </>
  );
}

export default function RecruitmentPage({ portal = false, showOpenings = false, screen }) {
  const navigate = useNavigate();
  const {recordId}=useParams();
  const { data, loading, error } = useAsync(listCompanies);
  const [searchParams, setSearchParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const chosenCompany = data?.find((item) => item.id === Number(searchParams.get("company")));
  const company = chosenCompany || ((showOpenings || (screen && !portal)) && data?.find((item) => item.role === "HR")) || data?.[0];
  const canRecruit = !portal && company?.role === "HR";
  const openings = showOpenings && canRecruit;
  const active = screen && (canRecruit || (portal && screen === "interviews"));
  const base = "/app/recruitment";
  const companySearch = company ? `?company=${company.id}` : "";
  const changeCompany = (event) => {
    const id = Number(event.target.value);
    const next = data.find((item) => item.id === id);
    setCreating(false);
    if ((showOpenings || (screen && !portal)) && next.role !== "HR") {
      navigate({ pathname: `${base}/requests`, search: `?company=${id}` });
    } else {
      setSearchParams({ company: id });
    }
  };
  return (
    <Page>
      <PageHeader
        title={active ? screens[screen] : openings ? "Vacancies" : "Hiring requests"}
        subtitle={company?.name}
        actions={company && !active && !openings && ["HR","MANAGER"].includes(company.role) && (
          <Button variant="primary" iconLeft={FilePlus2} onClick={() => setCreating(true)}>New hiring request</Button>
        )}
      />
      {loading && <p role="status">Loading Recruitment…</p>}
      {error && <Alert tone="danger">{error}</Alert>}
      {data?.length === 0 && <Card><EmptyState icon={Briefcase} title="No Recruitment company access"
        text="HR can set up Recruitment in Settings > Recruitment > Team &amp; Approvals." /></Card>}
      {company && (
        <>
          {data.length > 1 && (
            <div className={styles.filters}>
              <label>Company<select value={company.id} onChange={changeCompany}>
                {data.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select></label>
            </div>
          )}
          {canRecruit && (
            <nav className={styles.tabs} aria-label="Recruitment">
              <NavLink to={{ pathname: `${base}/requests`, search: companySearch }}>Hiring requests</NavLink>
              <NavLink to={{ pathname: `${base}/openings`, search: companySearch }}>Vacancies</NavLink>
              {Object.entries(screens).map(([key,name])=><NavLink key={key} to={{pathname:base+"/"+key,search:companySearch}}>{name}</NavLink>)}
            </nav>
          )}
          {active ? <Workspace key={company.id+screen+(recordId||"")} {...{company,screen,portal}}/> : openings ?
            recordId ? <Load path={scope(company.id)+"/openings/"+encodeURIComponent(recordId)}>{job=>
              <Publication job={job} tenantId={company.id} done={()=>navigate({pathname:base+"/openings",search:companySearch})}/>}</Load>
            : <Openings key={company.id} tenantId={company.id} /> : (
            <Requests key={company.id} tenantId={company.id} createVisible={creating}
              onCloseCreate={() => setCreating(false)} onOpenings={() => navigate({ pathname: `${base}/openings`, search: companySearch })} />
          )}
        </>
      )}
    </Page>
  );
}
