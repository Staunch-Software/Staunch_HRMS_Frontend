import React from "react";
import { render, screen } from "@testing-library/react";
import { TextEncoder, TextDecoder } from "util";

Object.assign(global,{ TextEncoder, TextDecoder });
const { MemoryRouter } = require("react-router-dom");
const App = require("./App").default;

test("the public careers route resolves a customer without an HR login", async () => {
  const original = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({ok:true,json:async()=>({
    company:"Example Industries",items:[],benefits:"",contact:""
  })});
  try {
    render(<MemoryRouter initialEntries={["/careers/example"]}><App/></MemoryRouter>);
    expect(await screen.findByText("No openings match this search.")).toBeInTheDocument();
    expect(new URL(global.fetch.mock.calls[0][0], window.location.origin).pathname).toBe("/api/v1/public/careers/example/jobs");
  } finally {
    global.fetch=original;
  }
});
