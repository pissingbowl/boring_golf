import React from "react"
import { createRoot } from "react-dom/client"

const el = document.getElementById("root")

if (!el) {
  document.body.innerHTML =
    "<h1 style='color:red'>ROOT NOT FOUND</h1>"
} else {
  el.innerHTML = "<h1 style='color:green'>REACT MOUNT START</h1>"

  createRoot(el).render(
    <div style={{ padding: 40, fontSize: 24 }}>
      REACT RENDERED SUCCESSFULLY
    </div>
  )
}
