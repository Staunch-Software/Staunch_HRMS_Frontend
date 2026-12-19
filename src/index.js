// One codebase, two sites. REACT_APP_SURFACE=candidate builds the candidate
// portal (careers and pre-joining only); the HR app's code is left out of
// that bundle because this condition is fixed at build time.
if (process.env.REACT_APP_SURFACE === "candidate") {
  import("./candidate/main");
} else {
  import("./hrMain");
}
