# CloudWare Pro — Cloud ERP/CRM/WMS Platform

> BTEC Unit 6: Cloud Networking — Diploma assignment project

A wholesale clothing company (Uzbekistan) migrates its **ERP, CRM and WMS** systems
from local servers into a secure, load-balanced cloud network.

---

## What's included

| Area | Features |
|---|---|
| **Frontend** | React 18 + TypeScript · Vite · Clean dark UI |
| **ERP** | Orders with status workflow |
| **CRM** | Customer profiles, segments, credit limits |
| **WMS** | Inventory with stock-level alerts, warehouse management |
| **Cloud page** | VPC diagram, load-balancer test, component reference |
| **Backend** | Spring Boot 3 · JDBC · Layered package structure |
| **Database** | PostgreSQL 15 with seeded demo data |
| **Gateway** | Nginx with round-robin load balancing (2 replicas) |
| **Auth** | Bearer token + role-based access control |

---

## Quick start

```bash
docker compose up --build
```

Open: **http://localhost:3000**

Health check:
```bash
curl http://localhost:3000/api/health
```

Load balancer proof (shows alternating backend IDs):
```bash
for i in {1..10}; do curl -s http://localhost:3000/api/network/instance; echo; done
```

---

## Default accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@cloudware.local | admin123 |
| Warehouse Manager | warehouse@cloudware.local | warehouse123 |
| Sales Manager | sales@cloudware.local | sales123 |

> Click any demo account row on the login page to auto-fill credentials.

---

## Backend package structure

```
com.cloudware/
├── CloudWareApplication.java   ← Entry point
├── config/
│   └── WebConfig.java          ← CORS configuration
├── controller/
│   └── MainController.java     ← REST endpoints
├── service/
│   └── AuthService.java        ← Token authentication
├── repository/
│   └── DataSeeder.java         ← Schema + demo data
└── dto/
    └── Dtos.java               ← All request/response records
```

---

## Assignment screenshots

1. `docker compose up` — containers starting
2. Login page with demo accounts
3. Executive Dashboard (stats + activity)
4. ERP Orders with status update
5. WMS Inventory stock levels
6. CRM Customers
7. Cloud Network diagram
8. Load balancer test results (different instance IDs)
9. Terminal: `curl /api/network/instance` × 10
10. `scripts/load-test.sh` output

---

## Architecture summary

```
Internet → [Nginx / Public subnet] → [Backend A + B / Private subnet] → [PostgreSQL / DB subnet]
                                         ↑ VPN
                              Offices & warehouses
```

See `docs/ARCHITECTURE.md` for full details and criteria mapping.
