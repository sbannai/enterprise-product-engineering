const pages = {
  "/website": {
    title: "Build the application. Shape the workflow.",
    eyebrow: "EPER PLATFORM",
    intro: "A platform for designing, governing and running the applications your organisation needs.",
    sections: [
      ["Build around your work", "Configure application data, roles, screens, workflows and rules around the way your teams operate."],
      ["One governed lifecycle", "Move from design and validation to approval, publication and controlled runtime execution."],
      ["Keep control in the right hands", "Separate authoring, approval and operational responsibilities with role-based access and auditability."]
    ]
  },
  "/website/platform": {
    title: "One platform. From application design to runtime.",
    eyebrow: "PLATFORM",
    intro: "EPER brings application definition, workflow orchestration, rules, user experience and runtime execution into a governed lifecycle.",
    sections: [
      ["Application definition", "Bring together the data model, workflows, rules, screens, access policies, integrations and release metadata."],
      ["Publish with control", "Validate and approve an application definition before publishing an immutable version."],
      ["Execute the published version", "Runtime execution uses published application versions, keeping drafts separate from live operation."]
    ]
  },
  "/website/capabilities": {
    title: "The capabilities to shape an application.",
    eyebrow: "CAPABILITIES",
    intro: "Compose the capabilities required by each application instead of starting from a fixed catalogue of domain-specific modules.",
    sections: [
      ["Workflow", "Model process state, assignments, lifecycle and transitions."],
      ["Rule Engine", "Evaluate defined conditions and return explicit outcomes."],
      ["Designer", "Define screens, field bindings, layouts, responsive variants and interaction states."],
      ["Application data", "Configure application-owned data structures and controlled access."],
      ["Platform services", "Use shared identity, authorisation, audit, integration, notifications and observability capabilities."]
    ]
  },
  "/website/how-it-works": {
    title: "A governed path from idea to operation.",
    eyebrow: "HOW IT WORKS",
    intro: "Shape an application, validate its definition, obtain approval, publish a version and operate against that published version.",
    sections: [
      ["01 · Define", "Configure the application data model, roles, screens, workflows, rules and integrations."],
      ["02 · Validate", "Check the application definition and resolve validation findings before approval."],
      ["03 · Approve and publish", "Route the definition through the appropriate approval boundary and publish a version."],
      ["04 · Operate", "Execute the published version with controlled access, audit records and managed exceptions."]
    ]
  },
  "/website/use-cases": {
    title: "Shape applications around real operating needs.",
    eyebrow: "USE CASES",
    intro: "Illustrative examples of the kinds of operational applications teams can design with a configurable platform.",
    sections: [
      ["Service operations", "Coordinate requests, assignments, approvals and resolution activities."],
      ["Business process management", "Connect people, decisions, rules and records across multi-step processes."],
      ["Partner and customer journeys", "Create role-aware experiences supported by governed workflows and application data."]
    ]
  },
  "/website/security-governance": {
    title: "Governance built into the application lifecycle.",
    eyebrow: "SECURITY & GOVERNANCE",
    intro: "Application access and execution are governed through defined roles, server-side authorisation and controlled lifecycle transitions.",
    sections: [
      ["Access boundaries", "Enforce tenant and application isolation on the server. Do not rely on UI visibility as an access control."],
      ["Published versions", "Keep published application versions immutable and separate from drafts."],
      ["Accountability and audit", "Record governed actions and preserve clear ownership for approvals and operational decisions."],
      ["Controlled recovery", "Handle exceptions, retries and recovery through explicit, permission-checked paths."]
    ]
  },
  "/website/resources": {
    title: "Explore the EPER platform.",
    eyebrow: "RESOURCES",
    intro: "Use these overview pages to understand the platform model, application lifecycle and capability areas.",
    sections: [
      ["Platform overview", "Understand how application definition, governance and runtime fit together."],
      ["Capability overview", "Explore workflow, rules, designer, application data and shared services."],
      ["Lifecycle overview", "Follow the path from definition and validation through publication and runtime."]
    ]
  },
  "/website/contact": {
    title: "Start with a discovery conversation.",
    eyebrow: "CONTACT",
    intro: "Discuss the application you want to shape, the teams involved and the governance your organisation requires.",
    sections: [
      ["Discovery", "Describe the operational process, user roles and outcomes you want the application to support."],
      ["Solution fit", "Review the workflow, data, integration and governance needs before defining scope."],
      ["Next step", "Contact details and form submission will be enabled once an approved contact endpoint and privacy process are configured."]
    ]
  }
} as const;

