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
    throw new RangeError(\`Unknown public website route: \${pathname}\`);
  }
  const pageClass = pathname === "/website" ? "home" : pathname.slice("/website/".length).replace(/[^a-z0-9-]/g, "");
  const links = nav.map(([href, label]) =>
    \`<a href="\${href}"\${href === pathname ? ' aria-current="page"' : ""}>\${label}</a>\`
  ).join("");
  const sections = page.sections.map(([heading, copy], index) =>
    \`<section class="section"><span class="section-index" aria-hidden="true">\${String(index + 1).padStart(2, "0")}</span><h2>\${heading}</h2><p>\${copy}</p><span class="section-mark" aria-hidden="true"></span></section>\`
  ).join("");
  return \`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="EPER is a platform for designing, governing and running configurable business applications.">
<title>\${page.title} | EPER</title>
<style>
:root{color-scheme:light;--ink:#142f38;--muted:#607780;--line:#dce8e8;--bg:#f4f7f8;--navy:#102f3c;--teal:#087f83;--aqua:#53c4b2;--soft:#e7f4f1;--shadow:0 24px 70px rgba(16,47,60,.10);--max:1240px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(ellipse at 92% 4%,rgba(83,196,178,.15),transparent 30%),linear-gradient(180deg,#f8fbfb 0%,var(--bg) 55%,#f7f9fa 100%);color:var(--ink);font:16px/1.65 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--teal);text-underline-offset:4px}
a:focus-visible{outline:3px solid #45b5a8;outline-offset:4px;border-radius:5px}
header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.88);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid rgba(220,232,232,.85)}
.bar{max-width:var(--max);margin:auto;padding:16px 32px;display:flex;align-items:center;justify-content:space-between;gap:28px}
.brand{display:inline-flex;align-items:center;font-size:28px;font-weight:950;letter-spacing:-.07em;color:var(--navy);text-decoration:none}
.brand span{color:var(--teal)}
nav{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
nav a{font-size:12px;font-weight:750;text-decoration:none;color:#536d75;padding:9px 12px;border-radius:999px;transition:background .2s ease,color .2s ease,transform .2s ease}
nav a[aria-current=page],nav a:hover{color:var(--navy);background:var(--soft)}
nav a:hover{transform:translateY(-1px)}
main{max-width:var(--max);margin:auto;padding:58px 32px 100px}
.hero{position:relative;isolation:isolate;overflow:hidden;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(250px,.75fr);align-items:center;gap:32px;min-height:370px;padding:56px clamp(30px,5vw,70px);margin:0 0 30px;border:1px solid rgba(202,224,222,.9);border-radius:30px;background:linear-gradient(112deg,#fff 0%,#f2faf8 55%,#e4f4f0 100%);box-shadow:var(--shadow)}
.hero:before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(120deg,transparent 50%,rgba(8,127,131,.035) 100%);pointer-events:none}
.hero-copy{position:relative;z-index:2}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:10px;font-weight:900;letter-spacing:.2em;color:var(--teal)}
.eyebrow:before{content:"";display:inline-block;width:27px;height:2px;border-radius:2px;background:var(--aqua)}
h1{font-size:clamp(42px,5vw,68px);line-height:1.04;letter-spacing:-.065em;color:var(--navy);max-width:790px;margin:20px 0 21px}
.intro{font-size:clamp(17px,1.6vw,20px);line-height:1.75;color:#5b737b;max-width:720px;margin:0}
.hero-visual{position:relative;min-height:245px;display:flex;align-items:center;justify-content:center;perspective:900px}
.orbit{position:absolute;width:260px;height:260px;border:1px solid rgba(8,127,131,.18);border-radius:50%;box-shadow:0 0 0 24px rgba(8,127,131,.035),0 0 0 52px rgba(8,127,131,.025)}
.orbit:before,.orbit:after{content:"";position:absolute;border-radius:50%;background:var(--aqua);box-shadow:0 0 0 7px rgba(83,196,178,.14)}
.orbit:before{width:10px;height:10px;top:34px;right:28px}
.orbit:after{width:7px;height:7px;bottom:35px;left:22px;background:#0b8586}
.visual-panel{position:relative;width:min(100%,310px);padding:17px;border:1px solid rgba(255,255,255,.9);border-radius:18px;background:rgba(255,255,255,.88);box-shadow:0 25px 55px rgba(16,47,60,.16);transform:rotateY(-9deg) rotateX(3deg)}
.visual-top{display:flex;align-items:center;gap:5px;padding-bottom:14px;border-bottom:1px solid #e7eeee}
.visual-dot{width:6px;height:6px;border-radius:50%;background:#b8d5d1}
.visual-line{height:7px;border-radius:10px;background:#e7f0ef;margin-left:auto;width:72px}
.visual-body{display:grid;grid-template-columns:62px 1fr;gap:12px;padding-top:14px}
.visual-side{display:grid;gap:7px;align-content:start}
.visual-side i{height:7px;border-radius:8px;background:#e5f0ee}
.visual-side i:nth-child(2){width:75%;background:#bce5dc}
.visual-main{display:grid;gap:9px}
.visual-banner{height:48px;border-radius:9px;background:linear-gradient(110deg,#e4f4ef,#ccebe2)}
.visual-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.visual-tiles i{height:35px;border-radius:7px;background:#f0f5f4;border:1px solid #e4edeb}
.visual-flow{display:flex;align-items:center;gap:5px;margin-top:2px}
.visual-flow i{height:5px;flex:1;border-radius:8px;background:#b9dfd7}
.visual-flow i:nth-child(2){background:#58bcae}
.visual-flow i:nth-child(3){background:#d8eae6}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;counter-reset:section}
.section{counter-increment:section;position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;align-items:flex-start;min-height:205px;padding:27px 27px 25px;border:1px solid var(--line);border-radius:18px;background:rgba(255,255,255,.94);box-shadow:0 7px 22px rgba(16,47,60,.045);transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease}
.section:before{content:"";position:absolute;z-index:-1;inset:0 0 auto;height:3px;background:linear-gradient(90deg,var(--teal),#83d3c2);opacity:.85}
.section-index{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:#e8f5f1;color:#087f83;font-size:11px;font-weight:900;letter-spacing:.05em;margin-bottom:21px}
.section h2{font-size:19px;line-height:1.35;letter-spacing:-.035em;margin:0 0 10px;color:var(--navy)}
.section p{margin:0;color:var(--muted);font-size:14px;line-height:1.75}
.section-mark{position:absolute;right:22px;bottom:22px;width:26px;height:1px;background:#c4dfd9;transition:width .22s ease}
.section:hover{transform:translateY(-5px);border-color:#b5d8d0;box-shadow:0 19px 38px rgba(16,47,60,.10)}
.section:hover .section-mark{width:43px;background:var(--teal)}
/* Page-specific composition: same approved copy, more intentional visual rhythm. */
.platform .hero,.capabilities .hero,.how-it-works .hero,.use-cases .hero,.security-governance .hero,.resources .hero,.contact .hero{min-height:340px}
.capabilities .grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.capabilities .section:nth-child(4),.capabilities .section:nth-child(5){min-height:175px}
.how-it-works .grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.how-it-works .section{min-height:235px}
.how-it-works .section-index{width:42px;height:42px;border-radius:50%;font-size:12px}
.security-governance .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.security-governance .section{min-height:180px}
.resources .section{min-height:185px}
.contact .grid{grid-template-columns:repeat(3,minmax(0,1fr))}
footer{border-top:1px solid var(--line);background:rgba(255,255,255,.9)}
.foot{max-width:var(--max);margin:auto;padding:25px 32px;font-size:12px;letter-spacing:.025em;color:#6a8086}
@media(max-width:980px){.bar{align-items:flex-start;flex-direction:column;gap:10px}.bar nav{justify-content:flex-start}main{padding:40px 22px 76px}.hero{grid-template-columns:minmax(0,1.2fr) minmax(190px,.8fr);gap:15px;padding:42px 36px;min-height:320px}.grid,.capabilities .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.how-it-works .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:620px){.bar{padding:13px 17px}.brand{font-size:25px}nav{width:100%;gap:3px 2px}nav a{font-size:11px;padding:7px 9px}.hero{display:block;padding:34px 23px 28px;border-radius:21px;margin-bottom:17px;min-height:0}.hero-visual{min-height:175px;margin-top:14px}.orbit{width:180px;height:180px}.visual-panel{width:230px;padding:12px}.visual-banner{height:34px}.visual-tiles i{height:25px}.grid,.capabilities .grid,.how-it-works .grid,.security-governance .grid,.contact .grid{grid-template-columns:1fr;gap:12px}.section,.how-it-works .section,.security-governance .section{min-height:0;padding:22px}.section-index{margin-bottom:15px}h1{font-size:clamp(36px,10vw,48px);margin:16px 0 14px}.intro{font-size:16px;line-height:1.7}main{padding:24px 15px 54px}.foot{padding:20px 17px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important;animation:none!important}}
</style>
</head>
<body class="\${pageClass}">
<header><div class="bar"><a class="brand" href="/website">EP<span>ER</span></a><nav aria-label="Main navigation">\${links}</nav></div></header>
<main><section class="hero"><div class="hero-copy"><div class="eyebrow">\${page.eyebrow}</div><h1>\${page.title}</h1><p class="intro">\${page.intro}</p></div><div class="hero-visual" aria-hidden="true"><div class="orbit"></div><div class="visual-panel"><div class="visual-top"><i class="visual-dot"></i><i class="visual-dot"></i><i class="visual-dot"></i><i class="visual-line"></i></div><div class="visual-body"><div class="visual-side"><i></i><i></i><i></i><i></i><i></i></div><div class="visual-main"><div class="visual-banner"></div><div class="visual-tiles"><i></i><i></i><i></i></div><div class="visual-flow"><i></i><i></i><i></i></div></div></div></div></div></section><div class="grid">\${sections}</div></main>
<footer><div class="foot">EPER · Build the application. Shape the workflow.</div></footer>
</body></html>\`;
}
