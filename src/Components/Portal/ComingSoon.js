import React from "react";
import { Hourglass } from "lucide-react";
import PageHeader, { Page } from "../../ui/PageHeader";
import Card from "../../ui/Card";
import EmptyState from "../../ui/EmptyState";

// Shared placeholder for portal pages the leave module has not built yet.
const ComingSoon = ({ title, description }) => (
  <Page>
    <PageHeader title={title} subtitle={description} />
    <Card>
      <EmptyState icon={Hourglass} title="Coming soon" text="Coming in the leave module." />
    </Card>
  </Page>
);

export default ComingSoon;
