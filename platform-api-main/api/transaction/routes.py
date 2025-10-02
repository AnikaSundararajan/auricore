# app/api/transaction/routes.py
# from utils.logger import get_logger
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.future import select

from config.database import async_session
from models.transaction import Transaction
from schemas.transaction import TransactionItem

# logger = get_logger()
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

router = APIRouter()


class TransactionCreate(BaseModel):
    product_id: str
    business_id: str
    user_id: str
    transaction_type: str  # Either "buy" or "sell"
    price_amount: float
    currency: str = "USD"
    transaction_timestamp: Optional[str] = None  # ISO format string; if not provided, current time will be used.
    # note that the TransactionItem model users datetime, so we will convert this string to a datetime object.
    notes: Optional[str] = None
    condition: str
    size: Optional[str] = None
    colorway: Optional[str] = None
    color: Optional[str] = None
    box_papers: Optional[bool] = None
    dust_bag: Optional[bool] = None


class TransactionUpdate(BaseModel):
    # They can change any of the fields except for product_id and business_id.
    transaction_type: Optional[str] = None
    price_amount: Optional[float] = None
    currency: Optional[str] = None
    transaction_timestamp: Optional[str] = None  # ISO format string
    notes: Optional[str] = None
    condition: Optional[str] = None
    size: Optional[str] = None
    colorway: Optional[str] = None
    color: Optional[str] = None
    box_papers: Optional[bool] = None
    dust_bag: Optional[bool] = None


@router.post("")
async def create_transaction(transaction_data: TransactionCreate):
    async with async_session() as db:
        try:
            # Create new transaction
            # Convert Pydantic model to dict, excluding None values
            transaction_dict = transaction_data.model_dump(exclude_none=True)

            # Handle the timestamp conversion if needed
            if "transaction_timestamp" in transaction_dict:
                transaction_dict["transaction_timestamp"] = datetime.fromisoformat(
                    transaction_dict["transaction_timestamp"]
                )

            # Create the SQLAlchemy model
            new_transaction = Transaction(**transaction_dict)

            db.add(new_transaction)
            await db.commit()
            await db.refresh(new_transaction)

            return {
                "message": "Transaction created successfully",
                "transaction": TransactionItem.from_orm(new_transaction),
            }
        except Exception as e:
            await db.rollback()
            raise HTTPException(status_code=500, detail=str(e))


@router.get("")
async def get_transactions(
    # The business_id is required to filter transactions by the business:
    business_id: str,
    # Optional query parameters for filtering:
    product_id: Optional[str] = Query(None),
    transaction_type: Optional[str] = Query(None),
    date: Optional[str] = Query(None),  # ISO format string
    price_min: Optional[float] = Query(None, ge=0),
    price_max: Optional[float] = Query(None, ge=0),
    currency: Optional[str] = Query("USD"),
    condition: Optional[str] = Query(None),
    # Optional query parameters for pagination:
    limit: int = Query(10, le=100),
    offset: int = Query(0, ge=0),
):
    try:
        logger.info("Fetching transactions with filters: ")
        async with async_session() as db:
            logger.info(f"Business ID: {business_id}")
            query = select(Transaction).filter(Transaction.business_id == business_id)
            logger.info(f"Done filtering by business id")

            if product_id is not None:
                query = query.filter(Transaction.product_id == product_id)
            if transaction_type is not None:
                query = query.filter(Transaction.transaction_type == transaction_type)
            if date is not None:
                query = query.filter(Transaction.transaction_timestamp >= datetime.fromisoformat(date))
            if price_min is not None:
                query = query.filter(Transaction.price_amount >= price_min)
            if price_max is not None:
                query = query.filter(Transaction.price_amount <= price_max)
            if currency is not None:
                query = query.filter(Transaction.currency == currency)
            if condition is not None:
                query = query.filter(Transaction.condition == condition)

            logger.info(f"Query built.")

            result = await db.execute(query.offset(offset).limit(limit))
            transactions = result.scalars().all()
            logger.info(f"Transactions acquired.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    if not transactions:
        raise HTTPException(status_code=404, detail="No transactions found")

    return [TransactionItem.from_orm(t) for t in transactions]


@router.put("/{transaction_id}")
async def update_transaction(transaction_id: str, update_data: TransactionUpdate):
    try:
        async with async_session() as db:
            query = select(Transaction).filter(Transaction.id == transaction_id)
            result = await db.execute(query)
            transaction = result.scalar_one_or_none()

            if not transaction:
                raise HTTPException(status_code=404, detail="Transaction not found")

            # Update fields
            for key, value in update_data.model_dump(exclude_none=True).items():
                setattr(transaction, key, value)

            await db.commit()
            await db.refresh(transaction)
            return {"message": "Transaction updated successfully", "transaction": TransactionItem.from_orm(transaction)}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await db.close()


@router.delete("/{transaction_id}")
async def delete_transaction(transaction_id: str):
    try:
        async with async_session() as db:
            result = await db.execute(select(Transaction).filter(Transaction.id == transaction_id))
            transaction = result.scalar_one_or_none()
            if not transaction:
                raise HTTPException(status_code=404, detail="Transaction not found")

            await db.delete(transaction)
            await db.commit()
        return {"message": "Transaction deleted successfully"}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


# TODO: Make an endpoint for bulk importing of transactions
# This would need NLP
