/* ============================================================
   Little Sister Application — logic
   Five screens, in order:
   1. name  ->  2. criteria  ->  3. are you sure  ->  4. certificate  ->  5. done
   ============================================================ */

// Where the "she signed it" notification is sent. Filled in after deploy.
const NOTIFY_URL = "https://koda-12bf14ff.base44.app/functions/sisterSignature";

// The name she types on the first screen. Used later on the certificate.
let nomineeName = "";

/* ---------- helpers ---------- */

// Shows one screen and hides the others. Every screen has class "screen".
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(function (s) {
    s.classList.remove("active");
  });
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Turns plain text into text that is safe to put inside HTML.
function escapeHtml(text) {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

/* ---------- screen 1: the name ---------- */

document.getElementById("nameForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const raw = document.getElementById("nominee").value.trim();
  if (!raw) return;
  nomineeName = raw;
  showScreen("screen-criteria");
});

/* ---------- screen 2: the criteria ---------- */

// The Continue button only unlocks when every required box is ticked.
function checkCriteria() {
  const boxes = document.querySelectorAll("#criteriaList input[type=checkbox]");
  let allRequiredTicked = true;

  boxes.forEach(function (box) {
    if (box.dataset.required === "true" && !box.checked) {
      allRequiredTicked = false;
    }
  });

  const btn = document.getElementById("toConfirm");
  const hint = document.getElementById("critHint");
  btn.disabled = !allRequiredTicked;
  hint.textContent = allRequiredTicked
    ? "All set. Continue when you are ready."
    : "Tick the three required boxes to continue.";
}

document.querySelectorAll("#criteriaList input[type=checkbox]").forEach(function (box) {
  box.addEventListener("change", checkCriteria);
});

document.getElementById("toConfirm").addEventListener("click", function () {
  showScreen("screen-confirm");
});

/* ---------- screen 3: are you sure ---------- */

// Each time she presses "No", the "Yes" button grows a little.
// "No" never actually does anything else, which is the whole joke.
let noPresses = 0;

document.getElementById("noBtn").addEventListener("click", function () {
  noPresses += 1;

  const yes = document.getElementById("yesBtn");
  const no = document.getElementById("noBtn");
  const msg = document.getElementById("noMsg");

  // Grow Yes by 12% each time, but stop before it eats the screen.
  const scale = Math.min(1 + noPresses * 0.12, 2.1);
  yes.style.transform = "scale(" + scale + ")";

  // Shrink No a little, then keep it usable so she can keep trying.
  no.style.transform = "scale(" + Math.max(1 - noPresses * 0.06, 0.6) + ")";

  const lines = [
    "That button doesn't seem to work. Strange.",
    "Still not working. Someone should look at that.",
    "The Yes button is getting bigger. Suspicious.",
    "You could keep pressing No, but we both know how this ends.",
    "Yes is right there. It's very hard to miss now."
  ];
  msg.textContent = lines[Math.min(noPresses - 1, lines.length - 1)];
});

document.getElementById("yesBtn").addEventListener("click", function () {
  document.getElementById("certName").textContent = nomineeName;
  document.getElementById("certDate").textContent =
    new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  showScreen("screen-cert");
  window.setTimeout(setupSignaturePad, 60);
});

/* ---------- screen 4: signing the certificate ---------- */

let sigCanvas, sigCtx, sigDrawing = false, sigHasInk = false;

// Prepares the little canvas she draws her signature on.
function setupSignaturePad() {
  sigCanvas = document.getElementById("sigPad");
  if (!sigCanvas) return;

  // Match the canvas resolution to its real on-screen size so lines are sharp.
  const rect = sigCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  sigCanvas.width = rect.width * dpr;
  sigCanvas.height = rect.height * dpr;
  sigCtx = sigCanvas.getContext("2d");
  sigCtx.scale(dpr, dpr);
  sigCtx.lineWidth = 2.2;
  sigCtx.lineCap = "round";
  sigCtx.lineJoin = "round";
  sigCtx.strokeStyle = "#3d1f70";

  sigCanvas.addEventListener("pointerdown", startStroke);
  sigCanvas.addEventListener("pointermove", moveStroke);
  sigCanvas.addEventListener("pointerup", endStroke);
  sigCanvas.addEventListener("pointerleave", endStroke);
  sigCanvas.addEventListener("pointercancel", endStroke);
}

// Gives the pointer position relative to the canvas.
function pointerPos(e) {
  const rect = sigCanvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

// Starts a signature line where the finger touches down.
function startStroke(e) {
  sigDrawing = true;
  sigCanvas.setPointerCapture(e.pointerId);
  const p = pointerPos(e);
  sigCtx.beginPath();
  sigCtx.moveTo(p.x, p.y);
}

// Draws the line as the finger moves.
function moveStroke(e) {
  if (!sigDrawing) return;
  const p = pointerPos(e);
  sigCtx.lineTo(p.x, p.y);
  sigCtx.stroke();
  if (!sigHasInk) {
    sigHasInk = true;
    document.getElementById("sealBtn").disabled = false;
    document.getElementById("sealMsg").textContent = "Looks good. Seal it when you're ready.";
  }
}

// Ends the current line.
function endStroke() {
  sigDrawing = false;
}

// Wipes the canvas so she can sign again.
document.getElementById("clearSig").addEventListener("click", function () {
  if (!sigCtx) return;
  const rect = sigCanvas.getBoundingClientRect();
  sigCtx.clearRect(0, 0, rect.width, rect.height);
  sigHasInk = false;
  document.getElementById("sealBtn").disabled = true;
  document.getElementById("sealMsg").textContent = "Sign in the box above with your finger, then seal it.";
});

/* ---------- sealing ---------- */

// Sends Luel a notification that the certificate was signed.
// If the notification fails, the certificate still completes on her screen.
function notifyLuel(signatureImage) {
  if (!NOTIFY_URL) return Promise.resolve();

  return fetch(NOTIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nomineeName,
      signed_at: new Date().toISOString(),
      signature: signatureImage
    })
  }).catch(function () { /* silent: never block her certificate */ });
}

document.getElementById("sealBtn").addEventListener("click", function () {
  if (!sigHasInk) return;

  const btn = document.getElementById("sealBtn");
  btn.disabled = true;
  btn.textContent = "Sealing…";

  const signatureImage = sigCanvas.toDataURL("image/png");

  document.getElementById("seal").classList.add("stamped");
  document.getElementById("sigRole").textContent = "The sister, signed";
  document.getElementById("doneText").textContent =
    nomineeName + ", welcome to the family. Officially.";

  notifyLuel(signatureImage).then(function () {
    window.setTimeout(function () {
      showScreen("screen-done");
    }, 900);
  });
});
