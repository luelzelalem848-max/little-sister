/* ============================================================
   Little Sister Application — logic
   Five screens, in order:
   1. name  ->  2. criteria  ->  3. are you sure  ->  4. certificate  ->  5. done
   ============================================================ */

// Where the "she signed it" notification is sent. Filled in after deploy.
const NOTIFY_EMAIL = "luelzelalem848@gmail.com";
const NOTIFY_URL = "https://formsubmit.co/ajax/" + encodeURIComponent(NOTIFY_EMAIL);
let certificateCode = "";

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
  document.getElementById("congratsName").textContent = nomineeName;
  document.getElementById("welcomeGreeting").textContent = "Dear " + nomineeName + ",";
  document.getElementById("certDate").textContent =
    new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  certificateCode =
    "LS-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
  document.getElementById("certCode").textContent = certificateCode;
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
    const guide = document.getElementById("signatureGuide");
    if (guide) guide.classList.add("has-signature");
    document.getElementById("sealBtn").disabled = false;
    document.getElementById("sealMsg").textContent = "Signature added. Press “Sign and seal” when you're ready.";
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
  const guide = document.getElementById("signatureGuide");
  if (guide) guide.classList.remove("has-signature");
  document.getElementById("sealBtn").disabled = true;
  document.getElementById("sealMsg").textContent = "Sign in the box above with your finger or mouse, then press “Sign and seal”.";
});

/* ---------- sealing ---------- */

// Sends Luel an alert and reports the real HTTP result instead of silently ignoring errors.
async function notifyLuel() {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(function () {
    controller.abort();
  }, 15000);

  try {
    const response = await fetch(NOTIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        _subject: "Little Sister application completed",
        _template: "table",
        _captcha: "false",
        applicant_name: nomineeName,
        recipient_email: NOTIFY_EMAIL,
        signed_at: new Date().toLocaleString("en-GB", {
          dateStyle: "full",
          timeStyle: "short"
        }),
        certificate_code: certificateCode,
        message: nomineeName + " has completed the Little Sister application and signed the certificate."
      }),
      signal: controller.signal
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      payload = null;
    }

    if (!response.ok) {
      return {
        ok: false,
        message: "The email service returned an error (HTTP " + response.status + ")."
      };
    }

    if (!payload || !(payload.success === true || payload.success === "true")) {
      const detail = payload && payload.message ? " " + payload.message : "";
      return {
        ok: false,
        message: "The email service did not confirm the request." + detail
      };
    }

    return {
      ok: true,
      message: "FormSubmit accepted the request for " + NOTIFY_EMAIL + ". This is not a delivery receipt."
    };
  } catch (error) {
    if (error && error.name === "AbortError") {
      return { ok: false, message: "The email request timed out." };
    }
    return {
      ok: false,
      message: "The website could not connect to the email service. Please use the direct email button below."
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function setNotificationStatus(result) {
  const panel = document.getElementById("notificationPanel");
  const title = document.getElementById("notificationTitle");
  const status = document.getElementById("notificationStatus");
  if (!panel || !title || !status) return;

  panel.classList.remove("pending", "success", "error");
  if (result.ok) {
    panel.classList.add("success");
    title.textContent = "Email request accepted";
    status.textContent = result.message + " For the first submission, FormSubmit may send an activation email. Check your inbox and spam folder, and approve the form if asked.";
  } else {
    panel.classList.add("error");
    title.textContent = "Email request not confirmed";
    status.textContent = result.message + " Your certificate is still complete. You can retry or use the email button to contact Luel yourself.";
  }

  const retryButton = document.getElementById("retryNoticeBtn");
  if (retryButton) retryButton.hidden = result.ok;
}

function launchConfetti() {
  const colours = ["#a78bfa", "#8b5cf6", "#f9a8d4", "#f472b6", "#efe9ff"];
  for (let i = 0; i < 42; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.backgroundColor = colours[i % colours.length];
    piece.style.animationDelay = Math.random() * 0.8 + "s";
    piece.style.animationDuration = 2.8 + Math.random() * 1.8 + "s";
    piece.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
    document.body.appendChild(piece);
    window.setTimeout(function () {
      piece.remove();
    }, 5200);
  }
}

function buildNoticeMessage() {
  return "Hi Luel! I completed the Little Sister application and signed my certificate. I'm officially your little sister now. ❤️ — " + nomineeName;
}

async function copyNoticeMessage() {
  const feedback = document.getElementById("copyNoticeFeedback");
  const message = buildNoticeMessage();

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(message);
    } else {
      throw new Error("Clipboard API unavailable");
    }
    feedback.textContent = "Message copied. You can paste it into your chat with Luel.";
  } catch (_) {
    const helper = document.createElement("textarea");
    helper.value = message;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    feedback.textContent = copied
      ? "Message copied. You can paste it into your chat with Luel."
      : "Copy this message manually: " + message;
  }
}

document.getElementById("continueToWelcome").addEventListener("click", function () {
  showScreen("screen-welcome");
});

document.getElementById("printCertificateBtn").addEventListener("click", function () {
  window.print();
});

document.getElementById("copyNoticeBtn").addEventListener("click", copyNoticeMessage);

document.getElementById("retryNoticeBtn").addEventListener("click", async function () {
  const button = document.getElementById("retryNoticeBtn");
  button.disabled = true;
  button.textContent = "Trying again…";
  const result = await notifyLuel();
  setNotificationStatus(result);
  button.disabled = false;
  button.textContent = "Try notification again";
});

document.getElementById("emailLuelBtn").addEventListener("click", function () {
  const subject = encodeURIComponent("Little Sister application completed");
  const body = encodeURIComponent(
    "Hi Luel! I completed the Little Sister application and signed my certificate. " +
    "I'm officially your little sister now. ❤️\n\n— " + nomineeName
  );
  window.location.href = "mailto:" + NOTIFY_EMAIL + "?subject=" + subject + "&body=" + body;
});

/* ---------- sealing ---------- */

document.getElementById("sealBtn").addEventListener("click", async function () {
  if (!sigHasInk) return;

  const btn = document.getElementById("sealBtn");
  btn.disabled = true;
  btn.textContent = "Sealing…";

  const signatureImage = sigCanvas.toDataURL("image/png");
  document.getElementById("seal").classList.add("stamped");
  document.getElementById("sigRole").textContent = "The sister, signed";

  const panel = document.getElementById("notificationPanel");
  const title = document.getElementById("notificationTitle");
  const status = document.getElementById("notificationStatus");
  panel.classList.remove("success", "error");
  panel.classList.add("pending");
  title.textContent = "Sending an alert to Luel…";
  status.textContent = "Your certificate is sealed. The website is now contacting its notification service.";

  showScreen("screen-congrats");
  launchConfetti();

  const result = await notifyLuel();
  setNotificationStatus(result);
});
