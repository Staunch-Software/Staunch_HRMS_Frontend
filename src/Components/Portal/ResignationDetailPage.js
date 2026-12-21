import React, { useCallback } from "react";
import { useParams } from "react-router-dom";
import { Alert, Button, Card, Page, PageHeader, Skeleton, formatDate } from "../../ui";
import useLoader from "../Resignation/useLoader";
import ResignationEvents from "../Resignation/ResignationEvents";
import ResignationSnapshot from "./ResignationSnapshot";
import MyResignationDocuments from "./MyResignationDocuments";
import { resignationApiService } from "../../services/resignationApiService";

const ResignationDetailPage = () => {
  const { id } = useParams();
  const load = useCallback(() => resignationApiService.me.get(id), [id]);
  const { data: r, loading, error, reload, setData } = useLoader(load, "Could not load this resignation.");

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Resignation", to: "/portal/resignation" }, { label: r ? r.request_no : "Request" }]}
        subtitle={r ? `Submitted on ${formatDate(r.submitted_at)}` : undefined}
      />
      {error && <Alert tone="danger" title="Could not load the request" action={<Button size="sm" onClick={reload}>Retry</Button>}>{error}</Alert>}
      {loading && !r && <Card><Skeleton lines={8} /></Card>}
      {r && (
        <>
          <ResignationSnapshot resignation={r} onUpdated={setData} />
          {r.documents?.some((d) => d.status === "PUBLISHED") && <MyResignationDocuments resignation={r} />}
          <Card title="History" subtitle="Everything that has happened on this request">
            <ResignationEvents events={r.events} />
          </Card>
        </>
      )}
    </Page>
  );
};

export default ResignationDetailPage;
