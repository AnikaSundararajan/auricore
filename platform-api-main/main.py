# main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from api.transaction.routes import router as transaction_router
from api.user.routes import router as user_router

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with your frontend domain
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)


app.include_router(user_router, prefix="/user", tags=["user"])
app.include_router(transaction_router, prefix="/transaction", tags=["transaction"])

handler = Mangum(app)
