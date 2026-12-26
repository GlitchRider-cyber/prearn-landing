const $ = (s) => document.querySelector(s),
  root = document.documentElement,
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// theme
const icon = () =>
  ($("#theme").textContent = root.dataset.theme == "dark" ? "☀" : "☾");
icon();
$("#theme").onclick = () => {
  root.dataset.theme = root.dataset.theme == "dark" ? "light" : "dark";
  try {
    localStorage.theme = root.dataset.theme;
  } catch (e) {}
  icon();
  if (calm) draw();
};
// menu
const menu = (o) => {
  $("#nav").classList.toggle("open", o);
  $("#menu").setAttribute("aria-expanded", o);
};
$("#menu").onclick = () => menu(!$("#nav").classList.contains("open"));
$("#nav").onclick = (e) => {
  if (e.target.closest("a")) menu(false);
};
// levels
const steps = [
  ["Join", "Sign up free as a Prelancer"],
  ["Earn", "Complete micro-tasks and collect Mudra"],
  ["Prove", "Win competitions and build a verified CV"],
  ["Core team", "Top performers join the vetted team"],
  ["Lead", "Become a Project CEO"],
];
// level stepper: click a level to mark progress up to it
$(".stepper").innerHTML = steps
  .map(
    ([n, d]) =>
      `<li><button type="button"><span class="dot"></span><span><b>${n}</b>${d}</span></button></li>`,
  )
  .join("");
const items = [...document.querySelectorAll(".stepper li")];
const level = (c) =>
  items.forEach((li, i) => {
    li.classList.toggle("done", i < c);
    li.classList.toggle("now", i == c);
    li.firstChild.setAttribute("aria-current", i == c ? "step" : "false");
  });
items.forEach((li, i) => (li.firstChild.onclick = () => level(i)));
level(2);
// copy buttons
document.querySelectorAll(".copy").forEach(
  (b) =>
    (b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = "Copied";
      } catch (e) {
        b.textContent = "Copy failed";
      }
      setTimeout(() => (b.textContent = "Copy"), 1500);
    }),
);
// opportunities
let data = [];
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let cat = "All";
function jobs() {
  const q = $("#q").value.trim().toLowerCase(),
    list = data.filter(
      (j) =>
        (cat == "All" || j.category == cat) &&
        [j.title, j.category, j.about, j.skills]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
  $("#jobs").innerHTML =
    list
      .map(
        (j) =>
          `<article class="card" tabindex="0" role="button" data-id="${j.id}"><span class="tag">${esc(j.category)}</span><dl><dt>WORK</dt><dd class="t">${esc(j.title)}</dd><dt>ABOUT</dt><dd>${esc(j.about)}</dd></dl><div class="meta"><span>Pay: <b>${j.pay.toLocaleString("en-IN")} Mudra</b></span><span>Timeline: <b>${esc(j.timeline)}</b></span></div></article>`,
      )
      .join("") ||
    "<p>No opportunities found. Try another search or filter.</p>";
}
const dlg = document.createElement("dialog");
document.body.append(dlg);
async function show(id) {
  const j = data.find((x) => x.id == id);
  if (!j) return;
  const r = await fetch("/api/me/applications"),
    done = r.ok && (await r.json()).some((a) => a.opportunity_id == id);
  dlg.innerHTML = `<div class="box"><button class="icon" data-x aria-label="Close">×</button><span class="chip">${esc(j.category)}</span><h3>${esc(j.title)}</h3><p>${esc(j.about)}</p><p class="pre">${esc(j.details)}</p><p>Skills: ${esc(j.skills) || "Any"}<br>Pay: <b>${j.pay.toLocaleString("en-IN")} Mudra</b>, credited after approval<br>Timeline: ${esc(j.timeline)}<br>Apply by: ${j.last_date}</p><textarea id="note" maxlength="500" placeholder="Short note (optional)"></textarea><button class="btn" id="apply" ${done ? "disabled" : ""}>${done ? "Already applied" : "Apply"}</button><p id="msg" role="status"></p></div>`;
  dlg.showModal();
  $("#apply").onclick = async () => {
    const r = await fetch(`/api/opportunities/${id}/apply`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-prearn": "1" },
      body: JSON.stringify({ note: $("#note").value }),
    });
    if (r.status == 401) {
      try {
        sessionStorage.back = id;
      } catch (e) {}
      return (location.href = "/login");
    }
    if (r.status == 403) return (location.href = "/onboarding");
    $("#msg").textContent = r.ok ? "Application sent." : (await r.json()).error;
    if (r.ok) $("#apply").disabled = true;
  };
}
dlg.onclick = (e) => {
  if (e.target == dlg || e.target.closest("[data-x]")) dlg.close();
};
$("#jobs").onclick = (e) => {
  const c = e.target.closest("[data-id]");
  if (c) show(c.dataset.id);
};
$("#jobs").onkeydown = (e) => {
  if (e.key == "Enter") $("#jobs").onclick(e);
};
fetch("/api/opportunities")
  .then((r) => r.json())
  .then((d) => {
    data = d;
    jobs();
    const b = new URLSearchParams(location.search).get("open");
    if (b) show(b);
  })
  .catch(
    () => ($("#jobs").innerHTML = "<p>Opportunities could not be loaded.</p>"),
  );
