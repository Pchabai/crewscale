// Crewscale static site generator. No dependencies: `node build.mjs` writes ./dist
import { mkdirSync, writeFileSync, rmSync, copyFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { site, services, industries, locations, guides } from './data/content.mjs';

const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const pages = []; // { path, priority }
// Asset URLs carry a content hash so browsers never mix a new page with an old cached stylesheet or script.
const ver = (f) => '/' + f + '?v=' + createHash('sha1').update(readFileSync('src/' + f)).digest('hex').slice(0, 8);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const svc = (slug) => services.find((s) => s.slug === slug);

const logo = `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="#FF8A33"><rect x="2" y="16" width="6" height="10"/><rect x="11" y="9" width="6" height="17"/><rect x="20" y="2" width="6" height="24"/></svg>`;

const org = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': site.domain + '/#org',
  name: site.name, url: site.domain, description: 'AI implementation for small businesses: phone answering, quoting, invoicing, scheduling, and reporting, installed one process at a time.',
  address: { '@type': 'PostalAddress', addressLocality: site.city, addressRegion: site.region, addressCountry: 'US' },
  areaServed: locations.map((l) => ({ '@type': 'City', name: `${l.city}, ${l.st}` })),
};

function layout({ path, title, desc, body, schema = [], priority = 0.6 }) {
  const url = site.domain + path;
  pages.push({ path, priority });
  const ld = [org, ...schema].map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0A1A2F">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800&family=Inter:wght@400;500;600&display=swap">
<link rel="stylesheet" href="${ver('styles.css')}">
${ld}
</head>
<body>
<div class="bp">
<header class="top wrap">
<a class="brand" href="/">${logo}Crewscale</a>
<nav class="main" aria-label="Main">
<a href="/#start">Start small</a><a href="/services">Services</a><a href="/industries">Industries</a><a href="/guides">Guides</a><a href="/about">About</a>
<a class="btn" href="/contact">Book an audit</a>
</nav>
</header>
</div>
<main>
${body}
</main>
<footer class="site">
<div class="wrap grid4">
<div><a class="brand" href="/">${logo}Crewscale</a><p class="muted" style="margin-top:12px">AI implementation for small business. Based in ${site.city}, ${site.region}.</p><h4 style="margin-top:24px">Guides</h4><ul>${guides.map((g) => `<li><a href="/guides/${g.slug}">${g.short || g.title.split(/[:(?]/)[0].trim()}</a></li>`).join('')}</ul></div>
<div><h4>Services</h4><ul>${services.map((s) => `<li><a href="/services/${s.slug}">${s.name}</a></li>`).join('')}</ul></div>
<div><h4>Industries</h4><ul>${industries.map((i) => `<li><a href="/industries/${i.slug}">${cap(i.name)}</a></li>`).join('')}</ul></div>
<div><h4>Areas</h4><ul>${locations.map((l) => `<li><a href="/locations/${l.slug}">${l.city}, ${l.st}</a></li>`).join('')}</ul></div>
</div>
<div class="wrap muted" style="margin-top:40px;font-size:14px">© ${new Date().getFullYear()} Crewscale · <a href="/contact">Contact</a></div>
</footer>
</body>
</html>`;
  const file = path === '/' ? 'index.html' : path.replace(/^\//, '') + '.html';
  const full = join(OUT, file);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html);
}

const cta = (h = 'Pick one process. We will take it from there.') => `
<section class="bp" style="border-top:1px solid #2C4670;padding:96px 0">
<div class="wrap stack" style="max-width:900px;align-items:flex-start;gap:22px">
<h2>${h}</h2>
<p class="muted" style="font-size:19px;max-width:580px">A free 30-minute audit finds the one task worth fixing first. No pressure, and you keep the plan either way.</p>
<a class="btn" href="/contact">Book a free audit</a>
</div>
</section>`;

const faqBlock = (faq) => `<div class="faq">${faq.map(([q, a]) => `<div><h3>${q}</h3><p class="muted">${a}</p></div>`).join('')}</div>`;
const faqSchema = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.domain + p })) });
const crumbNav = (items) => `<div class="wrap crumbs">${items.map(([n, p], i) => (i < items.length - 1 ? `<a href="${p}">${n}</a> / ` : n)).join('')}</div>`;

const reassure = `
<div class="grid4" style="border-top:1px solid #2C4670;padding-top:32px">
<div><h3 style="font-size:18px">Your crew stays in charge</h3><p class="muted" style="font-size:15px;margin-top:6px">AI handles the busywork. People make the calls that matter.</p></div>
<div><h3 style="font-size:18px">Nothing gets ripped out</h3><p class="muted" style="font-size:15px;margin-top:6px">It works alongside the tools you already use.</p></div>
<div><h3 style="font-size:18px">You can switch it off</h3><p class="muted" style="font-size:15px;margin-top:6px">If it is not earning its keep, turn it off. No long contract.</p></div>
<div><h3 style="font-size:18px">Plain English only</h3><p class="muted" style="font-size:15px;margin-top:6px">No jargon, no tech homework. We explain it like a coworker would.</p></div>
</div>`;

const serviceList = (list = services) => `<div class="list">${list.map((s, i) => `
<div class="item"><div class="n">${String(i + 1).padStart(2, '0')}</div><h3><a href="/services/${s.slug}">${s.name}</a></h3><p class="muted">${s.short}</p></div>`).join('')}</div>`;

// ---------- Home ----------
layout({
  path: '/', priority: 1.0,
  title: 'Crewscale | AI implementation for small business',
  desc: 'Crewscale installs AI into one process at a time: phone answering, quoting, invoicing, and scheduling. Start small, save hours every week. Based in Charlotte, NC.',
  body: `
<div class="bp"><section class="hero wrap">
<div>
<div class="eyebrow">Same crew. Bigger output.</div>
<h1>Start with one process. Get hours back every week.</h1>
<p class="lead muted">AI does not have to be a big, risky overhaul. Pick one task that eats your week, like answering calls or chasing invoices. We set it up, your crew keeps working the way they always have, and you decide if you ever want more.</p>
<div class="row"><a class="btn" href="/contact">Book a free audit</a><a class="btn-ghost" href="#start">How small can we start?</a></div>
</div>
<div class="flow" aria-hidden="true"><div class="flow-fit" id="flow"><div class="flow-stage"><div class="flow-strip">
<div class="flow-cap"><span>Everything hitting your phone</span><b class="flow-unread"></b></div>
<div class="flow-more"></div>
<div class="flow-machine reveal"><div class="flow-cap"><span>AI tools, set up and run by Crewscale</span><b class="flow-prog"></b></div>
<div class="flow-engines"><div class="engine"><span class="eq"><u></u><u></u><u></u></span>ChatGPT</div><div class="engine"><span class="eq"><u></u><u></u><u></u></span>Claude</div><div class="engine"><span class="eq"><u></u><u></u><u></u></span>Grok</div></div>
<div class="flow-bar"><i></i></div></div>
<div class="flow-outs"><div class="flow-out reveal"><div class="flow-cap"><span style="color:#FF8A33">Handled for you</span></div>
<div class="flow-big"><b>13 of 14</b><span>taken care of, start to finish</span></div>
<div class="flow-chips"><div><i style="background:#E5484D"></i>4 calls answered</div><div><i style="background:#34C759"></i>4 texts replied to</div><div><i style="background:#1E88E5"></i>4 emails handled</div><div><i style="background:#F59E0B"></i>1 invoice reminder</div></div></div>
<div class="flow-out reveal"><div class="flow-cap"><span style="color:#FF8A33">What it noticed</span></div>
<ul><li><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>2 quote requests worth chasing today</li><li><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>The same number called 3 times</li><li><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>Invoice #1042 is 45 days overdue</li></ul></div>
<div class="flow-out flow-you reveal"><b>1</b><div><small>Needs you</small>A 2-star review. Call this customer back.</div></div></div>
</div></div></div></div>
<p class="sr-only">Animation: missed calls, texts, emails and an overdue invoice pile up on a phone faster and faster. They slide down into AI tools such as ChatGPT, Claude and Grok, set up and run by Crewscale. Out come the results: 13 of 14 items handled, including 4 calls answered, 4 texts replied to, 4 emails handled and 1 invoice reminder; three insights the AI noticed; and 1 item flagged for the owner.</p>
</section></div>


<section class="band"><div class="wrap grid3">
<div><h2>Stop missing calls</h2><p>Every call, text, and web request gets an answer, day or night.</p></div>
<div><h2>Get paid sooner</h2><p>Invoices go out on time and follow-up never forgets.</p></div>
<div><h2>Grow without the overhead</h2><p>Take on more jobs before you need another hire in the office.</p></div>
</div></section>

<section id="start" class="pad"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">Nothing to be afraid of</div><h2>Go as small, or as far, as you want</h2>
<p class="muted" style="font-size:19px">Most owners start with a single process. It goes live, it saves real hours, and nothing else about the business changes. Some stop there. Some keep going. Both are fine.</p></div>
<div class="grid2">
<div class="card pick stack"><div class="eyebrow">Most people start here</div><h3 style="font-size:28px">Just one process</h3><p class="soft" style="font-size:16px">One task, improved. For example: every missed call gets answered and booked. Your software, your people, and your routine all stay exactly as they are.</p></div>
<div class="card stack"><div class="eyebrow" style="color:#9DB0CC">When you are ready</div><h3 style="font-size:28px">The full build</h3><p class="soft" style="font-size:16px">Calls, quotes, invoices, scheduling, and reporting all connected, added one piece at a time, at the pace you choose.</p></div>
</div>
${reassure}
</div></section>

<section id="scope" class="pad" style="padding-top:0"><div class="wrap stack-lg">
<div class="stack"><div class="eyebrow">Scope of work</div><h2>What we install</h2></div>
${serviceList()}
</div></section>

<section class="pad alt"><div class="wrap stack-lg">
<h2>The plan, start to finish</h2>
<div class="grid4" style="gap:0">
<div class="phase"><div class="eyebrow">Phase 1 · Audit</div><p class="soft">Free walkthrough of your operation. We find where time and money leak and rank the fixes.</p></div>
<div class="phase"><div class="eyebrow">Phase 2 · Install</div><p class="soft">One workflow at a time, fixed price, wired into the tools you already run.</p></div>
<div class="phase"><div class="eyebrow">Phase 3 · Train</div><p class="soft">Your crew learns it on live jobs, with short videos for anyone who joins later.</p></div>
<div class="phase"><div class="eyebrow">Phase 4 · Scale</div><p class="soft">We monitor, tune, and add the next workflow when the numbers say it is time.</p></div>
</div>
</div></section>

<section class="pad"><div class="wrap grid2" style="gap:56px;align-items:center">
<div class="stack"><div class="eyebrow">Built by an operator</div><h2>Proven in the field first</h2>
<p class="muted">Crewscale comes out of a real field-services operation: trucks, techs, contractors, and a back office that could not keep up. We built the system that runs its revenue operation, then turned the method into a service.</p>
<p><a href="/about" style="color:#FF8A33;font-weight:600">More about how we work →</a></p></div>
<div class="stack"><div class="eyebrow" style="color:#9DB0CC">Who we work with</div>
<div class="chips">${industries.map((i) => `<a href="/industries/${i.slug}">${cap(i.name)}</a>`).join('')}</div></div>
</div></section>

<section class="pad alt"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">Guides</div><h2>Straight answers before you spend anything</h2></div>
<div class="grid2">${guides.map((g) => `<a class="card stack" href="/guides/${g.slug}"><h3>${g.title}</h3><p class="muted" style="font-size:16px">${g.desc}</p></a>`).join('')}</div>
</div></section>
${cta()}
<script src="${ver('flow.js')}" defer></script>`,
});

// ---------- Services ----------
layout({
  path: '/services', priority: 0.9,
  title: 'AI services for small business | Crewscale',
  desc: 'Six ways Crewscale puts AI to work in a small business: phone answering, quoting, invoicing, scheduling, reporting, and custom tools. Start with just one.',
  schema: [crumbs([['Home', '/'], ['Services', '/services']])],
  body: `${crumbNav([['Home', '/'], ['Services', '/services']])}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">Services</div><h1>AI services for small business</h1>
<p class="muted" style="font-size:20px">Six jobs AI can take off your plate. You do not need all six. Most owners start with the one that hurts most and decide from there.</p></div>
${serviceList()}
${reassure}
</div></section>${cta()}`,
});

for (const s of services) {
  const trail = [['Home', '/'], ['Services', '/services'], [s.name, `/services/${s.slug}`]];
  const inds = industries.filter((i) => i.picks.includes(s.slug));
  layout({
    path: `/services/${s.slug}`, priority: 0.8,
    title: `${s.title} | Crewscale`,
    desc: s.short + ' Installed and managed by Crewscale. Start with one small piece.',
    schema: [crumbs(trail), faqSchema(s.faq), { '@context': 'https://schema.org', '@type': 'Service', name: s.title, serviceType: s.name, description: s.intro, provider: { '@id': site.domain + '/#org' }, areaServed: `${site.city}, ${site.region}` }],
    body: `${crumbNav(trail)}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">${s.name}</div><h1>${s.title}</h1><p class="muted" style="font-size:20px">${s.intro}</p>
<div class="row"><a class="btn" href="/contact">Book a free audit</a></div></div>
<div class="grid2">
<div class="card stack"><h2 style="font-size:28px">What it does</h2><ul class="checks soft">${s.does.map((d) => `<li>${d}</li>`).join('')}</ul></div>
<div class="card pick stack"><div class="eyebrow">The smallest way to start</div><h2 style="font-size:28px">Just one piece</h2><p class="soft">${s.small}</p></div>
</div>
${reassure}
<div class="stack"><h2>Common questions</h2>${faqBlock(s.faq)}</div>
${inds.length ? `<div class="stack"><h2 style="font-size:28px">Where this helps most</h2><div class="chips">${inds.map((i) => `<a href="/industries/${i.slug}">AI for ${i.name}</a>`).join('')}</div></div>` : ''}
<div class="stack"><h2 style="font-size:28px">Other services</h2><div class="chips">${services.filter((o) => o !== s).map((o) => `<a href="/services/${o.slug}">${o.name}</a>`).join('')}</div></div>
</div></section>${cta()}`,
  });
}

// ---------- Industries ----------
layout({
  path: '/industries', priority: 0.8,
  title: 'AI for home service and trade businesses | Crewscale',
  desc: 'How Crewscale puts AI to work for dryer vent, chimney, gutter, pressure washing, HVAC, plumbing, landscaping, and cleaning companies.',
  schema: [crumbs([['Home', '/'], ['Industries', '/industries']])],
  body: `${crumbNav([['Home', '/'], ['Industries', '/industries']])}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">Industries</div><h1>AI for trade and home service businesses</h1>
<p class="muted" style="font-size:20px">We started in field services, so that is where we know the work best. Pick your trade to see where AI usually pays off first.</p></div>
<div class="grid3" style="gap:20px">${industries.map((i) => `<a class="card stack" href="/industries/${i.slug}"><h2 style="font-size:24px">${cap(i.name)}</h2><p class="muted" style="font-size:16px">${i.pains[0]}.</p></a>`).join('')}</div>
</div></section>${cta()}`,
});

for (const i of industries) {
  const trail = [['Home', '/'], ['Industries', '/industries'], [cap(i.name), `/industries/${i.slug}`]];
  const picks = i.picks.map(svc);
  const faq = [
    [`Where should a ${i.name} company start with AI?`, `Usually with ${picks[0].name.toLowerCase()}. ${picks[0].small}`],
    [`Do we need to change the software we use?`, 'Usually not. We connect to the phone system, calendar, and accounting tools you already have.'],
    [`How much of this do we have to take on?`, 'As little as one process. Many owners stop there, and that is fine.'],
  ];
  layout({
    path: `/industries/${i.slug}`, priority: 0.7,
    title: `AI for ${i.name} companies | Crewscale`,
    desc: `How ${i.name} businesses use AI to answer every call, send quotes faster, and get paid sooner. Start with one process. Crewscale, Charlotte NC.`,
    schema: [crumbs(trail), faqSchema(faq)],
    body: `${crumbNav(trail)}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">${cap(i.name)}</div><h1>AI for ${i.name} companies</h1>
<p class="muted" style="font-size:20px">Running a ${i.name} business means the real work happens in the field while the office work piles up. AI can take one of those office jobs off your plate without changing how your crew works.</p>
<div class="row"><a class="btn" href="/contact">Book a free audit</a></div></div>
<div class="grid2">
<div class="card stack"><h2 style="font-size:28px">Sound familiar?</h2><ul class="checks soft">${i.pains.map((p) => `<li>${p}</li>`).join('')}</ul></div>
<div class="card pick stack"><div class="eyebrow">Where most start</div><h2 style="font-size:28px">${picks[0].name}</h2><p class="soft">${picks[0].small}</p><p><a href="/services/${picks[0].slug}" style="color:#FF8A33;font-weight:600">How it works →</a></p></div>
</div>
<div class="stack"><h2>What usually pays off first</h2>${serviceList(picks)}</div>
${reassure}
<div class="stack"><h2>Common questions</h2>${faqBlock(faq)}</div>
<div class="stack"><h2 style="font-size:28px">Other industries</h2><div class="chips">${industries.filter((o) => o !== i).map((o) => `<a href="/industries/${o.slug}">${cap(o.name)}</a>`).join('')}</div></div>
</div></section>${cta()}`,
  });
}

// ---------- Locations ----------
for (const l of locations) {
  const place = `${l.city}, ${l.st}`;
  const trail = [['Home', '/'], [place, `/locations/${l.slug}`]];
  layout({
    path: `/locations/${l.slug}`, priority: 0.6,
    title: `AI implementation for small businesses in ${place} | Crewscale`,
    desc: `Crewscale helps small businesses in ${place} put AI to work on one process at a time: phones, quotes, invoices, and scheduling. Free 30-minute audit.`,
    schema: [crumbs(trail)],
    body: `${crumbNav(trail)}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">${place}</div><h1>AI implementation for small businesses in ${l.city}</h1>
<p class="muted" style="font-size:20px">${l.note} We help owners put AI to work on one process at a time, starting with whatever is eating the most hours.</p>
<div class="row"><a class="btn" href="/contact">Book a free audit</a></div></div>
<div class="stack"><h2>What we install for ${l.city} businesses</h2>${serviceList()}</div>
${reassure}
<div class="stack"><h2 style="font-size:28px">Trades we know best</h2><div class="chips">${industries.map((o) => `<a href="/industries/${o.slug}">${cap(o.name)}</a>`).join('')}</div></div>
<div class="stack"><h2 style="font-size:28px">Nearby areas</h2><div class="chips">${locations.filter((o) => o !== l).map((o) => `<a href="/locations/${o.slug}">${o.city}, ${o.st}</a>`).join('')}</div></div>
</div></section>${cta(`One process. Real hours back. Right here in ${l.city}.`)}`,
  });
}

// ---------- Guides ----------
layout({
  path: '/guides', priority: 0.8,
  title: 'AI guides for small business owners | Crewscale',
  desc: 'Plain-English guides on putting AI to work in a small business: where to start, what to automate first, and what it is honestly worth.',
  schema: [crumbs([['Home', '/'], ['Guides', '/guides']])],
  body: `${crumbNav([['Home', '/'], ['Guides', '/guides']])}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg">
<div class="stack narrow"><div class="eyebrow">Guides</div><h1>AI guides for small business owners</h1>
<p class="muted" style="font-size:20px">No hype and no jargon. Practical answers to the questions owners ask us most.</p></div>
<div class="grid2">${guides.map((g) => `<a class="card stack" href="/guides/${g.slug}"><h2 style="font-size:24px;line-height:1.2">${g.title}</h2><p class="muted" style="font-size:16px">${g.desc}</p></a>`).join('')}</div>
</div></section>${cta()}`,
});

const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const prettyDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
for (const g of guides) {
  const trail = [['Home', '/'], ['Guides', '/guides'], [g.title, `/guides/${g.slug}`]];
  const schema = [crumbs(trail), { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, datePublished: g.date, dateModified: g.updated || g.date, author: { '@id': site.domain + '/#org' }, publisher: { '@id': site.domain + '/#org' }, mainEntityOfPage: site.domain + `/guides/${g.slug}` }];
  if (g.faq) schema.push(faqSchema(g.faq));
  const toc = g.sections.map((s) => [s.h, slugify(s.h)]);
  if (g.faq) toc.push(['Common questions', 'faq']);
  layout({
    path: `/guides/${g.slug}`, priority: 0.7,
    title: `${g.title} | Crewscale`, desc: g.desc, schema,
    body: `${crumbNav([['Home', '/'], ['Guides', '/guides'], ['Guide', `/guides/${g.slug}`]])}
<article class="pad" style="padding-top:48px"><div class="wrap stack-lg" style="max-width:860px">
<div class="stack"><div class="eyebrow">Guide · Updated ${prettyDate(g.updated || g.date)}</div><h1 style="font-size:clamp(34px,4.6vw,56px)">${g.title}</h1><p class="muted" style="font-size:20px">${g.intro}</p></div>
${g.takeaways ? `<div class="card pick stack"><div class="eyebrow">Key takeaways</div><ul class="checks soft">${g.takeaways.map((t) => `<li>${t}</li>`).join('')}</ul></div>` : ''}
${g.table ? `<div class="stack"><h2 style="font-size:30px" id="at-a-glance">At a glance</h2><div class="tablewrap"><table><thead><tr>${g.table.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody></table></div></div>` : ''}
<nav class="toc" aria-label="On this page"><div class="eyebrow" style="color:#9DB0CC">On this page</div><ol>${toc.map(([h, id]) => `<li><a href="#${id}">${h}</a></li>`).join('')}</ol></nav>
${g.sections.map((s) => `<div class="stack"><h2 style="font-size:30px" id="${slugify(s.h)}">${s.h}</h2>${s.p.map((p) => `<p class="soft">${p}</p>`).join('')}</div>`).join('\n')}
${g.faq ? `<div class="stack"><h2 style="font-size:30px" id="faq">Common questions</h2>${faqBlock(g.faq)}</div>` : ''}
<div class="card pick stack"><div class="eyebrow">Want help picking your first process?</div><p class="soft">A free 30-minute audit finds the one task worth fixing first. You keep the plan either way.</p><div><a class="btn" href="/contact">Book a free audit</a></div></div>
<div class="stack"><h2 style="font-size:26px">Related</h2><div class="chips">${g.related.map(svc).map((s) => `<a href="/services/${s.slug}">${s.name}</a>`).join('')}${guides.filter((o) => o !== g).map((o) => `<a href="/guides/${o.slug}">${o.short || o.title.split(/[:(?]/)[0].trim()}</a>`).join('')}</div></div>
</div></article>`,
  });
}

// ---------- About / Contact / 404 ----------
layout({
  path: '/about', priority: 0.5,
  title: 'About Crewscale | AI implementation built by an operator',
  desc: 'Crewscale grew out of running revenue operations for a field-services company. We install AI the way an operator would: one process at a time.',
  schema: [crumbs([['Home', '/'], ['About', '/about']])],
  body: `${crumbNav([['Home', '/'], ['About', '/about']])}
<section class="pad" style="padding-top:48px"><div class="wrap stack-lg narrow" style="margin-left:auto;margin-right:auto">
<div class="stack"><div class="eyebrow">About</div><h1>Built by an operator, not a lab</h1></div>
<p class="muted" style="font-size:20px">Crewscale started inside a working field-services company with trucks, techs, contractors, and an office that could not keep up with the paperwork. The fix was not a giant software project. It was one process at a time: get the calls answered, get the quotes out, get the invoices paid.</p>
<p class="muted">That system now runs the company's whole revenue operation. Crewscale takes the same method to other small businesses, sized for the crew you have.</p>
<h2 style="font-size:32px">How we work</h2>
<ul class="checks soft"><li>We start with a free audit and tell you plainly what is worth automating and what is not.</li><li>We build one process, for a fixed price, and it goes live before you decide on anything else.</li><li>We train your people on real jobs and stay on to keep it tuned.</li><li>Everything runs in your accounts. You own it.</li></ul>
</div></section>${cta()}`,
});

layout({
  path: '/contact', priority: 0.9,
  title: 'Book a free AI audit | Crewscale',
  desc: 'Book a free 30-minute audit. We find the one process in your business worth automating first. No pressure, and you keep the plan either way.',
  schema: [crumbs([['Home', '/'], ['Book an audit', '/contact']])],
  body: `<section class="pad" style="padding-top:56px"><div class="wrap grid2" style="gap:56px">
<div class="stack"><div class="eyebrow">Free audit</div><h1 style="font-size:clamp(36px,4.6vw,58px)">Find the one process worth fixing first</h1>
<p class="muted" style="font-size:19px">Thirty minutes. We walk through how your week actually goes, find where the hours leak, and rank the fixes. You keep the plan whether you hire us or not.</p>
<ul class="checks soft"><li>No sales pitch and no jargon</li><li>You can start with a single small process</li><li>Reply within one business day</li></ul></div>
<div class="card">
<form class="lead" id="lead-form" data-project="${site.firebaseProject}">
<label>Your name<input name="name" required autocomplete="name"></label>
<label>Business name<input name="business" autocomplete="organization"></label>
<label>Email<input name="email" type="email" required autocomplete="email"></label>
<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label>
<label>What eats the most time?<select name="process"><option value="">Not sure yet</option>${services.map((s) => `<option>${s.name}</option>`).join('')}</select></label>
<label>Anything else we should know?<textarea name="notes" rows="4"></textarea></label>
<label class="hp" aria-hidden="true">Leave this empty<input name="company_site" tabindex="-1" autocomplete="off"></label>
<button class="btn" type="submit">Request my free audit</button>
</form>
<p id="lead-msg" role="status" style="margin-top:16px;font-weight:600"></p>
</div>
</div></section>
<script src="${ver('form.js')}" defer></script>`,
});

layout({
  path: '/404', priority: 0,
  title: 'Page not found | Crewscale', desc: 'That page does not exist.',
  body: `<section class="pad"><div class="wrap stack"><h1>That page is not here.</h1><p class="muted">Try the <a href="/" style="color:#FF8A33">home page</a> or <a href="/services" style="color:#FF8A33">our services</a>.</p></div></section>`,
});

// ---------- Static files ----------
copyFileSync('src/styles.css', join(OUT, 'styles.css'));
copyFileSync('src/form.js', join(OUT, 'form.js'));
copyFileSync('src/flow.js', join(OUT, 'flow.js'));
writeFileSync(join(OUT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" fill="#0A1A2F"/><g fill="#FF8A33"><rect x="4" y="16" width="5" height="8"/><rect x="11.5" y="10" width="5" height="14"/><rect x="19" y="4" width="5" height="20"/></g></svg>`);
const listed = pages.filter((p) => p.path !== '/404');
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `<url><loc>${site.domain}${p.path === '/' ? '/' : p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`);
writeFileSync(join(OUT, `${site.indexNowKey}.txt`), site.indexNowKey);
writeFileSync(join(OUT, 'llms.txt'), `# Crewscale\n\n> AI implementation for small businesses, based in ${site.city}, ${site.region}. Crewscale installs AI one process at a time: phone answering, quoting and follow-up, invoicing and collections, scheduling, owner reporting, and custom internal tools.\n\n## Services\n${services.map((s) => `- [${s.title}](${site.domain}/services/${s.slug}): ${s.short}`).join('\n')}\n\n## Industries\n${industries.map((i) => `- [AI for ${i.name} companies](${site.domain}/industries/${i.slug})`).join('\n')}\n\n## Guides\n${guides.map((g) => `- [${g.title}](${site.domain}/guides/${g.slug}): ${g.desc}`).join('\n')}\n\n## Contact\n- [Book a free audit](${site.domain}/contact)\n`);
console.log(`Built ${pages.length} pages into ./${OUT}`);
