# Fakduai Parcel Tracking System

ระบบจัดการพัสดุแบบ Full Stack สำหรับสร้างพัสดุ ดูสถานะปัจจุบัน กรองด้วยสถานะและบังคับลำดับสถานะที่ระบบอนุญาต PostgreSQL เป็นแหล่งข้อมูลหลัก Redis เป็น cache รายละเอียดพัสดุที่สามารถทดแทนได้

## สารบัญ

1. ภาพรวมระบบ
2. Features
3. Technology Stack
4. System Architecture
5. Project Structure
6. Prerequisites
7. การเตรียม Environment Variables
8. การติดตั้งและเริ่มต้นด้วย Docker Compose
9. การตรวจสอบ Container
10. URL สำหรับบริการ
11. วิธีทดสอบ API
12. Unit Tests
13. Redis
14. PostgreSQL
15. Database Schema
16. Parcel Status Workflow
17. Redis Caching Strategy
18. Troubleshooting
19. เอกสารประกอบ

## 1. ภาพรวมระบบ

Frontend ใช้ React, TypeScript และ Vite ส่วน Backend ใช้ FastAPI และ PostgreSQL ส่วน Redis ใช้เก็บ cache ของรายละเอียดพัสดุ ระบบออกแบบให้ PostgreSQL เป็น source of truth และ Redis ไม่ใช่ข้อมูลหลัก

## 2. Features

- สร้างพัสดุ
- แสดงรายการพัสดุพร้อม pagination
- กรองพัสดุตามสถานะ
- ดูรายละเอียดพัสดุ
- เปลี่ยนสถานะตาม transition ที่ Backend อนุญาต
- สลับภาษาไทยและอังกฤษบนหน้าจอ
- Cache รายละเอียดพัสดุด้วย Redis
- ไม่ Implement Authentication หรือ Authorization

## 3. Technology Stack

| ชั้น | เทคโนโลยี |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Axios, i18next |
| Backend | Python 3.12, FastAPI, SQLAlchemy async, Pydantic, Asyncpg |
| Database | PostgreSQL 17 |
| Cache | Redis 7 |
| Reverse proxy | Nginx บน frontend container |
| Containerization | Docker และ Docker Compose |
| Backend testing | pytest และ pytest-asyncio |

## 4. System Architecture

```mermaid
flowchart LR
    Browser[Browser]
    Frontend[Frontend container\nNginx + React SPA]
    Backend[Backend container\nFastAPI]
    Postgres[(PostgreSQL 17)]
    Redis[(Redis 7)]
    Browser -->|HTTP :5173| Frontend
    Frontend -->|/api/* proxy| Backend
    Backend -->|asyncpg :5432| Postgres
    Backend -->|redis protocol :6379| Redis
```

- Browser ใช้ `http://localhost:5173`
- Nginx เสิร์ฟ React และ proxy `/api/` ไปยัง `backend:8000`
- PostgreSQL เป็น source of truth
- Redis เก็บ `parcel:{id}` เป็นเวลา 300 วินาที
- ถ้า Redis ผิดพลาด ระบบ fallback ไป PostgreSQL
- Container เชื่อมกันด้วยชื่อ service `backend`, `postgres`, `redis`

## 5. Project Structure

```text
.
├── backend/
│   ├── app/
│   ├── migrations/
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   ├── Parcel_Tracking_OpenAPI_Documentation_TH.md
│   ├── Parcel_Tracking_OpenAPI_Documentation_TH.pdf
│   └── Parcel_Tracking_Postman_Collection.json
├── scripts/
│   └── generate_api_documentation.py
├── sql/
├── docker-compose.yml
├── .env.example
└── README.md
```

## 6. Prerequisites

- Git
- Docker Desktop พร้อม Docker Compose v2
- Web browser

ไม่จำเป็นต้องติดตั้ง Node.js หรือ Python ในเครื่องสำหรับการรันด้วย Docker เนื่องจากบริการหลักถูก build และรันใน Container

ตรวจสอบเครื่องมือ:

```powershell
git --version
docker --version
docker compose version
```

## 7. การเตรียม Environment Variables

คัดลอกไฟล์ตัวอย่างที่ root:

```powershell
Copy-Item .env.example .env
```

หรือ:

