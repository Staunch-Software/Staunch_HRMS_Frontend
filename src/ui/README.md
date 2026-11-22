# Staunch HRMS UI kit (`src/ui`)

The design system every page uses. Import from the folder index:

```js
import { PageHeader, Card, Button, DataTable, StatusPill, useToast } from "../../ui"; // adjust ../ depth
```

Icons: always `lucide-react` (`import { Users } from "lucide-react"`). Components that take an
`icon` prop accept the component itself (`icon={Users}`) or an element (`icon={<Users />}`).
Do not add new FontAwesome / react-icons usages.

## Tokens (`tokens.css`, loaded globally from `src/index.css`)

Use the CSS variables in every `.module.css`; never hard-code colours.

| Group | Variables |
|---|---|
| Surfaces | `--bg` (app background), `--surface` (cards), `--surface-2` (table header, card footer), `--surface-hover`, `--border`, `--border-strong` |
| Text | `--text`, `--text-2` (secondary), `--muted` (placeholder / meta) |
| Brand | `--primary`, `--primary-hover`, `--primary-soft`, `--primary-soft-2`, `--on-primary` |
| Status | `--success / --success-soft / --success-text`, same for `warning`, `danger`, `info`, `neutral` |
| Charts | `--chart-1..5` (blue, teal, amber, violet, sky), `--chart-other` (slate) |
| Type | `--font-sans` (Inter), `--fs-xs 12`, `--fs-sm 13`, `--fs-base 14`, `--fs-md 15`, `--fs-lg 16`, `--fs-xl 18`, `--fs-2xl 22`, `--fs-3xl 28`, `--fw-regular/medium/semibold/bold` |
| Shape | `--radius-card 14px`, `--radius-control 10px`, `--radius-sm 6px`, `--radius-pill`, `--shadow-card`, `--shadow-pop`, `--shadow-modal`, `--ring` (focus ring), `--ring-danger` |
| Spacing | `--space-1..8` = 4 / 8 / 12 / 16 / 20 / 24 / 32 |
| Controls | `--control-h-sm 32px`, `--control-h-md 38px` |
| Layers | `--z-dropdown`, `--z-drawer`, `--z-modal`, `--z-toast`, `--z-tooltip` |

Base text is 14px on `body`; `html` stays 16px so old rem-based styles keep their size.
Global helpers in `index.css`: `.sr-only`, `.tabular-nums`, visible `:focus-visible` ring, thin scrollbars.

## Page conventions (read before restyling a page)

* The shell (sidebar + top bar) already shows the page **title and section** from
  `Components/Pages/navConfig.js` (`getPageMeta`). New pages: add them to the nav arrays or
  `EXTRA_TITLES` there so the top bar shows the right title.
* Page body: wrap in `<Page>` (vertical stack, 20px gaps). Start with `<PageHeader>` when the
  page needs a subtitle, breadcrumbs or actions (its title is an `h2`; the top bar holds the `h1`).
  A page whose top-bar title already says everything can skip the PageHeader title and pass
  only `subtitle` / `actions`.
* Content sits in `<Card>`s on the grey background. Lists = `Card padding="none"` +
  `Toolbar inset` + `DataTable`. Forms = `Card` + `FormField`s in a `Grid`.
* Sub-navigation inside a page (Leave, Attendance, Organisation): `<Tabs items={[{ to, label }]}>`.
* Status text anywhere (run status, leave status, employee status): `<StatusPill status={...} />`.
* Money: `formatCurrency(v)` (₹1,25,000) / `formatCurrency(v, { compact: true })` (₹1.25 L).
  Dates: `formatDate("2026-11-16")` → 16 Nov 2026. Numbers right-aligned in tables.
* Feedback: success / failure of an action → `useToast()`. Page-level problem or warning →
  `<Alert>`. Field problem → `FormField error`. Confirmations → `<Modal>` with footer buttons.
