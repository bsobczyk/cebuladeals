import uuid

from pydantic import BaseModel, ConfigDict


class PortalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    url: str | None
    has_api: bool | None
    icon_url: str | None
