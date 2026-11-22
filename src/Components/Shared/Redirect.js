import React from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";

// Redirect an old URL, keeping its query string, router state and :id param.
const Redirect = ({ to }) => {
  const location = useLocation();
  const { id } = useParams();
  const target = id === undefined ? to : to.replace(":id", id);
  return <Navigate to={`${target}${location.search}`} state={location.state} replace />;
};

export default Redirect;
