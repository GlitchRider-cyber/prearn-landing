// shared helpers: all text is set with textContent, never innerHTML
const el = (t, a = {}, ...c) => {
  const e = Object.assign(document.createElement(t), a);
  e.append(...c.filter((x) => x != null));
  return e;
};
async function api(url, body, method) {
  const r = await fetch(
      url,
      body || method
        ? {
            method: method || "POST",
            headers: { "content-type": "application/json", "x-prearn": "1" },
            body: JSON.stringify(body || {}),
          }
        : {},
    ),
    d = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Object.assign(Error(d.error || "Request failed"), {
      status: r.status,
    });
  return d;
}
const main = () => document.querySelector("main"),
  say = (e) =>
    (document.querySelector("[role=alert]").textContent = e.message || e);
const run = (f) => async (e) => {
  e?.preventDefault?.();
  say("");
  try {
    await f(e);
  } catch (x) {
    say(x);
  }
};
function form(fields, label, submit) {
  const f = el(
    "form",
    {},
    ...fields.map(([n, t, v, x = {}]) =>
      el(
        "label",
        {},
        t,
        el(x.rows ? "textarea" : "input", { name: n, value: v || "", ...x }),
      ),
    ),
    el("button", { className: "btn" }, label),
  );
  f.onsubmit = run(() => submit(Object.fromEntries(new FormData(f))));
  return f;
}
function codeStep(next) {
  main().replaceChildren(
    el("h2", {}, "Enter your email code"),
    form(
      [
        [
          "code",
          "6-digit code",
          "",
          { inputMode: "numeric", maxLength: 6, required: true },
        ],
      ],
      "Verify",
      async (d) => next(await api("/auth/code/verify", d)),
    ),
    el(
      "button",
      {
        className: "btn",
        onclick: run(async () => {
          await api("/auth/code/resend", {});
          say("A new code was sent.");
        }),
      },
      "Resend code",
    ),
  );
}
async function signIn(after) {
  const { test } = await api("/auth/config");
  main().replaceChildren(
    el("h2", {}, "Sign in"),
    test
      ? form(
          [
            [
              "email",
              "Test mode: any email",
              "",
              { type: "email", required: true },
            ],
          ],
          "Continue",
          async (d) => {
            await api("/auth/dev", d);
            after();
          },
        )
      : el(
          "a",
          { className: "btn", href: "/auth/google" },
          "Continue with Google",
        ),
  );
}
