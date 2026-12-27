const pages = {
  "/website": {
    title: "Build the application. Shape the workflow.",
    eyebrow: "EPER PLATFORM",
    intro: "A platform for designing, governing and running the applications your organisation needs.",
    sections: [
      ["Applications shaped around your operation", "Every organisation has processes that cross teams, roles, information and decisions. EPER provides a configurable foundation for bringing those elements into one application model. Define the information people work with, the steps they follow and the rules that guide each process—around the needs of the operation rather than a fixed, one-size-fits-all module."],
      ["From definition to a controlled release", "An application is more than a collection of screens. Its data, roles, workflows, rules and integrations need to work together as one coherent definition. EPER brings these elements into a governed lifecycle: shape the definition, validate it, obtain the required approval and publish a version for operation."],
      ["A clear boundary between design and operation", "Changes made while designing an application should not silently alter the version people are already using. EPER separates work in progress from published versions. This gives teams a defined point at which a change is reviewed and approved before it becomes part of operational execution."],
      ["Responsibilities that remain visible", "Application creation, approval and day-to-day operation can involve different people. EPER is designed around role boundaries, controlled permissions and records of governed actions, helping organisations make responsibility part of the application lifecycle."],
      ["A foundation for different business needs", "The same platform capabilities can support different application contexts. Teams can compose workflows, rules, data and user experiences for their own operating needs while retaining a consistent approach to definition, governance and execution."]
    ]
  },
  "/website/platform": {
    title: "One platform. From application design to runtime.",
    eyebrow: "PLATFORM",
    intro: "EPER brings application definition, workflow orchestration, rules, user experience and runtime execution into a governed lifecycle.",
    sections: [
      ["Start with an application definition", "An EPER application brings together the elements required to describe how an operation should work. This includes its data model, roles, screens, workflows, rules, access policies, integrations and release information. Keeping these elements connected makes it easier to reason about the application as a whole instead of treating each configuration area as an isolated task."],
      ["Design the experience and the process together", "The screens people use are only one part of the application. They need to reflect the process state, the information available to a role and the decisions that can be made at that point. EPER's designer, workflow and rule capabilities are intended to work together so that the user experience follows the defined operating process."],
      ["Validate before publication", "A definition should be checked before it is promoted into use. Validation provides a checkpoint to identify incomplete or inconsistent configuration. The approval boundary then makes the release decision explicit, rather than treating every saved change as ready for operational use."],
      ["Publish a version that can be operated", "Publication establishes a version of the application for runtime execution. Draft changes remain separate from the published definition, providing a clear distinction between proposed configuration and the version intended to run."],
      ["Operate with governance in place", "Runtime activity takes place within defined access boundaries and application rules. Shared platform services support concerns such as identity, authorisation, audit, integrations, notifications and observability. The precise services used depend on the application being designed."]
    ]
  },
  "/website/capabilities": {
    title: "The capabilities to shape an application.",
    eyebrow: "CAPABILITIES",
    intro: "Compose the capabilities required by each application instead of starting from a fixed catalogue of domain-specific modules.",
    sections: [
      ["Workflow", "Describe how work moves through an application. Model process states, assignments, transitions and the conditions under which work progresses. Workflow provides the structure for coordinating people and activities across a multi-step operation."],
      ["Rule Engine", "Represent decision logic as defined rules rather than scattering conditions throughout an application. Rules evaluate configured conditions and produce explicit outcomes that can guide workflow behaviour and application decisions."],
      ["Designer", "Define the screens through which people interact with an application. Screen design includes layouts, field bindings, role-aware experiences, responsive variants and interaction states, so the interface can reflect both the information and the task at hand."],
      ["Application data", "Describe the information an application needs to capture and use. Application-owned data structures provide a foundation for records and operational context, while access to that information remains subject to the application's defined boundaries."],
      ["Identity and authorisation", "Connect application activity to recognised identities and permissions. Access decisions need to be enforced by the application services, not merely hidden or shown in the interface. Role boundaries help keep responsibilities and available actions explicit."],
      ["Shared platform services", "Applications may use common services for audit, integrations, notifications and observability. These capabilities provide reusable foundations while allowing each application to define the operational behaviour it requires."]
    ]
  },
  "/website/how-it-works": {
    title: "A governed path from idea to operation.",
    eyebrow: "HOW IT WORKS",
    intro: "Shape an application, validate its definition, obtain approval, publish a version and operate against that published version.",
    sections: [
      ["01 · Define the application", "Begin with the process and the people involved. Identify the roles, information, screens, workflow steps, decisions and integrations the application needs. Bring these elements into a connected application definition so that the intended behaviour can be reviewed as a whole."],
      ["02 · Validate the definition", "Before release, check that the configured elements are sufficiently complete and consistent. Validation findings give the team an opportunity to correct issues while the application is still being prepared, rather than discovering avoidable gaps during operation."],
      ["03 · Review and approve", "Route the proposed definition through the appropriate approval responsibility. The person or role authorised to approve a release should be distinct from the act of editing the configuration where the governance model requires that separation. Approval is an explicit decision, not an automatic consequence of saving."],
      ["04 · Publish a version", "Once approved, publish the application definition as a version for runtime use. This creates a reference point for what has been released. Subsequent design work can proceed separately without silently changing the published version."],
      ["05 · Operate and manage exceptions", "People use the application within their assigned roles and permissions. Operational activity can be subject to audit and defined exception-handling paths. When a change is needed, it follows the design, validation and approval lifecycle before a new version is published."]
    ]
  },
  "/website/use-cases": {
    title: "Shape applications around real operating needs.",
    eyebrow: "USE CASES",
    intro: "Illustrative examples of the kinds of operational applications teams can design with a configurable platform.",
    sections: [
      ["Service operations", "A service process may begin with a request, move through triage and assignment, require a decision or approval, and finish with resolution. An application can bring the request information, responsible roles, process states and decision rules into one managed flow. The exact steps and permissions are defined around the organisation's service model."],
      ["Business process management", "Processes that span departments often involve hand-offs, conditional decisions and records that must remain connected. EPER can be used to define the workflow, the information collected at each stage and the rules that determine what happens next. This helps teams make the process explicit and easier to review."],
      ["Partner and customer journeys", "External-facing journeys need to account for different participant roles and the information each role is permitted to access. An application can define role-aware screens and connect user actions to the underlying workflow and application data, with access decisions enforced by the application."],
      ["Internal operational applications", "Organisations may need applications for coordination, approvals, tracking and other operational activities that do not fit neatly into an off-the-shelf product. EPER's configurable capabilities provide building blocks for shaping these applications while retaining a consistent lifecycle for validation, approval and publication."]
    ]
  },
  "/website/security-governance": {
    title: "Governance built into the application lifecycle.",
    eyebrow: "SECURITY & GOVERNANCE",
    intro: "Application access and execution are governed through defined roles, server-side authorisation and controlled lifecycle transitions.",
    sections: [
      ["Access boundaries", "An application's access model should reflect its organisation, tenant, application and user-role boundaries. Authorisation must be enforced by the server for each protected operation. Hiding a control in the interface is not a substitute for checking whether the person making the request is permitted to perform that action."],
      ["Separation of responsibilities", "The people who configure an application, approve its release and operate it may have different responsibilities. Explicit role boundaries help ensure that sensitive actions are performed by the appropriate people and that approval is not confused with routine editing."],
      ["Published versions", "A published application version provides a controlled reference for runtime behaviour. Draft work remains separate from the released version, allowing proposed changes to be reviewed before they are promoted. This distinction supports predictable change management."],
      ["Accountability and audit", "Governed actions should leave an appropriate record of what happened and who was responsible. Audit information supports review of approvals, changes and operational decisions. The records retained should align with the application's governance and operational requirements."],
      ["Controlled exceptions and recovery", "Operational systems need defined ways to handle failures, retries and work that requires attention. Recovery actions should be explicit, permission-checked and traceable. They should not bypass the application's tenant, role or approval boundaries."]
    ]
  },
  "/website/resources": {
    title: "Explore the EPER platform.",
    eyebrow: "RESOURCES",
    intro: "Use these overview pages to understand the platform model, application lifecycle and capability areas.",
    sections: [
      ["Platform overview", "Start with the overall EPER model: how an application is defined, how its elements fit together and how a governed definition becomes a version for runtime execution. This is the best starting point for understanding the relationship between design-time work and operational use."],
      ["Capability overview", "Explore the building blocks available when shaping an application, including workflow, rules, designer, application data and shared platform services. Consider how these capabilities combine to support a complete process rather than evaluating each one in isolation."],
      ["Lifecycle overview", "Follow an application through definition, validation, approval, publication and operation. The lifecycle view explains where responsibilities change, why published versions are distinct from drafts and how proposed changes move through controlled release."],
      ["Governance overview", "Understand the role of access boundaries, separation of responsibilities, audit and controlled recovery. These concerns are part of how an application is designed and operated, not a final layer added after the functional work is complete."]
    ]
  },
  "/website/industries": {
    title: "Applications for the way your industry works.",
    eyebrow: "INDUSTRIES",
    intro: "EPER's configurable application foundation can be shaped around the workflows, roles, information and governance needs found across different sectors. These are illustrative areas of fit, not claims of pre-built industry products.",
    sections: [
      ["Education", "<strong>Business challenges:</strong> Requests and approvals often cross admissions, academic, finance and administration teams.<br><strong>Potential applications:</strong> Admissions processing, student service requests, fee operations and institutional coordination.<br><strong>Example workflow:</strong> Student request → document verification → department review → approval → resolution.<br><strong>Relevant capabilities:</strong> Role-aware screens, workflow, rules, application data and audit."],
      ["Healthcare", "<strong>Business challenges:</strong> Administrative coordination can span enquiries, appointments, facilities, support teams and approvals.<br><strong>Potential applications:</strong> Enquiry handling, appointment administration, internal service requests and follow-up coordination.<br><strong>Example workflow:</strong> Request received → details checked → team assigned → action recorded → requester updated.<br><strong>Relevant capabilities:</strong> Workflow, role-based access, application data, notifications and audit. Clinical or regulated use requires domain-specific design, controls and validation."],
      ["Banking and financial services", "<strong>Business challenges:</strong> Customer and internal processes involve evidence collection, reviews, approvals and exceptions that need traceable decisions.<br><strong>Potential applications:</strong> Onboarding administration, document review, service requests and internal case routing.<br><strong>Example workflow:</strong> Application received → evidence checked → review assigned → decision approved → case closed.<br><strong>Relevant capabilities:</strong> Rules, workflow, access boundaries, audit and controlled release. Regulatory obligations must be assessed for each deployment."],
      ["Manufacturing", "<strong>Business challenges:</strong> Plant operations coordinate requests, inspections, maintenance and issue escalation across shifts and teams.<br><strong>Potential applications:</strong> Quality checks, maintenance requests, production support and material movement coordination.<br><strong>Example workflow:</strong> Issue reported → priority assessed → owner assigned → corrective action → verification.<br><strong>Relevant capabilities:</strong> Workflow, rules, operational records, role-aware interfaces and exception handling."],
      ["Retail and e-commerce", "<strong>Business challenges:</strong> Customer and order-related work moves between sales, service, fulfilment, inventory and partner teams.<br><strong>Potential applications:</strong> Returns, customer service cases, inventory requests, partner coordination and approval flows.<br><strong>Example workflow:</strong> Return requested → eligibility checked → approval → fulfilment action → customer notified.<br><strong>Relevant capabilities:</strong> Workflow, rules, customer/partner journeys, application data and integrations."],
      ["Logistics and supply chain", "<strong>Business challenges:</strong> Shipment activity involves hand-offs, status changes and exceptions across multiple organisations and operating teams.<br><strong>Potential applications:</strong> Dispatch coordination, delivery exceptions, partner requests and shipment issue management.<br><strong>Example workflow:</strong> Exception reported → shipment identified → responsible party assigned → resolution confirmed → status updated.<br><strong>Relevant capabilities:</strong> Workflow, role-based access, operational data, notifications and audit."],
      ["Construction and infrastructure", "<strong>Business challenges:</strong> Project delivery requires coordination among site teams, contractors, consultants and project management.<br><strong>Potential applications:</strong> Site requests, contractor onboarding, approvals, asset records and issue tracking.<br><strong>Example workflow:</strong> Site issue raised → responsible team assigned → review → corrective action → closure approval.<br><strong>Relevant capabilities:</strong> Workflow, rules, document-linked records, role boundaries and progress visibility."],
      ["Professional and business services", "<strong>Business challenges:</strong> Client work can involve repeatable intake, document collection, reviews, approvals and service hand-offs.<br><strong>Potential applications:</strong> Client onboarding, case management, service delivery and internal approvals.<br><strong>Example workflow:</strong> Client request → information gathered → specialist assigned → review → service completed.<br><strong>Relevant capabilities:</strong> Designer, workflow, rules, application data and audit."],
      ["Government and public services", "<strong>Business challenges:</strong> Service requests may pass through several departments, eligibility checks and accountable approval stages.<br><strong>Potential applications:</strong> Application intake, stakeholder requests, case routing and service tracking.<br><strong>Example workflow:</strong> Request submitted → completeness checked → department routed → decision recorded → outcome communicated.<br><strong>Relevant capabilities:</strong> Workflow, role-based access, application data, audit and controlled recovery. Public-sector security and compliance requirements must be assessed for each deployment."]
    ]
  },
  "/website/contact": {
    title: "Start with a discovery conversation.",
    eyebrow: "CONTACT",
    intro: "Discuss the application you want to shape, the teams involved and the governance your organisation requires.",
    sections: [
      ["Discovery", "Begin with the operating need. What process are you trying to improve or bring together? Which teams and roles take part? What information is needed, what decisions are made and where do hand-offs or approvals occur? A clear view of the current process provides a practical starting point."],
      ["Solution fit", "Explore how the process could be represented through application data, screens, workflows and rules. Identify the access boundaries, integrations and governance responsibilities that need to be considered. The objective is to understand fit and scope before making assumptions about implementation."],
      ["Next step", "A useful first discussion should establish the business context, the intended users, the process boundaries and the outcomes that matter. Contact details and form submission will be enabled once an approved contact endpoint and privacy process are configured."]
    ]
  }
} as const;