* Loading: `Skeleton` / `DataTable loading` / `StatCard loading`, not "Loading..." text.
  Empty: `EmptyState` (DataTable has it built in).

## Layout

### `PageHeader`
`title`, `subtitle`, `breadcrumbs` (`[{ label, to? }]`, last = current), `actions` (node), `children` (extra content under the subtitle).
```jsx
<PageHeader
  title="Payroll run #42"
  subtitle="Head Office Staff · Oct 2026"
  breadcrumbs={[{ label: "Run Payroll", to: "/app/payroll/run-payroll" }, { label: "Run #42" }]}
  actions={<><Button iconLeft={Download}>Export</Button><Button variant="primary">Approve</Button></>}
/>
```

### `Page`, `Grid`
`Page`: column stack with standard gaps. `Grid`: `columns` (number or CSS template string) **or**
`min` (px - responsive auto-fit columns), `gap`.
```jsx
<Page>
  <PageHeader ... />
  <Grid min={240}>{cards}</Grid>
  <Grid columns="2fr 1fr">...</Grid>
</Page>
```

### `Card`
`title`, `subtitle`, `actions` (node, top-right), `footer` (node, grey strip), `padding` `none | sm | md | lg`
(default md; `none` = full-bleed body for tables), `onClick` (hover state), `as` (root tag), `className`, `bodyClassName`.
```jsx
<Card title="Bank details" subtitle="Used for salary transfer" actions={<Button size="sm">Edit</Button>}>
  <KeyValue items={[{ label: "Bank", value: "ICICI" }, { label: "IFSC", value: "ICIC0000123" }]} />
</Card>
```

### `StatCard`
KPI tile. `icon`, `label`, `value`, `footnote`, `tone` (`primary | success | warning | danger | info | neutral` -
colours the icon tile and the left rule of the footnote), `trend` (number like `4.2` / `-1.5` or
`{ value, label }`), `invertTrend` (up is bad), `progress` (0-100 → ProgressRing), `progressLabel`,
`loading`, `to` (link) / `onClick`.
```jsx
<StatCard icon={Users} label="Headcount" value="126" tone="primary" footnote="Largest team: Production (48)" to="/app/employee" />
<StatCard icon={Wallet} label="Net pay" value={formatCurrency(3728000, { compact: true })} trend={{ value: 3.3, label: "vs prev." }} />
```
Put several in `<Grid min={220}>`.

## Actions

### `Button`
`variant` `primary | secondary (default) | ghost | soft | danger | link`, `size` `sm | md`, `iconLeft`,
`iconRight`, `loading` (spinner + disabled), `fullWidth`, `disabled`, `type` (default `button`),
`to` (renders a router `Link`), `href` (renders `<a>`). Other props go to the element.
```jsx
<Button variant="primary" iconLeft={Plus} onClick={add}>Add employee</Button>
<Button to="/app/payroll/run-payroll" variant="secondary" size="sm">View all</Button>
<Button type="submit" variant="primary" loading={saving}>Save</Button>
```
One primary button per area; destructive confirm buttons use `danger`.

### `IconButton`
Square icon button. `icon`, `label` (**required** - aria-label + tooltip), `variant` `ghost (default) |
secondary | primary | soft | danger`, `size` `sm | md`, `badge` (number), `dot`.
```jsx
<IconButton icon={Pencil} label="Edit" size="sm" onClick={() => edit(row)} />
```

### `Dropdown`
Menu or popover attached to a trigger; portalled, so tables/cards never clip it; closes on outside
click / Escape. `trigger` (element), `items` (`[{ label, icon?, onClick?, to?, danger?, disabled? } | { divider: true } | { section: "Label" }]`),
or `children` for custom content (may be `(close) => node`), `align` `end (default) | start`, `width`.
```jsx
<Dropdown
  trigger={<IconButton icon={MoreHorizontal} label="Actions" size="sm" />}
  items={[{ label: "Edit", icon: Pencil, onClick: edit }, { divider: true }, { label: "Delete", icon: Trash2, danger: true, onClick: remove }]}
/>
<Dropdown width={280} trigger={<FilterChip label="Department" active={!!dept} />}>
  {(close) => <Select options={deptOptions} value={dept} onChange={(v) => { setDept(v); close(); }} />}
</Dropdown>
```

