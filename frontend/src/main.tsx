
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
// @ts-ignore TypeScript may not have declarations for CSS side-effect imports.
import "./index.css";

ReactDOM.createRoot(
  document.getElementById("root")!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);