const nav = [
  ["/website", "Home"],
  ["/website/platform", "Platform"],
  ["/website/capabilities", "Capabilities"],
  ["/website/how-it-works", "How it works"],
  ["/website/use-cases", "Use cases"],
  ["/website/industries", "Industries"],
  ["/website/security-governance", "Security & Governance"],
  ["/website/resources", "Resources"],
  ["/website/contact", "Contact"]
] as const;

export function isPublicWebsiteRequest(request: { url?: string }): boolean {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  return Object.prototype.hasOwnProperty.call(pages, pathname);
}

export function renderPublicWebsiteHtml(pathname: string, enquirySubmitted = false, enquiryAvailable = false): string {
  const page = pages[pathname as keyof typeof pages];
  if (!page) {
    throw new RangeError(`Unknown public website route: ${pathname}`);
  }
  const pageClass = pathname === "/website" ? "home" : pathname.slice("/website/".length).replace(/[^a-z0-9-]/g, "");
  const links = nav.map(([href, label]) =>
    `<a href="${href}"${href === pathname ? ' aria-current="page"' : ""}>${label}</a>`
  ).join("");
  const industryAnchors = ["education", "healthcare", "financial-services", "manufacturing", "retail", "logistics", "construction", "professional-services", "public-services"];
  const sections = page.sections.map(([heading, copy], index) => {
    const sectionId = pageClass === "industries" ? ` id="${industryAnchors[index]}"` : "";
    return `<section class="section"${sectionId}><span class="section-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><h2>${heading}</h2><div class="section-copy">${copy}</div><span class="section-mark" aria-hidden="true"></span></section>`;
  }).join("");
  const contactForm = pathname === "/website/contact" ? (enquiryAvailable ? `
    <section class="enquiry-panel" aria-labelledby="enquiry-heading">
      <div class="enquiry-copy"><span class="eyebrow">PRIVATE ENQUIRY</span><h2 id="enquiry-heading">Tell us what you are looking to build.</h2><p>Share a few details and the EPER team can follow up privately. Your contact details are not displayed on this website.</p>
      ${enquirySubmitted ? '<p class="enquiry-success" role="status">Thank you. Your enquiry has been received.</p>' : ''}
      </div>
      <form class="enquiry-form" method="post" action="/api/public/enquiries">
        <label>Your name<input name="name" autocomplete="name" maxlength="120" required></label>
        <label>Work email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
        <label>Organisation <span>(optional)</span><input name="organisation" autocomplete="organization" maxlength="160"></label>
        <label>Phone <span>(optional)</span><input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>
        <label class="full">What would you like to discuss?<input name="subject" maxlength="160" required></label>
        <label class="full">Message<textarea name="message" rows="5" maxlength="5000" required></textarea></label>
        <div class="enquiry-trap" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <button type="submit">Send private enquiry</button>
        <p class="enquiry-privacy">Please do not include passwords, payment details or other sensitive information.</p>
      </form>
    </section>` : `
    <section class="enquiry-panel" aria-labelledby="enquiry-heading">
      <div class="enquiry-copy"><span class="eyebrow">PRIVATE ENQUIRY</span><h2 id="enquiry-heading">Private enquiries are temporarily unavailable.</h2><p>Please try again later.</p></div>
    </section>`) : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="EPER is a platform for designing, governing and running configurable business applications.">
<title>${page.title} | EPER</title>
<style>
@font-face{font-family:Inter;src:url("/assets/fonts/inter-latin-400-normal.woff2") format("woff2");font-style:normal;font-weight:400;font-display:swap}
@font-face{font-family:Inter;src:url("/assets/fonts/inter-latin-600-normal.woff2") format("woff2");font-style:normal;font-weight:600;font-display:swap}
@font-face{font-family:Inter;src:url("/assets/fonts/inter-latin-700-normal.woff2") format("woff2");font-style:normal;font-weight:700;font-display:swap}
:root{color-scheme:light;--ink:#142f38;--muted:#607780;--line:#dce8e8;--bg:#f4f7f8;--navy:#102f3c;--teal:#087f83;--aqua:#53c4b2;--soft:#e7f4f1;--shadow:0 24px 70px rgba(16,47,60,.10);--max:1240px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(ellipse at 92% 4%,rgba(83,196,178,.15),transparent 30%),linear-gradient(180deg,#f8fbfb 0%,var(--bg) 55%,#f7f9fa 100%);color:var(--ink);font:15px/1.55 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--teal);text-underline-offset:4px}
a:focus-visible{outline:3px solid #45b5a8;outline-offset:4px;border-radius:5px}
header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.88);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid rgba(220,232,232,.85)}
.bar{max-width:var(--max);margin:auto;padding:12px 28px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.brand{display:inline-flex;align-items:center;font-size:25px;font-weight:950;letter-spacing:-.07em;color:var(--navy);text-decoration:none}
.brand span{color:var(--teal)}
nav{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
nav a{font-size:12px;font-weight:750;text-decoration:none;color:#536d75;padding:7px 10px;border-radius:999px;transition:background .2s ease,color .2s ease,transform .2s ease}
nav a[aria-current=page],nav a:hover{color:var(--navy);background:var(--soft)}
nav a:hover{transform:translateY(-1px)}
main{max-width:var(--max);margin:auto;padding:44px 28px 76px}
.hero{position:relative;isolation:isolate;overflow:hidden;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(250px,.75fr);align-items:center;gap:24px;min-height:310px;padding:42px clamp(26px,4vw,52px);margin:0 0 22px;border:1px solid rgba(202,224,222,.9);border-radius:22px;background:linear-gradient(112deg,#fff 0%,#f2faf8 55%,#e4f4f0 100%);box-shadow:var(--shadow)}
.hero:before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(120deg,transparent 50%,rgba(8,127,131,.035) 100%);pointer-events:none}
.hero-copy{position:relative;z-index:2}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:10px;font-weight:900;letter-spacing:.2em;color:var(--teal)}
.eyebrow:before{content:"";display:inline-block;width:27px;height:2px;border-radius:2px;background:var(--aqua)}
h1{font-size:clamp(38px,4.4vw,58px);line-height:1.06;letter-spacing:-.06em;color:var(--navy);max-width:790px;margin:14px 0 15px}
.intro{font-size:clamp(16px,1.4vw,18px);line-height:1.6;color:#5b737b;max-width:720px;margin:0}
.hero-visual{position:relative;min-height:215px;display:flex;align-items:center;justify-content:center;perspective:900px}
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
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;counter-reset:section}
.section{counter-increment:section;position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;align-items:flex-start;min-height:180px;padding:22px 22px 20px;border:1px solid var(--line);border-radius:15px;background:rgba(255,255,255,.94);box-shadow:0 7px 22px rgba(16,47,60,.045);transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease}
.section:before{content:"";position:absolute;z-index:-1;inset:0 0 auto;height:3px;background:linear-gradient(90deg,var(--teal),#83d3c2);opacity:.85}
.section-index{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:#e8f5f1;color:#087f83;font-size:11px;font-weight:900;letter-spacing:.05em;margin-bottom:15px}
.section h2{font-size:18px;line-height:1.35;letter-spacing:-.035em;margin:0 0 8px;color:var(--navy)}
.section p{margin:0;color:var(--muted);font-size:13px;line-height:1.65}
.section-copy{margin:0;color:var(--muted);font-size:13px;line-height:1.75}
.section-copy strong{display:block;margin-top:12px;color:var(--navy);font-size:11px;letter-spacing:.035em}
.section-copy strong:first-child{margin-top:0}
.industries .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.industries .section{min-height:300px}
.industries .section-index{margin-bottom:14px}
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
.enquiry-panel{display:grid;grid-template-columns:.8fr 1.2fr;gap:24px;margin-top:24px;padding:26px;border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:var(--shadow)}
.enquiry-copy h2{font-size:30px;line-height:1.15;letter-spacing:-.045em;color:var(--navy);margin:18px 0 12px}
.enquiry-copy p{color:var(--muted);font-size:14px}
.enquiry-success{padding:12px 14px;border-radius:10px;background:#e8f5f1;color:#14525a!important;font-weight:750}
.enquiry-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.enquiry-form label{display:flex;flex-direction:column;gap:6px;color:var(--navy);font-size:12px;font-weight:750}
.enquiry-form label span{display:inline;color:var(--muted);font-weight:450}
.enquiry-form input,.enquiry-form textarea{width:100%;border:1px solid #cbdcda;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:var(--ink);background:#fbfdfd}
.enquiry-form input:focus,.enquiry-form textarea:focus{outline:3px solid rgba(8,127,131,.16);border-color:var(--teal)}
.enquiry-form .full{grid-column:1/-1}
.enquiry-form button{justify-self:start;border:0;border-radius:999px;padding:13px 20px;background:var(--navy);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.enquiry-form button:hover{background:var(--teal)}
.enquiry-privacy{align-self:center;margin:0;color:var(--muted);font-size:11px}
.enquiry-trap{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
footer{border-top:1px solid var(--line);background:#fff}
.footer-wrap{max-width:var(--max);margin:auto;padding:40px 28px 32px;display:grid;grid-template-columns:1.15fr .9fr 1.2fr 1fr;gap:26px}
.footer-brand .brand{font-size:31px}
.footer-brand p{margin:13px 0 0;color:var(--navy);font-size:14px;font-weight:750}
.footer-brand .footer-note{max-width:245px;color:var(--muted);font-size:12px;font-weight:450;line-height:1.7}
.footer-column{display:flex;flex-direction:column;align-items:flex-start;gap:9px}
.footer-column h2{margin:4px 0 9px;color:var(--navy);font-size:12px;letter-spacing:.12em;text-transform:uppercase}
.footer-column>a{font-size:12px;color:#607780;text-decoration:none;line-height:1.5}
.footer-column>a:hover{color:var(--teal);text-decoration:underline}
.footer-column p{margin:0;color:var(--muted);font-size:12px;line-height:1.7}
.footer-column .footer-cta{display:inline-flex;align-items:center;gap:12px;margin-top:8px;padding:10px 16px;border-radius:999px;background:var(--navy);color:white;font-weight:750;text-decoration:none}
.footer-column .footer-cta:hover{background:var(--teal);color:white;text-decoration:none}
.footer-column .contact-pending{margin-top:8px;font-size:11px;color:#829399}
.footer-bottom-cta{max-width:var(--max);margin:0 auto 24px;padding:20px 26px;border-radius:15px;background:linear-gradient(110deg,#102f3c,#14525a);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:24px}
.footer-bottom-cta h2{margin:0 0 5px;font-size:20px;letter-spacing:-.035em}
.footer-bottom-cta p{margin:0;color:#d0e3e1;font-size:13px}
.footer-bottom-cta a{flex:none;padding:11px 17px;border-radius:999px;background:#fff;color:#102f3c;font-size:12px;font-weight:800;text-decoration:none}
.footer-bottom-cta a:hover{background:#dff4ee}
.foot{max-width:var(--max);margin:auto;padding:19px 32px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:15px;font-size:11px;letter-spacing:.025em;color:#6a8086}
.foot a{color:#6a8086;text-decoration:none}
.foot a:hover{color:var(--teal)}
.contact main{padding-bottom:28px}
.contact .footer-wrap{padding-top:28px}

@media(max-width:980px){.footer-wrap{grid-template-columns:repeat(2,minmax(0,1fr));gap:30px}.industries .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bar{align-items:flex-start;flex-direction:column;gap:10px}.bar nav{justify-content:flex-start}main{padding:40px 22px 76px}.hero{grid-template-columns:minmax(0,1.2fr) minmax(190px,.8fr);gap:15px;padding:42px 36px;min-height:320px}.grid,.capabilities .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.how-it-works .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:620px){.footer-wrap{grid-template-columns:1fr;gap:26px;padding:36px 20px 30px}.industries .grid{grid-template-columns:1fr}.industries .section{min-height:0}.footer-bottom-cta{margin:0 15px 20px;padding:22px;align-items:flex-start;flex-direction:column}.footer-bottom-cta a{width:100%;text-align:center}.foot{padding:17px 20px;flex-wrap:wrap}.bar{padding:13px 17px}.brand{font-size:25px}nav{width:100%;gap:3px 2px}nav a{font-size:11px;padding:7px 9px}.hero{display:block;padding:34px 23px 28px;border-radius:21px;margin-bottom:17px;min-height:0}.hero-visual{min-height:175px;margin-top:14px}.orbit{width:180px;height:180px}.visual-panel{width:230px;padding:12px}.visual-banner{height:34px}.visual-tiles i{height:25px}.grid,.capabilities .grid,.how-it-works .grid,.security-governance .grid,.contact .grid{grid-template-columns:1fr;gap:12px}.section,.how-it-works .section,.security-governance .section{min-height:0;padding:22px}.section-index{margin-bottom:15px}h1{font-size:clamp(36px,10vw,48px);margin:16px 0 14px}.intro{font-size:16px;line-height:1.7}main{padding:24px 15px 54px}.foot{padding:20px 17px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important;animation:none!important}}
</style>
</head>
<body class="${pageClass}">
<header><div class="bar"><a class="brand" href="/website">EP<span>ER</span></a><nav aria-label="Main navigation">${links}</nav></div></header>
<main><section class="hero"><div class="hero-copy"><div class="eyebrow">${page.eyebrow}</div><h1>${page.title}</h1><p class="intro">${page.intro}</p></div><div class="hero-visual" aria-hidden="true"><div class="orbit"></div><div class="visual-panel"><div class="visual-top"><i class="visual-dot"></i><i class="visual-dot"></i><i class="visual-dot"></i><i class="visual-line"></i></div><div class="visual-body"><div class="visual-side"><i></i><i></i><i></i><i></i><i></i></div><div class="visual-main"><div class="visual-banner"></div><div class="visual-tiles"><i></i><i></i><i></i></div><div class="visual-flow"><i></i><i></i><i></i></div></div></div></div></div></section><div class="grid">${sections}</div>${contactForm}</main>
<footer>
<div class="footer-wrap">
  <div class="footer-brand">
    <a class="brand" href="/website">EP<span>ER</span></a>
    <p>Build the application. Shape the workflow.</p>
    <p class="footer-note">A configurable platform for designing, governing and operating business applications.</p>
  </div>
  <div class="footer-column">
    <h2>Explore EPER</h2>
    <a href="/website/platform">Platform</a>
    <a href="/website/capabilities">Capabilities</a>
    <a href="/website/how-it-works">How it works</a>
    <a href="/website/use-cases">Use cases</a>
    <a href="/website/security-governance">Security &amp; Governance</a>
    <a href="/website/resources">Resources</a>
  </div>
  <div class="footer-column">
    <h2>Industries</h2>
    <a href="/website/industries">All industries</a>
    <a href="/website/industries#education">Education</a>
    <a href="/website/industries#healthcare">Healthcare</a>
    <a href="/website/industries#financial-services">Banking &amp; Financial Services</a>
    <a href="/website/industries#manufacturing">Manufacturing</a>
    <a href="/website/industries#retail">Retail &amp; E-commerce</a>
    <a href="/website/industries#logistics">Logistics &amp; Supply Chain</a>
    <a href="/website/industries#construction">Construction &amp; Infrastructure</a>
    <a href="/website/industries#professional-services">Professional Services</a>
    <a href="/website/industries#public-services">Government &amp; Public Services</a>
  </div>
  <div class="footer-column footer-contact">
    <h2>Get in touch</h2>
    <p>Discuss your business process, application needs and governance requirements.</p>
    <a class="footer-cta" href="/website/contact">Contact EPER <span aria-hidden="true">↗</span></a>
    <p class="contact-pending">Business email and phone number will be added once confirmed.</p>
  </div>
</div>
<div class="footer-bottom-cta"><div><h2>Have a process you want to improve?</h2><p>Bring your business requirements. Let’s explore how EPER could support your workflows.</p></div><a href="/website/contact">Discuss your application&nbsp; ↗</a></div>
<div class="foot"><span>© 2026 EPER</span><span>Build the application. Shape the workflow.</span><a href="/website/security-governance">Security &amp; Governance</a></div>
</footer>
</body></html>`;
}
