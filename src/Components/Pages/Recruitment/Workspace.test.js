import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";

const {TextEncoder,TextDecoder}=require("util");
Object.assign(global,{TextEncoder,TextDecoder,crypto:require("crypto").webcrypto});
const {MemoryRouter,Routes,Route}=require("react-router-dom");
const Careers=require("./Careers").default;
const Prejoin=require("./Prejoin").default;
const Workspace=require("./Workspace").default;
const {apiGet,apiPostJson,apiPutJson,apiPostForm}=require("../../../services/apiClient");

jest.mock("../../../services/apiClient",()=>({DEFAULT_API_BASE_URL:"/api/v1",apiGet:jest.fn(),apiPostJson:jest.fn(),apiPutJson:jest.fn(),apiPostForm:jest.fn()}));
const response = value => ({ok:true,json:async()=>value});
const job = {title:"QA Engineer",city:"Chennai",country:"IN",slug:"qa",workplace_type:"ONSITE",employment_type:"FULL_TIME",
  questions:[],version:1,deadline:"2030-01-01"};
const site={company:"Alpha",items:[job],notice:1,privacy:"Test notice"};
const original=global.fetch;
afterEach(()=>{global.fetch=original;});
test("search and apply on the hosted site without HR credentials",async()=>{
  global.fetch=jest.fn().mockResolvedValue(response(site));
  render(<MemoryRouter initialEntries={["/careers/alpha?source=demo-link&utm_campaign=Summer"]}><Routes>
    <Route path="/careers/:slug?/:job?" element={<Careers/>}/>
  </Routes></MemoryRouter>);
  const search=await screen.findByRole("searchbox");
  fireEvent.change(search,{target:{value:"unmatched"}});
  expect(screen.queryByText(job.title)).toBeNull();
  fireEvent.click(screen.getByRole("button", {name:"Clear filters"}));
  expect(screen.getByRole("link", {name:job.title})).toBeInTheDocument();
  fireEvent.change(search,{target:{value:"chennai"}});
  fireEvent.click(screen.getByRole("link",{name:job.title}));
  const submit=await screen.findByRole("button",{name:"Send application"});
  fireEvent.submit(submit.closest("form"));
  expect(await screen.findByText(/application was received/)).toBeTruthy();
  expect(global.fetch.mock.calls.at(-1)[0]).toBe("/api/v1/public/careers/alpha/jobs/qa/apply");
  expect(global.fetch.mock.calls.at(-1)[1].headers.Authorization).toBeUndefined();
  const payload=JSON.parse(global.fetch.mock.calls.at(-1)[1].body.get("payload"));
  expect(payload.first_touch).toEqual(expect.objectContaining({source:"demo-link",campaign:"Summer"}));
  expect(payload.last_touch.source).toBe("demo-link");
});

test("personal link clears the URL and keeps the session in memory",async()=>{
  window.history.replaceState(null,"","/prejoin#test-link");
  global.fetch=jest.fn().mockResolvedValueOnce(response({site_key:""}))
    .mockResolvedValueOnce(response({ok:true})).mockResolvedValueOnce(response({session:"opaque"}))
    .mockResolvedValue(response({id:4,name:"Example",fields:{},reviews:{},draft:{},files:[],checklist:[],status:"VERIFIED"}));
  render(<Prejoin/>);
  expect(window.location.hash).toBe("");
  fireEvent.click(screen.getByText("Send verification code"));
  fireEvent.change(await screen.findByLabelText("Verification code"),{target:{value:"123456"}});
  fireEvent.click(screen.getByText("Verify and continue"));
  expect(await screen.findByText("Example")).toBeTruthy();
  expect(global.fetch.mock.calls[0][0]).toBe("/api/v1/public/prejoin/captcha");
  expect(global.fetch.mock.calls[2][0]).toBe("/api/v1/public/prejoin/verify");
  expect(global.fetch.mock.calls[3][1].headers["X-Prejoin-Session"]).toBe("opaque");
  expect(JSON.stringify(window.localStorage)).not.toContain("opaque");
});

