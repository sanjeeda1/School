from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id, "email": email, "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_role(*roles):
    async def role_checker(request: Request):
        user = await get_current_user(request)
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# Create app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ AUTH MODELS ============
class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str = "student"

# ============ AUTH ROUTES ============
@api_router.post("/auth/login")
async def login(req: LoginRequest, response: Response):
    email = req.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    uid = str(user["_id"])
    access_token = create_access_token(uid, email, user["role"])
    refresh_token = create_refresh_token(uid)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": uid, "email": user["email"], "name": user["name"], "role": user["role"], "token": access_token}

@api_router.post("/auth/register")
async def register(req: RegisterRequest, response: Response):
    email = req.email.strip().lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "email": email,
        "password_hash": hash_password(req.password),
        "name": req.name,
        "role": req.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(doc)
    uid = str(result.inserted_id)
    access_token = create_access_token(uid, email, req.role)
    refresh_token = create_refresh_token(uid)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": uid, "email": email, "name": req.name, "role": req.role, "token": access_token}

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

# ============ STUDENT MODELS ============
class StudentCreate(BaseModel):
    name: str
    email: str
    class_id: Optional[str] = None
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None

class StudentUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    class_id: Optional[str] = None
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None

# ============ STUDENT ROUTES ============
@api_router.get("/students")
async def get_students(user: dict = Depends(require_role("admin", "teacher"))):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    return students

