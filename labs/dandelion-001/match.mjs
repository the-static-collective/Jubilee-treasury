// DANDELION-001: offline read-only candidate matcher; no outbound requests or dispatch.
import { readFileSync } from 'node:fs';
const seeds = [
  {
    "id": "D01",
    "title": "Docomomo US/MN",
    "url": "https://www.docomomo-us-mn.org/news/docomomo-usmn-announces-formal-request-for-proposals-for-website-overhaul",
    "status": "owner-page",
    "deadline": "2026-12-01",
    "budget": [
      19000,
      25000
    ],
    "requirements": [
      "migration",
      "catalog",
      "gis",
      "design",
      "restore"
    ],
    "gate": "US vendor; credentials, references, complete RFP and grant terms; prioritize existing proposal",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D02",
    "title": "MNCollections",
    "url": "https://www.mnhistoryalliance.org/",
    "status": "owner-page",
    "deadline": "2027-01-13",
    "budget": [
      40000,
      45000
    ],
    "requirements": [
      "catalog",
      "migration",
      "accessibility",
      "sync"
    ],
    "gate": "Full RFP, agency eligibility and grant-contingent start; budget secondary-source estimate",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D03",
    "title": "Friends of Saint Paul Public Library",
    "url": "https://thefriends.org/2026/11/16/request-for-proposals-website-redesign/",
    "status": "owner-page",
    "deadline": "2027-01-18",
    "budget": [
      30000,
      30000
    ],
    "requirements": [
      "migration",
      "catalog",
      "accessibility",
      "auth",
      "events",
      "restore",
      "integrations"
    ],
    "gate": "MN firm only; three real past-client references; questions due Dec 11; confirm budget",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D04",
    "title": "Cooperative Development Foundation",
    "url": "https://us.coop/careers/request-for-proposals-cdf-website-redesign-and-development/",
    "status": "indexed-only",
    "deadline": "2027-01-08",
    "budget": [
      25000,
      25000
    ],
    "requirements": [
      "migration",
      "design",
      "accessibility"
    ],
    "gate": "Indexed announcement rechecked; direct fetch 404; recover full owner RFP and confirm budget",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D05",
    "title": "Web data collection and database automation",
    "url": "https://www.upwork.com/freelance-jobs/apply/Web-Data-Collection-Database-Automation-Developer_~022126233149247520173/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      1500,
      1500
    ],
    "requirements": [
      "data",
      "sync"
    ],
    "gate": "Verify current listing, lawful access, scope, client and funded milestone",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D06",
    "title": "Website conversion to WordPress",
    "url": "https://www.upwork.com/freelance-jobs/apply/Website-Conversion-WordPress_~022124872246803980027/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      1500,
      1500
    ],
    "requirements": [
      "migration",
      "design"
    ],
    "gate": "Verify listing and WordPress requirements",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D07",
    "title": "QGIS database update",
    "url": "https://www.upwork.com/freelance-jobs/apply/Use-QGis-update-database_~022126049666581153642/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      500,
      500
    ],
    "requirements": [
      "gis",
      "data"
    ],
    "gate": "Verify listing, coordinate reference system and QGIS requirements",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D08",
    "title": "Radio advertisement and audio design",
    "url": "https://www.upwork.com/freelance-jobs/apply/Radio-audio-design_~022123074370721045150/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      400,
      400
    ],
    "requirements": [
      "audio"
    ],
    "gate": "Verify brief, rights and AI-use terms",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D09",
    "title": "WordPress testing",
    "url": "https://www.upwork.com/freelance-jobs/apply/Wordpress-website-already-coded-and-ready-tested_~022125713461813656199/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      350,
      350
    ],
    "requirements": [
      "qa",
      "accessibility"
    ],
    "gate": "Verify listing, test scope and authorized environment",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D10",
    "title": "WordPress finishing and repair",
    "url": "https://www.upwork.com/freelance-jobs/apply/WordPress-Developer-Needed-for-Final-Touches-and-Fixes_~022126049443545355872/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      300,
      300
    ],
    "requirements": [
      "qa",
      "migration"
    ],
    "gate": "Verify listing and backup/rollback access",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D11",
    "title": "Property data export and migration",
    "url": "https://www.upwork.com/freelance-jobs/apply/Export-Property-Data-Database_~022124505448207899294/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      200,
      200
    ],
    "requirements": [
      "data",
      "migration"
    ],
    "gate": "Verify listing, data authorization and source/target",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D12",
    "title": "Rental property records reconciliation",
    "url": "https://www.upwork.com/freelance-jobs/apply/Data-Specialist-for-Rental-Property-Records_~022125644443513731719/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      100,
      100
    ],
    "requirements": [
      "data"
    ],
    "gate": "Verify listing, sample and confidentiality",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  },
  {
    "id": "D13",
    "title": "WordPress/Supabase catalog and AI retrieval",
    "url": "https://www.upwork.com/freelance-jobs/apply/WordPress-Supabase-developer-for-product-catalog-platform-with-chat-weeks-20k-fixed_~022124889462631088819/",
    "status": "access-blocked",
    "deadline": null,
    "budget": [
      20000,
      20000
    ],
    "requirements": [
      "migration",
      "catalog",
      "data",
      "sync",
      "auth",
      "retrieval",
      "integrations"
    ],
    "gate": "Verify listing, proposed Nov 30 start and reported Dec 11 milestone; no payment assumed",
    "disposition": "HOLD",
    "observed": "2026-11-29",
    "budgetStatus": "carried-forward estimate; confirm against full solicitation"
  }
];
const packs = [
  {
    "id": "migration",
    "atlas": [
      "IC01",
      "IC02",
      "IC08"
    ],
    "veins": [
      "V01",
      "V02",
      "V03",
      "V18"
    ],
    "proof": "Disposable WordPress migration with source inventory, URL redirects, export/restore, content and query parity."
  },
  {
    "id": "catalog",
    "atlas": [
      "IC05",
      "IC09",
      "IC12"
    ],
    "veins": [
      "V01",
      "V04",
      "V18"
    ],
    "proof": "Searchable synthetic collection with source loci, permissions, facets, ambiguous dates and complete round-trip."
  },
  {
    "id": "gis",
    "atlas": [
      "IC07"
    ],
    "veins": [],
    "proof": "Docomomo specimen plus QGIS import/export, CRS, known-point and map accessibility check."
  },
  {
    "id": "design",
    "atlas": [
      "IC01",
      "OP06"
    ],
    "veins": [],
    "proof": "Responsive owner-reviewed page templates and editorial workflow."
  },
  {
    "id": "restore",
    "atlas": [
      "IC10"
    ],
    "veins": [
      "V01",
      "V18"
    ],
    "proof": "Documented clean restore, backup verification and staff handoff."
  },
  {
    "id": "accessibility",
    "atlas": [
      "IC10",
      "CO08"
    ],
    "veins": [],
    "proof": "Keyboard, contrast, screen-reader and manual WCAG checks; distinguish automated scan from conformance."
  },
  {
    "id": "sync",
    "atlas": [
      "IC02",
      "OP07"
    ],
    "veins": [
      "V10",
      "V14"
    ],
    "proof": "Synthetic incremental import with retry, reconciliation and duplicate prevention."
  },
  {
    "id": "auth",
    "atlas": [
      "OP03",
      "IC09"
    ],
    "veins": [],
    "proof": "Disposable roles, unauthorized access refusal, revocation and audit."
  },
  {
    "id": "events",
    "atlas": [
      "OP02",
      "CM02"
    ],
    "veins": [],
    "proof": "Staff-editable event listing and registration handoff, no actual attendee data."
  },
  {
    "id": "integrations",
    "atlas": [
      "OP07",
      "OP04"
    ],
    "veins": [
      "V14"
    ],
    "proof": "Mock provider adapters and consent-aware synchronization; real credentials separate."
  },
  {
    "id": "data",
    "atlas": [
      "IC02",
      "IC08",
      "RE02"
    ],
    "veins": [
      "V01",
      "V18",
      "V13"
    ],
    "proof": "Schema mapping, normalization, duplicates, missing records, row counts, reproducible reconciliation."
  },
  {
    "id": "audio",
    "atlas": [
      "CR01",
      "CM03"
    ],
    "veins": [
      "V12",
      "V15",
      "V20"
    ],
    "proof": "Rights-cleared original 30-second radio spot and normalized deliverables; client AI terms separate."
  },
  {
    "id": "qa",
    "atlas": [
      "IC10",
      "CO08"
    ],
    "veins": [],
    "proof": "Reproducible WordPress defect report, sandbox repair and regression tests."
  },
  {
    "id": "retrieval",
    "atlas": [
      "IC09",
      "RE01"
    ],
    "veins": [
      "V01",
      "V18"
    ],
    "proof": "Source-cited catalog queries and restricted-record refusal; retrieval quality evaluated separately."
  }
];
function build(seeds,packs,atlasText,veinText){
 const atlas=new Set([...atlasText.matchAll(/^\|\s*([A-Z]{2}\d{2})\s*\|/gm)].map(m=>m[1]));
 const veins=new Set([...veinText.matchAll(/^\|\s*(V\d{2})\s*\|/gm)].map(m=>m[1]));
 if(new Set(seeds.map(s=>s.id)).size!==seeds.length||new Set(packs.map(p=>p.id)).size!==packs.length)throw Error("duplicate ID");
 for(const p of packs){if(!p.atlas.length||p.atlas.some(id=>!atlas.has(id))||p.veins.some(id=>!veins.has(id)))throw Error("unresolved Atlas reference "+p.id)}
 for(const s of seeds){if(s.requirements.some(id=>!packs.some(p=>p.id===id)))throw Error("unknown requirement "+s.id);if(s.disposition!=="HOLD")throw Error("seed requires separate human bid gate")}
 return packs.map(p=>{const matches=seeds.filter(s=>s.requirements.includes(p.id));return {...p,seeds:matches.map(s=>s.id),ownerPage:matches.filter(s=>s.status==="owner-page").length,indexed:matches.filter(s=>s.status==="indexed-only").length,blocked:matches.filter(s=>s.status==="access-blocked").length,total:matches.length}}).sort((a,b)=>b.ownerPage-a.ownerPage||b.total-a.total||a.id.localeCompare(b.id));
}
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const atlas = read('../../docs/roadmap/fourfold-field-atlas-001.md');
const veins = read('../../docs/roadmap/fourfold-gold-veins-001.md');
const ranking = build(seeds,packs,atlas,veins);
if(seeds.length!==13||ranking.length!==14||ranking.find(x=>x.id==='migration').total!==8) throw Error('initial corpus invariant');
console.log(JSON.stringify({scope:'candidate intersections, not implementation or procurement proof',seeds,ranking},null,2));
