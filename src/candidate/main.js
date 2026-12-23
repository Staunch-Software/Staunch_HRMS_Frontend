import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./candidate.css";
import CandidateApp from "./CandidateApp";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <CandidateApp />
    </BrowserRouter>
  </React.StrictMode>
);