```bash
cp .env.example .env
```

ตั้งรหัสผ่าน PostgreSQL เป็นค่าที่เป็นส่วนตัวใน `.env`

| Variable | ผู้ใช้ | คำอธิบาย |
|---|---|---|
| `POSTGRES_DB` | PostgreSQL และ backend | ชื่อฐานข้อมูล ค่าเริ่มต้น `parcel_db` |
| `POSTGRES_USER` | PostgreSQL และ backend | Database user ค่าเริ่มต้น `parcel_user` |
| `POSTGRES_PASSWORD` | PostgreSQL และ backend | รหัสผ่านส่วนตัว ต้องตั้งค่า |
| `APP_NAME` | FastAPI | ชื่อ API ค่าเริ่มต้นใน Compose |
| `DEBUG` | FastAPI | เปิดโหมด debug ค่าเริ่มต้น false |
| `VITE_API_BASE_URL` | Frontend build | Base path `/api/v1` |

Compose จะสร้าง `DATABASE_URL=postgresql+asyncpg://...@postgres:5432/...` และ `REDIS_URL=redis://redis:6379/0`

## 8. การติดตั้งและเริ่มต้นด้วย Docker Compose

รันที่ root:

```powershell
docker compose up -d --build
```

Backend container runs `alembic upgrade head` before starting Uvicorn, so a fresh clone automatically creates or updates the schema. Existing PostgreSQL data and named volumes are preserved.

| Service | หน้าที่ | Published port |
|---|---|---|
| `frontend` | React production build ผ่าน Nginx | 5173 |
| `backend` | FastAPI และ Uvicorn | 8000 |
| `postgres` | PostgreSQL 17 | 5432 |
| `redis` | Cache | 6379 |

หยุด Container โดยคง PostgreSQL named volume:

```powershell
docker compose down
```

`docker compose down -v` จะลบ named volumes รวมถึงข้อมูล PostgreSQL ที่เก็บไว้ ควรหลีกเลี่ยงและอย่าใช้โดยไม่ต้องการลบข้อมูล

## 9. การตรวจสอบสถานะ Container

```powershell
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose logs -f frontend
```

## 10. URL สำหรับบริการ

| Resource | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Parcel management | http://localhost:5173/parcels |
| Backend Swagger UI | http://localhost:8000/docs |
| Backend ReDoc | http://localhost:8000/redoc |
| OpenAPI JSON | http://localhost:8000/openapi.json |
| Health | http://localhost:8000/health |
| Database health | http://localhost:8000/health/db |
| Redis health | http://localhost:8000/health/redis |

## 11. วิธีทดสอบ API

สร้างพัสดุ:

```powershell
curl -X POST "http://localhost:8000/api/v1/parcels" -H "Content-Type: application/json" -d '{\"tracking_number\":\"FKD202600001\",\"sender_name\":\"สมชาย ใจดี\",\"receiver_name\":\"สมหญิง รักเรียน\",\"destination\":\"กรุงเทพมหานคร\"}'
```

ดูรายการ:

```powershell
curl "http://localhost:8000/api/v1/parcels?page=1&page_size=10"
```

กรองสถานะ:

```powershell
curl "http://localhost:8000/api/v1/parcels?page=1&page_size=10&status=PENDING"
```

ดูรายละเอียด ใช้ UUID ที่ได้รับจาก Response:

```powershell
curl "http://localhost:8000/api/v1/parcels/550e8400-e29b-41d4-a716-446655440000"
```

เปลี่ยนสถานะ:

```powershell
curl -X PATCH "http://localhost:8000/api/v1/parcels/550e8400-e29b-41d4-a716-446655440000/status" -H "Content-Type: application/json" -d '{\"status\":\"PACKED\"}'
```

ตัวอย่างข้อมูลเป็นข้อมูลสมมติสำหรับทดสอบเท่านั้น

## 12. Unit Tests

รัน unit suite:

```powershell
docker compose exec backend pytest -q
```

รันไฟล์เฉพาะ:

```powershell
docker compose exec backend pytest tests/test_parcel_service.py -v
```

Frontend ไม่มี test runner แยก การ build จะตรวจสอบ TypeScript และ Vite production:

```powershell
docker compose build frontend
```