## Status & feedback

### `Badge`, `StatusPill`
`Badge`: `tone` (`primary | success | warning | danger | info | neutral`), `variant` `soft | solid | outline`,
`size` `sm | md`, `dot`, `icon`. `StatusPill`: `status` (any status string), optional `label`, `tone`, `size`.
The tone is picked from the text (`statusTone()`): Active/Approved/Paid/Present → success;
Pending*/OnHold/Late → warning; Calculated/Processing → info; Rejected/Failed/Cancelled/Inactive/Absent →
danger; Draft/Excluded → neutral. Text is humanised (`PENDING_HR` → "Pending HR", `PendingApproval` → "Pending approval").
```jsx
<StatusPill status={run.status} />
<StatusPill status={leave.status} label="With HR" size="sm" />
<Badge tone="info">Imported</Badge>
```

### `Alert`
Inline banner. `tone` `info (default) | success | warning | danger | primary | neutral`, `title`,
`children`, `icon` (override, `false` hides), `action` (node), `onClose`.
```jsx
<Alert tone="danger" title="Could not load runs" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>
```

### Toasts - `ToastProvider` + `useToast`
The provider is already mounted in `src/index.js`.
```js
const toast = useToast();
toast.success("Employee saved");
toast.error(err.message, "Could not save");            // (message, title)
toast.warning("Some rows were skipped");
toast.show({ type: "info", title: "Sync started", message: "This can take a minute", duration: 0 }); // 0 = until closed
```

### `EmptyState`
`icon` (default Inbox), `title`, `text`, `action` (node), `compact`.
```jsx
<EmptyState icon={Users} title="No employees yet" text="Add your first employee or import from Excel." action={<Button variant="primary" to="/app/employee/add">Add employee</Button>} />
```

### `Skeleton`
`variant` `text (default) | rect | circle`, `width`, `height`, `radius`, `lines` (text only).
```jsx
<Skeleton lines={3} />  <Skeleton variant="rect" height={120} />  <Skeleton variant="circle" width={32} />
```

### `ProgressRing`
`value` 0-100, `size` (48), `thickness` (5), `tone`, `label` (centre text; default the %; `null` = none), `title` (aria-label).

### `Tooltip`
CSS hover/focus tooltip. `content`, `placement` `top | bottom | left | right`. The child should be focusable.
Not portalled - inside `overflow: hidden` containers prefer the native `title` attribute.

### `Avatar`
Initials with a colour derived from the name. `name`, `src`, `size` `xs | sm | md | lg | xl` or px. `initialsOf(name)` is exported too.

### `KeyValue`
`items` (`[{ label, value, span? }]`, empty values show "-"), `layout` `grid (default) | inline`, `columns` (grid, default 2).

## Navigation

### `Tabs` (underline)
`items` `[{ value, label, icon?, count?, to?, end?, disabled? }]`. With `to` the tabs are router
`NavLink`s (active from the URL - use for sub-pages like Leave / Attendance / Organisation);
otherwise pass `value` + `onChange(value)`. Arrow keys move between state tabs.
```jsx
<Tabs items={[{ to: "/app/leave/requests", label: "Requests", count: 4 }, { to: "/app/leave/permissions", label: "Permissions" }]} />
<Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All" }, { value: "pending", label: "Pending", count: 6 }]} />
```

### `SegmentedControl` (pill)
`options` (`[{ value, label, icon? }]` or strings), `value`, `onChange(value)`, `size` `sm | md`, `ariaLabel`.
```jsx
<SegmentedControl size="sm" value={range} onChange={setRange} options={[{ value: 30, label: "30 days" }, { value: 90, label: "3 months" }, { value: 365, label: "1 year" }]} />
```