const nav = [
  ["/website", "Home"],
  ["/website/platform", "Platform"],
  ["/website/capabilities", "Capabilities"],
  ["/website/how-it-works", "How it works"],
  ["/website/use-cases", "Use cases"],
  ["/website/security-governance", "Security & Governance"],
  ["/website/resources", "Resources"],
  ["/website/contact", "Contact"]
] as const;

export function isPublicWebsiteRequest(request: { url?: string }): boolean {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  return pathname === "/website" || pathname.startsWith("/website/");
}

export function renderPublicWebsiteHtml(pathname: string): string {
  const page = pages[pathname as keyof typeof pages];
  if (!page) {
    throw new RangeError(`Unknown public website route: ${pathname}`);
  }
  const links = nav.map(([href, label]) =>
    `<a href="${href}"${href === pathname ? ' aria-current="page"' : ""}>${label}</a>`
  ).join("");
  const sections = page.sections.map(([heading, copy]) =>
    `<section class="section"><h2>${heading}</h2><p>${copy}</p></section>`
  ).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="EPER is a platform for designing, governing and running configurable business applications.">
<title>${page.title} | EPER</title>
<style>
:root{color-scheme:light;--ink:#183638;--muted:#607879;--line:#dce9e6;--bg:#f6faf9;--navy:#123f43;--teal:#167c80;--soft:#e4f2ef}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--teal);text-underline-offset:3px}a:focus-visible{outline:3px solid #45b5a8;outline-offset:3px}
header{background:#fff;border-bottom:1px solid var(--line)}.bar{max-width:1160px;margin:auto;padding:18px 24px;display:flex;align-items:center;justify-content:space-between;gap:24px}
.brand{font-size:22px;font-weight:850;letter-spacing:-.04em;color:var(--navy);text-decoration:none}.brand span{color:var(--teal)}
nav{display:flex;gap:18px;flex-wrap:wrap;justify-content:flex-end}nav a{font-size:13px;font-weight:650;text-decoration:none;color:var(--muted)}nav a[aria-current=page],nav a:hover{color:var(--teal)}
main{max-width:1160px;margin:auto;padding:72px 24px 88px}.hero{max-width:850px;padding:38px 0 46px}.eyebrow{font-size:12px;font-weight:800;letter-spacing:.14em;color:var(--teal)}h1{font-size:clamp(38px,6vw,68px);line-height:1.06;letter-spacing:-.055em;color:var(--navy);margin:16px 0 20px} .intro{font-size:clamp(18px,2vw,22px);color:var(--muted);max-width:760px;margin:0}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.section{background:#fff;border:1px solid var(--line);border-radius:14px;padding:24px;min-height:170px}.section h2{font-size:18px;line-height:1.35;margin:0 0 10px;color:var(--navy)}.section p{margin:0;color:var(--muted);font-size:15px}
footer{border-top:1px solid var(--line);background:#fff;color:var(--muted)}.foot{max-width:1160px;margin:auto;padding:22px 24px;font-size:13px}
@media(max-width:850px){.bar{align-items:flex-start;flex-direction:column}nav{justify-content:flex-start;gap:12px 16px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}main{padding-top:48px}}
@media(max-width:560px){.grid{grid-template-columns:1fr}.section{min-height:0}main{padding:34px 18px 56px}.bar{padding:16px 18px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
</style>
</head>
<body>
<header><div class="bar"><a class="brand" href="/website">EP<span>ER</span></a><nav aria-label="Main navigation">${links}</nav></div></header>
<main><div class="hero"><div class="eyebrow">${page.eyebrow}</div><h1>${page.title}</h1><p class="intro">${page.intro}</p></div><div class="grid">${sections}</div></main>
<footer><div class="foot">EPER · Build the application. Shape the workflow.</div></footer>
</body></html>`;
}
