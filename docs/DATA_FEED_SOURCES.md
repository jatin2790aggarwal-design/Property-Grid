# EstateGrid Property Data Feed Sources

This document records the authoritative sources powering EstateGrid's residential property catalog, K-RERA registration numbers, pricing benchmarks, structural density metrics, metro proximity, and real-time feed pulls.

## Baseline Feed Snapshot

- **Last Baseline Sync:** `2026-12-22T07:32:00Z`
- **Baseline Data Source:** Karnataka RERA & 15 Official Builder Portals
- **Baseline Inventory:** 34 verified Bengaluru residential projects across 15 reputed builders (with expanded South Bengaluru coverage across JP Nagar, Kanakapura Road, Bannerghatta Road, Banashankari, Begur, Bommanahalli, Singasandra, Harlur, Electronic City, Bommasandra, and Attibele)
- **Extracted Data Points:** K-RERA ID, pricing bands, price/sq.ft, land acreage, total units, tower structure, open space %, density (units/acre), carpet ratio %, nearest Namma Metro distance, project type, highlight tag, and possession timelines
- **Real-Time Feed Endpoint:** `POST /api/discover` (server-side Google Search grounding with URL citations)

## Registered Data Sources

### 1. Regulatory Registry
| Source | URL | Coverage | Extracted Fields |
| --- | --- | --- | --- |
| **Karnataka RERA Portal** | https://rera.karnataka.gov.in | Bengaluru Urban & Rural | Registration ID (`PRM/KA/RERA/...`), approval dates, completion timelines, promoter entity, project status |

### 2. Official Builder Websites (15 Builders)
| Builder | Official Portal | Region Focus | Active Corridors |
| --- | --- | --- | --- |
| **Prestige Group** | https://www.prestigeconstructions.com | Pan-Bengaluru Tier-1 | Whitefield, Panathur, Devanahalli |
| **Sobha Limited** | https://www.sobha.com | East & South-West | Panathur, Banashankari |
| **Brigade Group** | https://www.brigadegroup.com | Pan-Bengaluru & South | Electronic City, Sarjapur Road, Yelahanka |
| **Godrej Properties** | https://www.godrejproperties.com | East & South-East | Sarjapur Road, Whitefield |
| **Puravankara Limited** | https://www.puravankara.com | South Bengaluru Specialist | Banashankari, Kanakapura Road, Electronic City |
| **Embassy Group** | https://www.embassyindia.com | North Bengaluru & Airport | Hebbal, Devanahalli |
| **Assetz Property Group** | https://www.assetzproperty.com | South Bengaluru Specialist | Begur, Kanakapura Road, Sarjapur Road |
| **Sattva Group** | https://www.sattvagroup.com | South Bengaluru Specialist | Kanakapura Road, Bommanahalli |
| **Mahindra Lifespaces** | https://www.mahindralifespaces.com | South Bengaluru Specialist | Kanakapura Road, Singasandra |
| **Total Environment** | https://www.totalenvironment.in | South Bengaluru Specialist | JP Nagar |
| **Shriram Properties** | https://www.shriramproperties.com | South Bengaluru Specialist | JP Nagar, Attibele, Electronic City |
| **SNN Estates** | https://www.snnrajcorp.com | South Bengaluru Specialist | JP Nagar, Harlur, Begur |
| **Adarsh Developers** | https://www.adarshdevelopers.com | South Bengaluru Specialist | Banashankari, Sarjapur Road |
| **Casagrand** | https://www.casagrand.co.in | South Bengaluru Specialist | Bannerghatta Road, HSR Layout |
| **Concorde Group** | https://www.concordegroup.in | South Bengaluru Specialist | Bommasandra, Electronic City |

### 3. Indian Property Market Portals (Queried via Live Grounding)
| Portal | URL | Role in Pipeline |
| --- | --- | --- |
| **99acres** | https://www.99acres.com | Per sq.ft market benchmarks, resale inventory, and locality trends |
| **Magicbricks** | https://www.magicbricks.com | Indicative pricing bands, unit counts, and handover status |
| **Housing.com** | https://housing.com | New-launch discovery, floor area ranges, and metro proximity |
| **Square Yards** | https://www.squareyards.com | Micro-market pricing cross-checks, acreage, open space %, and towers |

### 4. Live Search Pipeline
- **Engine:** Google Search Grounding (server-side API route `/api/discover`)
- **Provenance Tracking:** Captures grounded URL citations, exact query text, source hostnames, IST timestamp, request duration, and fetched vs. added counts.
- **Exporting:** Open **Feed Admin** (`/admin`) to inspect the live feed audit log and download the latest `EstateGrid_Data_Feed_Sources.md` or JSON snapshot.