## Tables & lists

### `Toolbar` (alias `FilterBar`), `SearchInput`, `FilterChip`
`Toolbar`: `children` (left: search + filters), `actions` (right), `inset` (padding + bottom border,
for the top of a `Card padding="none"`). `SearchInput`: `value`, `onChange(value, event)` (string
first), `placeholder`, `size`, `width`; Escape clears. `FilterChip`: `label`, `icon`, `active`, `count`,
`caret` (default true) - a button; open your own `Dropdown` from it.

### `DataTable`
| Prop | Meaning |
|---|---|
| `columns` | `[{ key, header, accessor?, render?(row, value, index), align?: "left"\|"right"\|"center", sortable?, sortValue?(row), width?, minWidth?, className?, headerClassName? }]`. Value = `accessor` (string path like `"department.name"` or function) or `row[key]`. Right-aligned cells get tabular numbers. |
| `rows`, `rowKey` | data array; key field name or `(row, i) => key` (default `"id"`) |
| `loading`, `skeletonRows` | skeleton rows instead of data (default 5) |
| `emptyState` | `{ icon, title, text, action }` or a node; default "No records found" |
| `selectable`, `selectedKeys`, `onSelectionChange(keys)` | checkbox column (controlled); header box selects the visible page |
| `onRowClick(row)` | clickable rows (checkbox / action cells don't trigger it) |
| `rowActions(row)` | node for a right-aligned last column (IconButtons or a `Dropdown`) |
| `defaultSort` / `sort` + `onSortChange` | client-side sort by default (`{ key, direction: "asc"\|"desc" }`); pass `sort` to control it (rows are then NOT re-sorted - do it server-side) |
| `pagination` | `true` = client paging, 10 per page with page-size select; `{ pageSize, pageSizeOptions }` to tune; `{ page, pageSize, total, onPageChange, onPageSizeChange }` = server paging (pass only the current page's rows) |
| `stickyHeader`, `maxHeight` | header sticks inside the table's own scroll area when `maxHeight` is set |
| `dense`, `caption` (screen-reader caption), `rowClassName(row)`, `className` | |

Footer reads "Showing 1 to 10 of N" with page buttons (`Pagination` is also exported for custom lists).
```jsx
const columns = [
  { key: "name", header: "Employee", sortable: true, render: (e) => <><Avatar name={e.name} size="sm" /> {e.name}</> },
  { key: "department", header: "Department", accessor: "department.name", sortable: true },
  { key: "ctc", header: "CTC", align: "right", sortable: true, render: (e) => formatCurrency(e.ctc) },
  { key: "status", header: "Status", render: (e) => <StatusPill status={e.status} /> },
];

<Card padding="none" title="Employees" actions={<Button variant="primary" iconLeft={Plus} to="/app/employee/add">Add</Button>}>
  <Toolbar inset actions={<Button size="sm" iconLeft={Download}>Export</Button>}>
    <SearchInput value={q} onChange={setQ} placeholder="Search employees" />
    <FilterChip icon={Filter} label="Status" active={!!status} />
  </Toolbar>
  <DataTable
    columns={columns}
    rows={filtered}
    loading={loading}
    pagination
    selectable selectedKeys={selected} onSelectionChange={setSelected}
    onRowClick={(e) => navigate(`/app/employee/edit/${e.id}`)}
    rowActions={(e) => <IconButton icon={Pencil} label="Edit" size="sm" onClick={() => edit(e)} />}
    emptyState={{ icon: Users, title: "No employees match", text: "Try a different search." }}
  />
</Card>
```

## Forms

### `FormField`
`label`, `required` (asterisk), `optional` ("Optional" hint), `help`, `error`, `layout` `vertical | horizontal`.
With a single control child it wires everything: `id` (generated unless the child has one), `htmlFor`,
`aria-describedby`, `aria-invalid`, and `invalid` on ui controls. If the control is wrapped in other
markup, pass `htmlFor="x"` and set `id="x"` / `aria-describedby="x-error"` on the control yourself.

### Inputs
All forward refs and pass native props through (`value`, `onChange`, `name`, `placeholder`, `disabled`, ...).
* `TextInput` - `iconLeft`, `iconRight`, `prefix`, `suffix` (text addons), `invalid`, `size` `sm | md`, `inputClassName`.
* `NumberInput` - TextInput with `type="number"`, tabular digits, no spinners; `min`, `max`, `step`. `e.target.value` is a string.
* `DateInput` (`"YYYY-MM-DD"`), `TimeInput` (`"HH:MM"`) - native pickers, same props as TextInput.
* `Textarea` - `rows` (3), `invalid`.
* `Checkbox` - `label`, `description`, `checked` / `defaultChecked`, `onChange(event)`, `indeterminate`.
* `Toggle` - switch; `checked`, **`onChange(checked, event)`** (boolean first), `label`, `description`, `size`.
* `RadioGroup` - `options` `[{ value, label, description?, disabled? }]`, `value`, `onChange(value)`, `label` (legend), `direction` `column | row`, `variant` `default | cards`.

### `Select` (react-select, styled)
Works with plain values: `value` is the option's `value` (array for `isMulti`), `onChange(value, option)`
gets the plain value (`null` when cleared). Option objects as `value` still work. `options` may be
grouped (`[{ label, options: [...] }]`). `size`, `invalid`, `id` (FormField sets it), `menuPortal`
(default true - the menu renders in `<body>` so it is never clipped). Everything else passes to
react-select (`isMulti`, `isClearable`, `isSearchable`, `isDisabled`, `isLoading`, `placeholder`,
`formatOptionLabel`, `styles` overrides...).
```jsx
<FormField label="Department" required error={errors.department}>
  <Select options={departments.map((d) => ({ value: d.id, label: d.name }))} value={form.departmentId}
          onChange={(id) => setForm({ ...form, departmentId: id })} placeholder="Select department" isClearable />
</FormField>
<Grid columns={2}>
  <FormField label="Basic salary" help="Monthly"><NumberInput prefix="₹" value={basic} onChange={(e) => setBasic(e.target.value)} /></FormField>
  <FormField label="Joining date"><DateInput value={doj} onChange={(e) => setDoj(e.target.value)} /></FormField>
</Grid>
<Toggle checked={active} onChange={setActive} label="Active" description="Inactive employees are skipped in payroll" />
```

## Overlays

### `Modal`
`open`, `onClose`, `title`, `subtitle`, `footer` (buttons, right-aligned), `size` `sm 420 | md 560 (default) | lg 760 | xl 1040`,
`closeOnOverlay` / `closeOnEsc` (default true), `hideClose`, `className`, `bodyClassName`.
Rendered in a portal; focus moves into the dialog (put `data-autofocus` on the field that should get it),
Tab is trapped, body scroll is locked and focus returns to the trigger on close.
```jsx
<Modal open={open} onClose={() => setOpen(false)} title="Approve payroll" subtitle="Run #42 · Oct 2026"
  footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={busy} onClick={approve}>Approve</Button></>}>
  <FormField label="Comment" optional><Textarea data-autofocus value={note} onChange={(e) => setNote(e.target.value)} /></FormField>
</Modal>
```

### `Drawer`
Right-side panel with the same props as Modal; `size` `sm 380 | md 480 (default) | lg 680 | xl 920`. Use it for
record details and edit forms that should keep the list visible behind.

## Charts (`LineChart`, `BarChart`, `DonutChart`)

Thin wrappers over react-chartjs-2 (registration is done in `charts/chartSetup.js`). Inter font, quiet
y-grid only, rounded bars, white card-style tooltips, HTML legend shown automatically for 2+ series,
built-in `loading` skeleton and "No data yet" empty state (`emptyText`). Colours come in a fixed order -
blue, teal, amber, violet, sky (validated for colour-blind separation) - and a series labelled
"Other(s)" is slate. A `color` prop takes a hex or a palette name (`blue | sky | teal | amber | violet | slate`).
Keep a series' colour stable when filters change; fold anything past 5 categories into "Others".
Never put two different units on one chart (no dual axes) - use two charts.

* `LineChart` - `labels`, `series` `[{ label, data, color?, fill?, dashed? }]`, `height` (260), `yFormat(v)`, `yMax`, `beginAtZero`, `legend`, `loading`, `emptyText`, `ariaLabel`, `options` (Chart.js overrides).
* `BarChart` - `labels`, `series`, `stacked` (tooltip shows the total), `horizontal`, `height`, `yFormat`, `legend`, `loading`, `emptyText`, `ariaLabel`, `options`.
* `DonutChart` - `labels`, `data`, `colors?`, `size` (180), `centerValue`, `centerLabel`, `valueFormat(v)`, `legend` `right | bottom | false` (legend lists value and share), `loading`, `emptyText`, `ariaLabel`.

```jsx
<Card title="Payroll cost" actions={<SegmentedControl size="sm" value={m} onChange={setM} options={[{ value: 3, label: "3 months" }, { value: 6, label: "6 months" }]} />}>
  <BarChart labels={months} stacked yFormat={(v) => formatCurrency(v, { compact: true })}
    series={[{ label: "Net pay", data: net, color: "blue" }, { label: "Deductions", data: ded, color: "teal" }]} />
</Card>
<LineChart labels={days} series={[{ label: "Present", data: present, fill: true }, { label: "Expected", data: expected, color: "slate", dashed: true }]} />
<DonutChart labels={depts} data={counts} centerValue="126" centerLabel="Employees" legend="bottom" />
```
`CHART_COLORS` and `CHART_OTHER` are exported for anything custom.

## Formatters (`format.js`)
`formatCurrency(v, { compact?, decimals?, fallback? })`, `formatNumber(v)` (en-IN grouping),
`formatPercent(v, { digits })`, `formatDate(v, "short" | "medium" | "long" | "weekday" | "month")` (plain
`YYYY-MM-DD` strings are treated as local dates), `formatTime(v)`, `humanize("PENDING_HR")` → "Pending HR".
Blank / null values render as "-".

## Shell (outside `src/ui`, for reference)

* `Components/Pages/MainLayout.js` - HR shell: `Sidebar` + `TopSection` + scrollable `<main id="main-content">`.
  `useShellState()` (exported) holds the collapsed-rail preference (localStorage `staunch_sidebar_collapsed`)
  and the mobile drawer state; the drawer closes on navigation.
* `Components/Pages/Sidebar.js` - generic: `sections` (`[{ id, title, items: [{ path, label, icon, match?, exact? }] }]`),
  `homePath`, `subtitle`, `collapsed`, `onToggleCollapsed`, `mobileOpen`, `onCloseMobile`. Below 1024px it is an off-canvas drawer.
* `Components/Pages/navConfig.js` - `NAV_SECTIONS` (HR sidebar), `LEAVE_ATTENDANCE_ITEMS`, `PAYROLL_ITEMS`,
  `ORGANISATION_ITEMS`, `SETTINGS_GROUPS`, `SEARCHABLE_PAGES`, `searchPages()`, `getPageMeta(pathname)`, `isItemActive()`.
* `Components/Pages/TopSection.js` - page title + section, page search (`PageSearch.js`, "/" focuses it),
  date/time chip (`DateChip`), Add New menu, notifications bell, profile menu. `TopTitle` and `DateChip` are
  exported and reused by `Components/Portal/PortalLayout.js` (employee portal shell, its own nav sections).