test("company admin can requeue a failed candidate delivery",async()=>{
  apiGet.mockImplementation(async path=>{
    if(path.endsWith("/settings")) return {admin:true};
    if(path.endsWith("/dashboard")) return {metrics:{"Failed candidate emails":1},pending:[],stages:{},sources:{}};
    if(path.includes("/deliveries?")) return [{id:42,attempts:3,queued:"2026-12-18T08:30:00Z"}];
    return [];
  });
  apiPostJson.mockResolvedValue({ok:true});
  render(<MemoryRouter><Workspace company={{id:7}} screen="dashboard"/></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button",{name:"Retry delivery"}));
  await waitFor(()=>expect(apiPostJson).toHaveBeenCalledWith("/recruitment/tenants/7/deliveries/42/retry",{}));
});

test("pipeline move stays in the active company",async()=>{
  apiGet.mockImplementation(async path=>path.endsWith("/settings")?{}:[
    {id:6,name:"Example",stage:"APPLIED",moves:["SCREENING"],version:3,history:[]}]);
  apiPostJson.mockResolvedValue({ok:true});
  render(<MemoryRouter><Workspace company={{id:7}} screen="applications"/></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText("Next stage"),{target:{value:"SCREENING"}});
  fireEvent.click(screen.getByRole("button",{name:"Move"}));
  await waitFor(()=>expect(apiPostJson).toHaveBeenCalledWith("/recruitment/tenants/7/applications/6/move",
    {version:3,reason:"",stage:"SCREENING"}));
  expect(await screen.findByText("Changes saved.")).toBeTruthy();
});

test("pipeline sends only selected visible IDs and versions for a tag",async()=>{
  apiGet.mockImplementation(async path=>path.endsWith("/settings")?{recruiters:[]}:["Alpha","Beta"].map((name,i)=>({
    id:i+1,name,version:4,stage:"APPLIED",source:"Manual",job:"QA",moves:["SCREENING"],history:[]})));
  apiPostJson.mockResolvedValue([{id:1,status:"Updated"}]);
  render(<MemoryRouter><Workspace company={{id:7}} screen="applications"/></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button",{name:"Select visible"}));
  fireEvent.change(screen.getByRole("searchbox"),{target:{value:"Alpha"}});
  fireEvent.change(screen.getAllByLabelText("Tag").at(-1),{target:{value:"Senior"}});
  fireEvent.click(screen.getByText("Apply to selection"));
  await waitFor(()=>expect(apiPostJson).toHaveBeenCalledWith("/recruitment/tenants/7/bulk/applications",
    {action:"TAG",records:[{id:1,version:4}],value:"Senior"}));
  expect(await screen.findByText("#1 · Updated")).toBeTruthy();
});

test("a scorecard revision uses its saved scale and version",async()=>{
  apiGet.mockResolvedValue([{id:41,name:"Example",title:"Technical",starts_at:"2031-01-01",ends_at:"2031-01-02",
    status:"DONE",mode:"OFFICE",scores:[],criteria:["Analysis"],rating_max:10,can_revise:true,revisions:1,
    own_score:{ratings:{Analysis:8},comments:"Scored",recommendation:"Yes"}}]);
  apiPostJson.mockResolvedValue({});
  render(<MemoryRouter><Workspace company={{id:7}} portal screen="interviews"/></MemoryRouter>);
  fireEvent.click(await screen.findByText("Revise my feedback"));
  expect(screen.getByLabelText("Analysis").value).toBe("8");
  fireEvent.change(screen.getByLabelText("Analysis"),{target:{value:"10"}});
  fireEvent.change(screen.getByLabelText("Reason for revision"),{target:{value:"Transcription error"}});
  fireEvent.click(screen.getByText("Save revision"));
  await waitFor(()=>expect(apiPostJson).toHaveBeenCalledWith("/recruitment/tenants/7/interviews/41/feedback",
    {revision:1,reason:"Transcription error",ratings:{Analysis:10},comments:"Scored",recommendation:"Yes"}));
});

test("report filtering works without exposing export controls",async()=>{
  apiGet.mockImplementation(async path=>{
    if(path.endsWith("/settings"))return {departments:[],rights:{export:false}};
    if(path.endsWith("/dashboard"))return {metrics:{},sources:{},hires:{},pending:[],stages:{}};
    return {jobs:[],locations:["Chennai"],sources:[],summary:{"Unique applicants":2},positions:[],stages:{},channels:{},performance:[]};
  });
  render(<MemoryRouter><Workspace company={{id:7}} screen="dashboard"/></MemoryRouter>);
  fireEvent.click(await screen.findByText("Filter reports and export"));
  fireEvent.change(await screen.findByLabelText("Location"),{target:{value:"Chennai"}});
  fireEvent.click(screen.getByText("Apply filters"));
  await waitFor(()=>expect(apiGet).toHaveBeenCalledWith("/recruitment/tenants/7/reports?location=Chennai"));
  const reports = within(screen.getByText("Filter reports and export").closest("details"));
  const applicants = await reports.findByText("Unique applicants");
  expect(applicants.nextElementSibling).toHaveTextContent("2");
  expect(screen.queryByText("Export filtered workbook")).toBeNull();
});

test("an Excel match requires an explicit row and candidate choice",async()=>{
  apiGet.mockImplementation(async path=>{
    if(path.endsWith("/settings"))return {config:{},recruiters:[],rights:{match:true}};
    if(path.endsWith("/candidate-filters"))return {vacancies:[],sources:[],stages:[]};
    return [];
  });
  apiPostForm.mockResolvedValue({id:"batch1",rows:[{number:4,name:"Example",action:"REVIEW",
    options:[19],match_labels:{19:"Profile 19"}}]});
  apiPostJson.mockResolvedValue({matched:1});
  render(<MemoryRouter><Workspace company={{id:7}} screen="candidates"/></MemoryRouter>);
  fireEvent.click(await screen.findByText("Import Excel workbook"));
  fireEvent.submit(screen.getByText("Preview rows").closest("form"));
  const row=await screen.findByRole("checkbox",{name:/Example/});
  expect(row.checked).toBe(false);
  fireEvent.click(row);
  fireEvent.change(screen.getByLabelText("Confirm existing profile"),{target:{value:"19"}});
  fireEvent.click(screen.getByText("Import selected rows"));
  await waitFor(()=>expect(apiPostJson).toHaveBeenCalledWith("/recruitment/tenants/7/import/batch1/commit",
    {rows:[4],matches:{4:19}}));
  expect(await screen.findByText("Download errors and review rows")).toBeTruthy();
});

test("saving a company plan keeps the ordered scorecard and delegated roles",async()=>{
  const round={number:1,title:"QA",department_id:9,designation_id:20,criteria:["Planning","Design"],mode:"OFFICE",rating_max:7};
  apiGet.mockResolvedValue({version:3,active:true,admin:true,slug:"alpha",groups:[],locations:[],
    departments:[{id:9,name:"Engineering"}],designations:[{id:20,name:"QA",department_id:9}],
    recruiters:[{id:41,name:"Test recruiter"}],config:{rounds:[round],criteria:["Quality"],locations:[],pay_groups:[],
      audit_users:[41],match_users:[],offer_users:null,export_users:[],optional_fields:["experience"],privacy:"Privacy",terms:"Terms"}});
  apiPutJson.mockResolvedValue({});
  render(<MemoryRouter><Workspace company={{id:7}} screen="careers"/></MemoryRouter>);
  fireEvent.submit((await screen.findByText("Save company settings")).closest("form"));
  await waitFor(()=>expect(apiPutJson).toHaveBeenCalledWith("/recruitment/tenants/7/settings",
    {active:true,version:3,config:expect.objectContaining({rounds:[round],audit_users:[41],match_users:[],offer_users:null,locale:"en-IN",timezone:"Asia/Kolkata",staff_email:true,staff_in_app:true,offer_approvers:[]})}));
});

test("only a returned section can change while an unrelated section is pending",()=>{
  const { Verification }=require("./Prejoin");
  const record={id:33,name:"Candidate",status:"RETURNED",checklist:["Bank proof"],files:[],draft:{},
    required:[],fields:{Personal:["first_name"],Address:["city"]},reviews:{Personal:{status:"RETURNED"}}};
  render(<Verification record={record} api={{}} reload={jest.fn()}/>);
  expect(screen.getByLabelText("First name").readOnly).toBe(false);
  expect(screen.getByLabelText("City").readOnly).toBe(true);
  expect(screen.queryByText("Upload")).toBeNull();
});

test("editing the employee code invalidates the previous joining preview", async()=>{
  const row={id:4,version:1,status:"VERIFIED",name:"Sample hire",title:"Developer",email:"test@example.invalid",
    planned_date:"2026-12-01",fields:{},files:[],checklist:[],draft:{},reviews:{},required:[]};
  apiGet.mockImplementation(async path=>{
    if (path.endsWith("/settings")) return {rights:{offer:true}};
    if (path.endsWith("/prejoin")) return [row];
    if (path.includes("/preview")) return {version:1,employee_code:"HR999",planned_date:row.planned_date};
    return row;
  });
  const { Joiners }=require("./Hiring");
  const api={get:apiGet,post:jest.fn()};
  render(<MemoryRouter><Joiners api={api} base="/recruitment/tenants/7" config={{rights:{offer:true}}} refresh={jest.fn()}/></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button",{name:"Review"}));
  const code=await screen.findByLabelText(/Employee code/);
  fireEvent.change(code,{target:{value:"HR999"}});
  fireEvent.click(screen.getByText("Preview joining"));
  expect(await screen.findByText("Confirm joining and create employee")).toBeTruthy();
  fireEvent.change(code,{target:{value:"HR991"}});
  expect(screen.queryByText("Confirm joining and create employee")).toBeNull();
});


test("vacancy counts and interview links stay in the selected company", async () => {
  apiGet.mockImplementation(async path => path.endsWith("/dashboard") ? {
    metrics: { Applications: 3, "Queued candidate emails": 2 }, pending: [],
    stages: { APPLIED: 2, SHORTLIST: 1 }, sources: { Referral: 3 },
    pipeline: [{ id: 41, title: "Engineer", status: "OPEN", filled: 0, target: 1, stages: { APPLIED: 2, SHORTLIST: 1 } }],
    upcoming: [{ id: 7, title: "Design review", vacancy: "Engineer", starts_at: "2030-07-18T08:00:00Z" }]
  } : {});
  render(<MemoryRouter><Workspace company={{id:7}} screen="dashboard"/></MemoryRouter>);
  expect(await screen.findByRole("link", {name:"Engineer"})).toHaveAttribute("href", "/app/recruitment/applications?company=7&opening=41");
  expect(screen.getByText("Shortlist")).toBeInTheDocument();
  expect(screen.getByText("Design review")).toBeInTheDocument();
  expect(screen.getByText("Queued candidate emails")).toBeInTheDocument();
  expect(screen.getByText("3 applied · 0 joined")).toBeInTheDocument();
});
