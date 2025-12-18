from sqlmodel import SQLModel, Field

class Users(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str
    password: str
    full_name: str | None = None  