fetch("/api/me").then((r) => {
  if (r.ok)
    document.querySelectorAll("header .fill").forEach((a) => (a.href = "/app"));
});

["All", "Business", "Tech", "Art", "Content"].forEach((c) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = c;
  b.setAttribute("aria-pressed", c == cat);
  b.onclick = () => {
    cat = c;
    document
      .querySelectorAll(".chip")
      .forEach((x) => x.setAttribute("aria-pressed", x == b));
    jobs();
  };
  $("#chips").append(b);
});
$("#q").oninput = jobs;
// faq
[
  [
    "What is Prearn?",
    "Prearn is a project community for students across India where people connect with like-minded teammates, explore ideas, develop skills and complete meaningful projects together.",
  ],
  [
    "Is Prearn a freelancing platform?",
    "No. Prearn is more than a freelancing platform. You can collaborate on personal ideas, participate in practice challenges, join team projects and explore paid opportunities.",
  ],
  [
    "Can beginners join Prearn?",
    "Absolutely! You don’t need professional experience. You can contribute through fresh ideas, research, first drafts, testing or a willingness to learn and collaborate.",
  ],
  [
    "How can I find teammates on Prearn?",
    "Share your skills, interests, project goals and availability. Prearn helps introduce you to a small team of people with complementary skills and shared interests.",
  ],
  [
    "Will I get paid for participating in projects?",
    "It depends on the project. Practice challenges and informal collaborations are unpaid, contests may offer prizes to selected entries, and paid projects have agreed compensation and deliverables.",
  ],
  [
    "Can I find a co-founder or build my own startup through Prearn?",
    "Yes! You can meet aspiring founders, find potential collaborators and test your ideas through small projects. However, finding a co-founder or receiving investment is not guaranteed.",
  ],
].forEach(([q, a]) =>
  $("#faq").insertAdjacentHTML(
    "beforeend",
    `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`,
  ),
);
// rising particles
const cv = $("#snow"),
  x = cv.getContext("2d");
let W, H, P;
function size() {
  W = cv.width = innerWidth;
  H = cv.height = innerHeight;
  P = Array.from({ length: W < 768 ? 45 : 110 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 0.6 + Math.random() * 1.8,
    v: 0.15 + Math.random() * 0.55,
    a: 0.15 + Math.random() * 0.4,
  }));
}
function draw() {
  x.clearRect(0, 0, W, H);
  x.fillStyle = root.dataset.theme == "dark" ? "#ffc44d" : "#d98200";
  for (const p of P) {
    if (!calm && (p.y -= p.v) < -3) {
      p.y = H + 3;
      p.x = Math.random() * W;
    }
    x.globalAlpha = p.a;
    x.beginPath();
    x.arc(p.x, p.y, p.r, 0, 7);
    x.fill();
  }
  if (!calm) requestAnimationFrame(draw);
}
let w = innerWidth;
addEventListener("resize", () => {
  if (innerWidth != w || calm) {
    w = innerWidth;
    size();
    if (calm) draw();
  }
});
size();
draw();
