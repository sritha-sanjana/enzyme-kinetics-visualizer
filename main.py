from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for now
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def michaelis_menten(S, Vmax, Km):
    return (Vmax * S) / (Km + S) if (Km + S) != 0 else 0

@app.get("/velocity")
def get_velocity(S: float, Vmax: float, Km: float):
    velocity = michaelis_menten(S, Vmax, Km)
    return {"S": S, "Vmax": Vmax, "Km": Km, "velocity": velocity}