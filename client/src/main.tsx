// First thing - mark that module is executing
const staticTest = document.getElementById("static-test");
if (staticTest) {
  staticTest.innerHTML += "<br><strong style='color:green'>MODULE SCRIPT STARTED</strong>";
}

import { createRoot } from "react-dom/client";

if (staticTest) {
  staticTest.innerHTML += "<br><strong style='color:blue'>REACT IMPORTED</strong>";
}

const root = document.getElementById("root");

if (root) {
  if (staticTest) {
    staticTest.innerHTML += "<br><strong style='color:purple'>CALLING createRoot</strong>";
  }

  try {
    createRoot(root).render(
      <div style={{ padding: "40px", background: "lime" }}>
        <h1>REACT RENDERED SUCCESSFULLY</h1>
        <p>If you see this green box, React is working.</p>
        <a href="/create-trip" style={{ display: "inline-block", marginTop: "20px", padding: "12px 24px", background: "#1a2f23", color: "white", textDecoration: "none", borderRadius: "8px" }}>Create Trip</a>
      </div>
    );

    if (staticTest) {
      staticTest.innerHTML += "<br><strong style='color:green'>RENDER CALLED</strong>";
    }
  } catch (err) {
    if (staticTest) {
      staticTest.innerHTML += "<br><strong style='color:red'>RENDER ERROR: " + err + "</strong>";
    }
  }
} else {
  if (staticTest) {
    staticTest.innerHTML += "<br><strong style='color:red'>NO ROOT ELEMENT</strong>";
  }
}