@api_router.get("/students/{student_id}")
async def get_student(student_id: str, user: dict = Depends(get_current_user)):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@api_router.post("/students")
async def create_student(req: StudentCreate, user: dict = Depends(require_role("admin"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["enrollment_date"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    # Also create a user account for the student
    existing_user = await db.users.find_one({"email": req.email.strip().lower()})
    if not existing_user:
        user_doc = {
            "email": req.email.strip().lower(),
            "password_hash": hash_password("student123"),
            "name": req.name,
            "role": "student",
            "student_id": doc["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    await db.students.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/students/{student_id}")
async def update_student(student_id: str, req: StudentUpdate, user: dict = Depends(require_role("admin"))):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    await db.students.update_one({"id": student_id}, {"$set": update_data})
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    return student

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str, user: dict = Depends(require_role("admin"))):
    result = await db.students.delete_one({"id": student_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student deleted"}

# ============ TEACHER MODELS ============
class TeacherCreate(BaseModel):
    name: str
    email: str
    subjects: List[str] = []
    phone: Optional[str] = None
    qualification: Optional[str] = None
    address: Optional[str] = None

class TeacherUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    subjects: Optional[List[str]] = None
    phone: Optional[str] = None
    qualification: Optional[str] = None
    address: Optional[str] = None

# ============ TEACHER ROUTES ============
@api_router.get("/teachers")
async def get_teachers(user: dict = Depends(require_role("admin"))):
    teachers = await db.teachers.find({}, {"_id": 0}).to_list(1000)
    return teachers

@api_router.post("/teachers")
async def create_teacher(req: TeacherCreate, user: dict = Depends(require_role("admin"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    # Also create user account for teacher
    existing_user = await db.users.find_one({"email": req.email.strip().lower()})
    if not existing_user:
        user_doc = {
            "email": req.email.strip().lower(),
            "password_hash": hash_password("teacher123"),
            "name": req.name,
            "role": "teacher",
            "teacher_id": doc["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    await db.teachers.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/teachers/{teacher_id}")
async def update_teacher(teacher_id: str, req: TeacherUpdate, user: dict = Depends(require_role("admin"))):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    await db.teachers.update_one({"id": teacher_id}, {"$set": update_data})
    teacher = await db.teachers.find_one({"id": teacher_id}, {"_id": 0})
    return teacher

@api_router.delete("/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str, user: dict = Depends(require_role("admin"))):
    result = await db.teachers.delete_one({"id": teacher_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return {"message": "Teacher deleted"}

# ============ CLASS MODELS ============
class ClassCreate(BaseModel):
    name: str
    grade: str
    section: Optional[str] = None
    teacher_id: Optional[str] = None
    subjects: List[str] = []
    room: Optional[str] = None
    capacity: Optional[int] = 40

class ClassUpdate(BaseModel):
    name: Optional[str] = None
    grade: Optional[str] = None
    section: Optional[str] = None
    teacher_id: Optional[str] = None
    subjects: Optional[List[str]] = None
    room: Optional[str] = None
    capacity: Optional[int] = None

# ============ CLASS ROUTES ============
@api_router.get("/classes")
async def get_classes(user: dict = Depends(get_current_user)):
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    return classes

@api_router.post("/classes")
async def create_class(req: ClassCreate, user: dict = Depends(require_role("admin"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["student_count"] = 0
    await db.classes.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/classes/{class_id}")
async def update_class(class_id: str, req: ClassUpdate, user: dict = Depends(require_role("admin"))):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    await db.classes.update_one({"id": class_id}, {"$set": update_data})
    cls = await db.classes.find_one({"id": class_id}, {"_id": 0})
    return cls

@api_router.delete("/classes/{class_id}")
async def delete_class(class_id: str, user: dict = Depends(require_role("admin"))):
    result = await db.classes.delete_one({"id": class_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"message": "Class deleted"}

# ============ ATTENDANCE MODELS ============
class AttendanceRecord(BaseModel):
    student_id: str
    status: str  # present, absent, late

class AttendanceMark(BaseModel):
    class_id: str
    date: str
    records: List[AttendanceRecord]

# ============ ATTENDANCE ROUTES ============
@api_router.post("/attendance")
async def mark_attendance(req: AttendanceMark, user: dict = Depends(require_role("admin", "teacher"))):
    # Upsert attendance for this class/date
    for record in req.records:
        await db.attendance.update_one(
            {"class_id": req.class_id, "date": req.date, "student_id": record.student_id},
            {"$set": {"status": record.status, "marked_by": user.get("name", ""), "marked_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
    return {"message": "Attendance marked successfully"}

@api_router.get("/attendance")
async def get_attendance(class_id: str = None, date: str = None, student_id: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if class_id:
        query["class_id"] = class_id
    if date:
        query["date"] = date
    if student_id:
        query["student_id"] = student_id
    records = await db.attendance.find(query, {"_id": 0}).to_list(5000)
    return records

@api_router.get("/attendance/summary")
async def get_attendance_summary(class_id: str = None, student_id: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if class_id:
        query["class_id"] = class_id
    if student_id:
        query["student_id"] = student_id
    pipeline = [
        {"$match": query},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    results = await db.attendance.aggregate(pipeline).to_list(10)
    summary = {r["_id"]: r["count"] for r in results}
    return summary

# ============ GRADE MODELS ============
class GradeCreate(BaseModel):
    student_id: str
    class_id: str
    subject: str
    exam_type: str  # midterm, final, quiz, assignment
    marks: float
    total_marks: float = 100
    remarks: Optional[str] = None

class GradeUpdate(BaseModel):
    marks: Optional[float] = None
    total_marks: Optional[float] = None
    remarks: Optional[str] = None

# ============ GRADE ROUTES ============
@api_router.post("/grades")
async def create_grade(req: GradeCreate, user: dict = Depends(require_role("admin", "teacher"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["percentage"] = round((req.marks / req.total_marks) * 100, 2) if req.total_marks > 0 else 0
    doc["grade_letter"] = calculate_grade(doc["percentage"])
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["created_by"] = user.get("name", "")
    await db.grades.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/grades")
async def get_grades(student_id: str = None, class_id: str = None, subject: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if student_id:
        query["student_id"] = student_id
    if class_id:
        query["class_id"] = class_id
    if subject:
        query["subject"] = subject
    grades = await db.grades.find(query, {"_id": 0}).to_list(5000)
    return grades

@api_router.put("/grades/{grade_id}")
async def update_grade(grade_id: str, req: GradeUpdate, user: dict = Depends(require_role("admin", "teacher"))):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    if "marks" in update_data or "total_marks" in update_data:
        existing = await db.grades.find_one({"id": grade_id}, {"_id": 0})
        if existing:
            marks = update_data.get("marks", existing.get("marks", 0))
            total = update_data.get("total_marks", existing.get("total_marks", 100))
            pct = round((marks / total) * 100, 2) if total > 0 else 0
            update_data["percentage"] = pct
            update_data["grade_letter"] = calculate_grade(pct)
    await db.grades.update_one({"id": grade_id}, {"$set": update_data})
    grade = await db.grades.find_one({"id": grade_id}, {"_id": 0})
    return grade

@api_router.delete("/grades/{grade_id}")
async def delete_grade(grade_id: str, user: dict = Depends(require_role("admin", "teacher"))):
    result = await db.grades.delete_one({"id": grade_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Grade not found")
    return {"message": "Grade deleted"}

def calculate_grade(percentage: float) -> str:
    if percentage >= 90: return "A+"
    if percentage >= 80: return "A"
    if percentage >= 70: return "B+"
    if percentage >= 60: return "B"
    if percentage >= 50: return "C"
    if percentage >= 40: return "D"
    return "F"

# ============ FEE MODELS ============
class FeeCreate(BaseModel):
    student_id: str
    fee_type: str  # tuition, transport, library, lab, exam
    amount: float
    due_date: str
    description: Optional[str] = None

class FeePayment(BaseModel):
    amount_paid: float
    payment_method: Optional[str] = "cash"

# ============ FEE ROUTES ============
@api_router.post("/fees")
async def create_fee(req: FeeCreate, user: dict = Depends(require_role("admin"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["status"] = "pending"
    doc["amount_paid"] = 0
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.fees.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/fees")
async def get_fees(student_id: str = None, status: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if student_id:
        query["student_id"] = student_id
    if status:
        query["status"] = status
    fees = await db.fees.find(query, {"_id": 0}).to_list(5000)
    return fees

@api_router.post("/fees/{fee_id}/pay")
async def pay_fee(fee_id: str, req: FeePayment, user: dict = Depends(require_role("admin"))):
    fee = await db.fees.find_one({"id": fee_id}, {"_id": 0})
    if not fee:
        raise HTTPException(status_code=404, detail="Fee not found")
    new_paid = fee.get("amount_paid", 0) + req.amount_paid
    status = "paid" if new_paid >= fee["amount"] else "partial"
    await db.fees.update_one(
        {"id": fee_id},
        {"$set": {"amount_paid": new_paid, "status": status, "payment_method": req.payment_method, "paid_at": datetime.now(timezone.utc).isoformat()}}
    )
    updated = await db.fees.find_one({"id": fee_id}, {"_id": 0})
    return updated

@api_router.delete("/fees/{fee_id}")
async def delete_fee(fee_id: str, user: dict = Depends(require_role("admin"))):
    result = await db.fees.delete_one({"id": fee_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Fee not found")
    return {"message": "Fee deleted"}

# ============ ANNOUNCEMENT MODELS ============
class AnnouncementCreate(BaseModel):
    title: str
    content: str
    target: str = "all"  # all, teachers, students, or class_id
    priority: str = "normal"  # low, normal, high

# ============ ANNOUNCEMENT ROUTES ============
@api_router.post("/announcements")
async def create_announcement(req: AnnouncementCreate, user: dict = Depends(require_role("admin", "teacher"))):
    doc = req.model_dump()
    doc["id"] = str(ObjectId())
    doc["created_by"] = user.get("name", "Admin")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.announcements.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/announcements")
async def get_announcements(user: dict = Depends(get_current_user)):
    announcements = await db.announcements.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return announcements

@api_router.delete("/announcements/{announcement_id}")
async def delete_announcement(announcement_id: str, user: dict = Depends(require_role("admin"))):
    result = await db.announcements.delete_one({"id": announcement_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Announcement not found")
    return {"message": "Announcement deleted"}

# ============ DASHBOARD STATS ============
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    student_count = await db.students.count_documents({})
    teacher_count = await db.teachers.count_documents({})
    class_count = await db.classes.count_documents({})
    announcement_count = await db.announcements.count_documents({})
    # Fee stats
    total_fees = await db.fees.find({}, {"_id": 0}).to_list(5000)
    total_revenue = sum(f.get("amount_paid", 0) for f in total_fees)
    pending_fees = sum(1 for f in total_fees if f.get("status") == "pending")
    # Recent attendance
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_attendance = await db.attendance.count_documents({"date": today})
    return {
        "student_count": student_count,
        "teacher_count": teacher_count,
        "class_count": class_count,
        "announcement_count": announcement_count,
        "total_revenue": total_revenue,
        "pending_fees": pending_fees,
        "today_attendance": today_attendance
    }

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await seed_admin()

async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@school.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Admin password updated")
    # Write credentials
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"# Test Credentials\n\n## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: admin\n\n## Auth Endpoints\n- POST /api/auth/login\n- POST /api/auth/register\n- GET /api/auth/me\n- POST /api/auth/logout\n")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
