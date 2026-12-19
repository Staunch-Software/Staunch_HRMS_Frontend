import React, { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Careers from "../Components/Pages/Recruitment/Careers";
import Prejoin from "../Components/Pages/Recruitment/Prejoin";
import { publicApi } from "../Components/Pages/Recruitment/Controls";
import { DEFAULT_API_BASE_URL } from "../services/apiClient";

// Candidate portal: the customer's careers site and the pre-joining form.
// Branding (name, logo, colour) comes from the public brand endpoint.
export function useBrand() {
  const [brand, setBrand] = useState(null);
  useEffect(() => {
    let active = true;
    publicApi("/careers/brand")
      .then((value) => active && setBrand(value))
      .catch(() => active && setBrand({ company: "", slug: null }));
    return () => {
      active = false;
    };
  }, []);
  return brand;
}

function Header({ brand }) {
  const [logoFailed, setLogoFailed] = useState(false);
  if (!brand?.company) return null;
  return (
    <header className="candidate-header">
      {!logoFailed && brand.logo_url && (
        <img src={DEFAULT_API_BASE_URL + brand.logo_url} alt="" onError={() => setLogoFailed(true)} />
      )}
      <span>{brand.company}</span>
    </header>
  );
}

function Home({ brand }) {
  if (!brand) return <p role="status" className="candidate-note">Loading…</p>;
  if (brand.slug) return <Navigate to={{ pathname: "/careers/" + brand.slug, search: window.location.search }} replace />;
  return <p className="candidate-note">There are no open positions at the moment.</p>;
}

function NotFound() {
  return <p className="candidate-note">This page does not exist.</p>;
}

export default function CandidateApp() {
  const brand = useBrand();
  useEffect(() => {
    if (brand?.color) document.documentElement.style.setProperty("--candidate-accent", brand.color);
    if (brand?.company) document.title = "Careers · " + brand.company;
  }, [brand]);
  return (
    <div className="candidate-shell">
      <Header brand={brand} />
      <Routes>
        <Route path="/" element={<Home brand={brand} />} />
        <Route path="/careers/:slug?/:job?" element={<Careers />} />
        <Route path="/prejoin" element={<Prejoin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