รัน infrastructure integration test ที่ต้องใช้ live PostgreSQL และ Redis:

```powershell
docker compose exec -e RUN_INFRASTRUCTURE_TESTS=1 backend pytest -m integration -v
```

## 13. วิธีตรวจสอบ Redis

```powershell
docker compose exec redis redis-cli ping
docker compose exec redis redis-cli --scan --pattern "parcel:*"
```

ผล `PONG` หมายถึง Redis ตอบสนองปกติ ตรวจ key เดี่ยว:

```powershell
docker compose exec redis redis-cli get "parcel:550e8400-e29b-41d4-a716-446655440000"
```

## 14. วิธีตรวจสอบ PostgreSQL

```powershell
docker compose exec postgres pg_isready -U parcel_user -d parcel_db
docker compose exec postgres psql -U parcel_user -d parcel_db -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='parcels' ORDER BY ordinal_position"
```

ตรวจ Alembic:

```powershell
docker compose exec backend alembic current
docker compose exec backend alembic heads
```

ห้ามใช้ migration หรือ reset volume โดยไม่มีการตรวจสอบข้อมูลเดิม

## 15. Database Schema

ตาราง `public.parcels`:

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key, default `gen_random_uuid()` |
| `tracking_number` | VARCHAR(50) | Not null, unique |
| `sender_name` | VARCHAR(255) | Not null |
| `receiver_name` | VARCHAR(255) | Not null |
| `destination` | TEXT | Not null |
| `status` | VARCHAR(20) | Not null, default PENDING |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |

Constraint สถานะอนุญาต PENDING, PACKED, SHIPPED, DELIVERED และ CANCELLED

## 16. Parcel Status Workflow

| Current | Allowed next |
|---|---|
| PENDING | PACKED, CANCELLED |
| PACKED | SHIPPED, CANCELLED |
| SHIPPED | DELIVERED |
| DELIVERED | ไม่มี |
| CANCELLED | ไม่มี |

DELIVERED และ CANCELLED เป็น terminal states การเปลี่ยนสถานะที่ไม่ได้รับอนุญาตคืน 400

## 17. Redis Caching Strategy

- Cache key: `parcel:{id}`
- TTL: 300 วินาที
- GET detail ตรวจ Redis ก่อน PostgreSQL
- Cache miss อ่าน PostgreSQL และเขียน cache
- Status update สำเร็จทำ cache invalidation
- Redis read/write/delete error จะถูก log
- Redis unavailable ไม่ทำให้ PostgreSQL detail/update ล้มเหลว

## 18. Troubleshooting

### Docker Desktop ไม่พร้อม

เปิด Docker Desktop แล้วรัน `docker compose ps`

### Published port ถูกใช้งาน

Ports ที่ใช้คือ 5173, 8000, 5432 และ 6379 หยุด process ที่ชนหรือแก้ port ใน compose

### Backend เชื่อม PostgreSQL ไม่ได้

ตรวจ `.env`, log PostgreSQL/backend และ URL health

```powershell
docker compose logs postgres
docker compose logs backend
curl http://localhost:8000/health/db
```

### Backend เชื่อม Redis ไม่ได้

```powershell
docker compose logs redis
docker compose exec redis redis-cli ping
docker compose restart redis
```

ระบบยังควร fallback ไป PostgreSQL สำหรับ parcel detail

### Database schema ยังไม่มี

ตรวจก่อน apply migration:

```powershell
docker compose exec backend alembic current
docker compose exec backend alembic heads
docker compose exec postgres psql -U parcel_user -d parcel_db -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='parcels'"
```

เมื่อข้อมูลและ migration ผ่านการตรวจสอบแล้วค่อยรัน:

```powershell
docker compose exec backend alembic upgrade head
```

## 19. เอกสารประกอบ

- [เอกสาร API ภาษาไทย PDF](docs/Parcel_Tracking_OpenAPI_Documentation_TH.pdf)
- [เอกสาร API ภาษาไทย Markdown](docs/Parcel_Tracking_OpenAPI_Documentation_TH.md)
- [Postman Collection](docs/Parcel_Tracking_Postman_Collection.json)

สร้าง PDF ใหม่:

```powershell
backend\.venv\Scripts\python.exe scripts\generate_api_documentation.py
```
