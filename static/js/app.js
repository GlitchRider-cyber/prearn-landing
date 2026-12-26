const path = location.pathname,
  go = (p) => (location.href = p);
const card = (...c) => el("div", { className: "card" }, ...c);
async function profile(me) {
  const p = me.profile || {};
  main().replaceChildren(
    el("h2", {}, "Your profile"),
    el("p", {}, me.email),
    form(
      [
        [
          "name",
          "Name (required)",
          p.name,
          { required: true, minLength: 2, maxLength: 80 },
        ],
        ["dob", "Date of birth", p.dob, { type: "date" }],
        ["mobile", "Mobile", p.mobile],
        ["college", "College or school", p.college, { maxLength: 120 }],
        ["course", "Course", p.course, { maxLength: 80 }],
        [
          "skills",
          "Skills (Tech, AI/ML, Editing…)",
          p.skills,
          { maxLength: 200 },
        ],
        ["about", "About yourself", p.about, { rows: 3, maxLength: 300 }],
        [
          "experience",
          'Experience ("Fresher" is fine)',
          p.experience,
          { rows: 4, maxLength: 1000 },
        ],
      ],
      "Save",
      async (d) => {
        await api("/api/me/profile", d, "PUT");
        let b;
        try {
          b = sessionStorage.back;
          delete sessionStorage.back;
        } catch (e) {}
        go(b ? "/?open=" + b : "/app");
      },
    ),
  );
}
run(async () => {
  if (path == "/login") return signIn(() => go("/verify-code"));
  if (path == "/verify-code")
    return codeStep((d) => {
      let b;
      try {
        b = sessionStorage.back;
        delete sessionStorage.back;
      } catch (e) {}
      go(b ? "/?open=" + b : d.next);
    });
  let me;
  try {
    me = await api("/api/me");
  } catch (e) {
    if (e.status == 401) return go("/login");
    throw e;
  }
  if (!me.profile && path != "/onboarding") return go("/onboarding");
  if (path == "/onboarding" || path == "/app/profile") return profile(me);
  const nav = el(
    "div",
    { className: "tabs" },
    ...[
      ["Overview", "/app"],
      ["Work", "/app/work"],
      ["Wallet", "/app/wallet"],
      ["Profile", "/app/profile"],
      ["Opportunities", "/#opportunity"],
    ].map(([t, href]) => el("a", { className: "btn", href }, t)),
    el(
      "button",
      {
        className: "btn",
        onclick: run(async () => {
          await api("/auth/logout", {});
          go("/");
        }),
      },
      "Sign out",
    ),
  );
  let title, list;
  if (path == "/app/wallet") {
    const w = await api("/api/me/wallet");
    title = `Wallet: ${w.balance.toLocaleString("en-IN")} Mudra`;
    list = [
      el("p", {}, "Withdrawals coming soon (minimum ₹10,000)."),
      ...w.rows.map((r) =>
        card(el("b", {}, `+${r.amount} Mudra`), `${r.note} · ${r.date}`),
      ),
    ];
  } else if (path == "/app/work") {
    title = "Your work";
    list = (await api("/api/me/work")).map((w) =>
      card(
        el("h3", {}, w.title),
        `${w.status} · due ${w.due}`,
        w.feedback && el("p", {}, "Feedback: " + w.feedback),
        w.status == "active"
          ? form(
              [
                ["text", "What you did", "", { rows: 4, required: true }],
                ["link", "Link (optional)", "", { type: "url" }],
              ],
              "Submit work",
              async (d) => {
                await api(`/api/me/work/${w.id}/submit`, d);
                location.reload();
              },
            )
          : null,
      ),
    );
  } else {
    title = "Hello, " + me.profile.name;
    list = (await api("/api/me/applications")).map((a) =>
      card(el("b", {}, a.title), a.status),
    );
  }
  main().replaceChildren(
    nav,
    el("h2", {}, title),
    ...(list.length ? list : [el("p", {}, "Nothing here yet.")]),
  );
})();
