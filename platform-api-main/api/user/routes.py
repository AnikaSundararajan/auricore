# app/api/user/routes.py (fully async + PostgreSQL via Supabase)

import secrets
import string
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm.attributes import flag_modified

from config.database import get_async_session
from models.business import Business
from models.user import User

router = APIRouter()


# ---------- SCHEMAS ----------
class UserCreate(BaseModel):
    user_id: str
    business_id: str
    name: str
    email: str


class BusinessCreate(BaseModel):
    admin: str
    busn_name: str


class UserDeleteRequest(BaseModel):
    user_id: str


class BusinessUpdateRequest(BaseModel):
    business_id: str
    user_id: str
    busn_name: Optional[str] = None
    employees: Optional[List[str]] = None
    transactions: Optional[List[str]] = None
    watching: Optional[List[str]] = None
    admin: Optional[str] = None
    busn_pin: Optional[str] = None  # NEW


# ---------- UTILS ----------
def generate_business_id():
    prefix = "BIZ_"
    random_part = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(24))
    return prefix + random_part


# ---------- ROUTES ----------
@router.post("/create-user")
async def create_user(user_data: UserCreate, db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(User).where(User.user_id == user_data.user_id))
        existing_user = result.scalar_one_or_none()
        if existing_user:
            raise HTTPException(status_code=500, detail="User already exists")

        result = await db.execute(select(Business).where(Business.business_id == user_data.business_id))
        business = result.scalar_one_or_none()

        if not business:
            business_id = generate_business_id()
            business = Business(
                business_id=business_id,
                busn_name="My Business",
                admin=user_data.user_id,
                employees=[user_data.user_id],
                transactions=[],
                watching=[],
            )
            db.add(business)
            await db.flush()
            user_data.business_id = business_id
            is_admin = True
        else:
            if user_data.user_id not in business.employees:
                business.employees.append(user_data.user_id)
                flag_modified(business, "employees")
            is_admin = user_data.user_id == business.admin

        new_user = User(
            user_id=user_data.user_id,
            name=user_data.name,
            email=user_data.email,
            business_id=user_data.business_id,
            is_admin=is_admin,
        )
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
        await db.refresh(business)

        return {
            "user_id": new_user.user_id,
            "business_id": new_user.business_id,
            "is_admin": new_user.is_admin,
            "employees": business.employees,
            "transactions": business.transactions,
            "watching": business.watching,
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/create-busn")
async def create_business(business_data: BusinessCreate, db: AsyncSession = Depends(get_async_session)):
    try:
        business_id = generate_business_id()
        new_business = Business(
            business_id=business_id,
            busn_name=business_data.busn_name,
            admin=business_data.admin,
            employees=[business_data.admin],
            transactions=[],
            watching=[],
            busn_pin="1234",  # ✅ Set default pin
        )
        db.add(new_business)
        await db.commit()
        await db.refresh(new_business)
        return {
            "admin": new_business.admin,
            "busn_name": new_business.busn_name,
            "business_id": new_business.business_id,
            "employees": new_business.employees,
            "transactions": new_business.transactions,
            "watching": new_business.watching,
            "busn_pin": new_business.busn_pin,  # optional to return
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def read_all_users(db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(User))
        users = result.scalars().all()
        return [user.dict() for user in users]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health")
async def health_check():
    return {"status": "ok"}


@router.get("/read-user")
async def read_user(user_id: str = Query(...), db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(User).where(User.user_id == user_id))
        user = result.scalar_one_or_none()
        if user:
            result = await db.execute(select(Business).where(Business.business_id == user.business_id))
            business = result.scalar_one_or_none()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    return {
        "user_id": user.user_id,
        "name": user.name,
        "email": user.email,
        "business_id": user.business_id,
        "is_admin": user.is_admin,
        "transactions": business.transactions if business else [],
        "watching": business.watching if business else [],
    }


@router.post("/delete-user")
async def delete_user(delete_data: UserDeleteRequest, db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(User).where(User.user_id == delete_data.user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        result = await db.execute(select(Business).where(Business.business_id == user.business_id))
        business = result.scalar_one_or_none()

        if business:
            if delete_data.user_id in business.employees:
                business.employees.remove(delete_data.user_id)
                flag_modified(business, "employees")

            if business.admin == delete_data.user_id and business.employees:
                business.admin = business.employees[0]
                result = await db.execute(select(User).where(User.user_id == business.admin))
                new_admin = result.scalar_one_or_none()
                if new_admin:
                    new_admin.is_admin = True

        await db.delete(user)
        await db.commit()
        return {"user_deleted": True}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/update-busn")
async def update_business(update_data: BusinessUpdateRequest, db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(Business).where(Business.business_id == update_data.business_id))
        business = result.scalar_one_or_none()
        if not business:
            raise HTTPException(status_code=404, detail="Business not found")

        is_admin = business.admin == update_data.user_id
        is_employee = update_data.user_id in business.employees

        if not (is_admin or is_employee):
            raise HTTPException(status_code=403, detail="User must be admin or employee")

        if is_admin:
            if update_data.busn_name:
                business.busn_name = update_data.busn_name
            if update_data.employees:
                business.employees = update_data.employees
                flag_modified(business, "employees")
            if update_data.admin:
                result = await db.execute(select(User).where(User.user_id == update_data.admin))
                new_admin = result.scalar_one_or_none()
                if not new_admin or new_admin.user_id not in business.employees:
                    raise HTTPException(status_code=404, detail="New admin must exist and be employee")
                result = await db.execute(select(User).where(User.user_id == business.admin))
                old_admin = result.scalar_one_or_none()
                if old_admin:
                    old_admin.is_admin = False
                business.admin = update_data.admin
                new_admin.is_admin = True
            if update_data.busn_pin is not None:
                business.busn_pin = update_data.busn_pin

        if update_data.transactions:
            business.transactions.extend(update_data.transactions)
            flag_modified(business, "transactions")
        if update_data.watching:
            business.watching.extend(update_data.watching)
            flag_modified(business, "watching")

        await db.commit()
        await db.refresh(business)
        return {
            "busn_name": business.busn_name,
            "business_id": business.business_id,
            "employees": business.employees,
            "transactions": business.transactions,
            "watching": business.watching,
            "admin": business.admin,
            "busn_pin": business.busn_pin,  # optional, useful for frontend
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


def to_dict(obj):
    return {c.key: getattr(obj, c.key) for c in obj.__table__.columns}


@router.get("/read-business")
async def read_business(business_id: str, db: AsyncSession = Depends(get_async_session)):
    try:
        result = await db.execute(select(Business).where(Business.business_id == business_id))
        business = result.scalar_one_or_none()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    # convert business to dict
    return to_dict(business)
