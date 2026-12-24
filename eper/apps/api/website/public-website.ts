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
  return Object.prototype.hasOwnProperty.call(pages, pathname);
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
:root{color-scheme:light;--ink:#183638;--muted:#607879;--line:#dce9e6;--bg:#f3f8f7;--navy:#123f43;--teal:#167c80;--soft:#e4f2ef;--mint:#c8e8df;--shadow:0 18px 48px rgba(18,63,67,.08)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(ellipse at 85% 8%,rgba(200,232,223,.42),transparent 34%),var(--bg);color:var(--ink);font:16px/1.65 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--teal);text-underline-offset:4px}
a:focus-visible{outline:3px solid #45b5a8;outline-offset:4px;border-radius:5px}
header{position:relative;z-index:2;background:rgba(255,255,255,.94);border-bottom:1px solid rgba(220,233,230,.9);box-shadow:0 5px 24px rgba(18,63,67,.035)}
.bar{max-width:1200px;margin:auto;padding:17px 28px;display:flex;align-items:center;justify-content:space-between;gap:28px}
.brand{display:inline-flex;align-items:center;font-size:25px;font-weight:900;letter-spacing:-.055em;color:var(--navy);text-decoration:none}
.brand span{color:var(--teal)}
nav{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}
nav a{font-size:13px;font-weight:700;text-decoration:none;color:var(--muted);padding:8px 11px;border-radius:999px;transition:background .18s ease,color .18s ease}
nav a[aria-current=page],nav a:hover{color:var(--navy);background:var(--soft)}
main{max-width:1200px;margin:auto;padding:66px 28px 94px}
.hero{position:relative;isolation:isolate;overflow:hidden;max-width:none;padding:54px clamp(26px,5vw,64px) 58px;margin:0 0 28px;border:1px solid rgba(200,232,223,.9);border-radius:26px;background:linear-gradient(115deg,#fff 0%,#f1faf7 58%,#e4f2ef 100%);box-shadow:var(--shadow)}
.hero:after{content:"";position:absolute;z-index:-1;width:340px;height:340px;right:-95px;top:-170px;border:1px solid rgba(22,124,128,.15);border-radius:50%;box-shadow:0 0 0 35px rgba(22,124,128,.035),0 0 0 75px rgba(22,124,128,.025)}
.eyebrow{display:inline-flex;align-items:center;gap:9px;font-size:11px;font-weight:850;letter-spacing:.16em;color:var(--teal)}
.eyebrow:before{content:"";display:inline-block;width:22px;height:2px;border-radius:2px;background:var(--teal)}
h1{font-size:clamp(38px,5.5vw,66px);line-height:1.06;letter-spacing:-.06em;color:var(--navy);max-width:850px;margin:18px 0 20px}
.intro{font-size:clamp(17px,1.8vw,21px);line-height:1.7;color:var(--muted);max-width:760px;margin:0}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.section{position:relative;overflow:hidden;background:rgba(255,255,255,.94);border:1px solid var(--line);border-radius:17px;padding:26px;min-height:178px;box-shadow:0 5px 18px rgba(18,63,67,.035);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
.section:before{content:"";position:absolute;left:0;top:0;width:100%;height:3px;background:linear-gradient(90deg,var(--teal),#8bcfc0);opacity:.8}
.section:hover{transform:translateY(-4px);border-color:#b8d9d1;box-shadow:0 16px 32px rgba(18,63,67,.09)}
.section h2{font-size:18px;line-height:1.35;letter-spacing:-.025em;margin:2px 0 11px;color:var(--navy)}
.section p{margin:0;color:var(--muted);font-size:15px;line-height:1.7}
footer{border-top:1px solid var(--line);background:#fff;color:var(--muted)}
.foot{max-width:1200px;margin:auto;padding:24px 28px;font-size:13px}
@media(max-width:850px){.bar{align-items:flex-start;flex-direction:column;gap:12px}nav{justify-content:flex-start;margin-left:-8px;gap:5px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}main{padding:42px 22px 72px}.hero{padding:42px 34px 46px}}
@media(max-width:560px){.bar{padding:14px 18px}nav{width:100%;gap:4px 3px}nav a{font-size:12px;padding:7px 9px}.grid{grid-template-columns:1fr;gap:13px}.section{min-height:0;padding:22px}.hero{padding:34px 23px 38px;border-radius:19px;margin-bottom:18px}.hero:after{width:230px;height:230px;right:-130px;top:-120px}h1{font-size:clamp(35px,10vw,46px)}main{padding:25px 16px 54px}.foot{padding:20px 18px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important;animation:none!important}}
</style>
</head>
<body>
<header><div class="bar"><a class="brand" href="/website">EP<span>ER</span></a><nav aria-label="Main navigation">${links}</nav></div></header>
<main><div class="hero"><div class="eyebrow">${page.eyebrow}</div><h1>${page.title}</h1><p class="intro">${page.intro}</p></div><div class="grid">${sections}</div></main>
<footer><div class="foot">EPER · Build the application. Shape the workflow.</div></footer>
</body></html>`;
}
