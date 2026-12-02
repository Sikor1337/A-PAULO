"""Beneficiary repository for PI domain."""

from sqlalchemy import Select, case, func, or_, select
from sqlalchemy.orm import Session

from app.infrastructure.sql.repository import SQLRepository
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.enums import BeneficiaryStatus
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.schemas.beneficiaries import (
    BeneficiaryCreateRequest,
    BeneficiaryUpdateRequest,
)


class BeneficiaryRepository(SQLRepository):
    """Repository for Beneficiary model database operations."""

    def __init__(self, session: Session):
        self.session = session

    def get_by_id(self, beneficiary_id: int) -> Beneficiary | None:
        """Get beneficiary by ID."""
        return (
            self.session.query(Beneficiary)
            .filter(Beneficiary.id == beneficiary_id)
            .first()
        )

    def list_full_names(self) -> list[str]:
        """List all beneficiary names (for bulk-import duplicate checks)."""
        return [row[0] for row in self.session.query(Beneficiary.full_name).all()]

    def group_exists(self, group_id: int) -> bool:
        """Return True when a group with the given ID exists."""
        return (
            self.session.query(Group.id).filter(Group.id == group_id).first()
            is not None
        )

    def group_name(self, group_id: int) -> str | None:
        row = self.session.query(Group.name).filter(Group.id == group_id).first()
        return row[0] if row else None

    def group_label(self, group_id: int) -> tuple[str | None, str | None]:
        """Return (name, color) of a group."""
        row = (
            self.session.query(Group.name, Group.color)
            .filter(Group.id == group_id)
            .first()
        )
        return (row[0], row[1]) if row else (None, None)

    def group_labels(
        self, group_ids: set[int]
    ) -> dict[int, tuple[str | None, str | None]]:
        """Return {group id: (name, color)} for the given groups in one query."""
        if not group_ids:
            return {}
        rows = (
            self.session.query(Group.id, Group.name, Group.color)
            .filter(Group.id.in_(group_ids))
            .all()
        )
        return {row[0]: (row[1], row[2]) for row in rows}

    @staticmethod
    def _page_filters(
        *,
        search: str | None,
        status_matches: set[str],
        group: int | None,
        bo_enrolled: bool | None,
        status: str | None,
        exclude_status: str | None,
    ) -> list:
        conditions = []
        if search:
            matchers = [
                Beneficiary.full_name.icontains(search, autoescape=True),
                Beneficiary.address.icontains(search, autoescape=True),
                Beneficiary.phone.icontains(search, autoescape=True),
            ]
            if status_matches:
                matchers.append(Beneficiary.status.in_(status_matches))
            conditions.append(or_(*matchers))
        if group is not None:
            conditions.append(Beneficiary.group_id == group)
        if bo_enrolled is not None:
            conditions.append(Beneficiary.bo_enrolled == bo_enrolled)
        if status:
            conditions.append(Beneficiary.status == status)
        if exclude_status:
            conditions.append(Beneficiary.status != exclude_status)
        return conditions

    @staticmethod
    def _page_order(sort_by: str, sort_dir: str) -> tuple[list, bool]:
        """Return (order-by expressions, needs join with groups)."""
        descending = sort_dir == "desc"

        def direction(expression):
            return expression.desc() if descending else expression.asc()

        if sort_by == "status":
            present_first = case(
                (Beneficiary.status == BeneficiaryStatus.OBECNY.value, 0), else_=1
            )
            surname = func.lower(
                func.regexp_replace(Beneficiary.full_name, r"^.*\s", "")
            )
            keys = [present_first, surname, func.lower(Beneficiary.full_name)]
            return [direction(key) for key in keys] + [direction(Beneficiary.id)], False
        if sort_by == "group_name":
            order = [direction(Group.name).nulls_last(), direction(Beneficiary.id)]
            return order, True
        column = getattr(Beneficiary, sort_by)
        return [direction(column), direction(Beneficiary.id)], False

    def list_page(
        self,
        *,
        skip: int,
        limit: int,
        search: str | None,
        status_matches: set[str],
        group: int | None,
        bo_enrolled: bool | None,
        status: str | None,
        exclude_status: str | None,
        sort_by: str,
        sort_dir: str,
    ) -> list[Beneficiary]:
        """Return one sorted page of beneficiaries matching the filters."""
        order, needs_group_join = self._page_order(sort_by, sort_dir)
        statement: Select = select(Beneficiary)
        if needs_group_join:
            statement = statement.outerjoin(Group, Group.id == Beneficiary.group_id)
        statement = (
            statement.where(
                *self._page_filters(
                    search=search,
                    status_matches=status_matches,
                    group=group,
                    bo_enrolled=bo_enrolled,
                    status=status,
                    exclude_status=exclude_status,
                )
            )
            .order_by(*order)
            .offset(skip)
            .limit(limit)
        )
        return list(self.session.scalars(statement).all())

    def count_page(
        self,
        *,
        search: str | None,
        status_matches: set[str],
        group: int | None,
        bo_enrolled: bool | None,
        status: str | None,
        exclude_status: str | None,
    ) -> int:
        """Count beneficiaries matching the same filters as `list_page`."""
        statement = select(func.count(Beneficiary.id)).where(
            *self._page_filters(
                search=search,
                status_matches=status_matches,
                group=group,
                bo_enrolled=bo_enrolled,
                status=status,
                exclude_status=exclude_status,
            )
        )
        return self.session.scalar(statement) or 0

    def list_all(
        self,
        skip: int = 0,
        limit: int = 100,
        full_name: str | None = None,
        status: str | None = None,
        bo_enrolled: bool | None = None,
    ) -> list[Beneficiary]:
        """List beneficiaries with optional filters."""
        query = self.session.query(Beneficiary)

        if full_name:
            query = query.filter(Beneficiary.full_name.ilike(f"%{full_name}%"))
        if status:
            query = query.filter(Beneficiary.status == status)
        if bo_enrolled is not None:
            query = query.filter(Beneficiary.bo_enrolled == bo_enrolled)

        return query.order_by(Beneficiary.full_name).offset(skip).limit(limit).all()

    def count(
        self,
        full_name: str | None = None,
        status: str | None = None,
        bo_enrolled: bool | None = None,
    ) -> int:
        """Count beneficiaries with optional filters."""
        query = self.session.query(func.count(Beneficiary.id))

        if full_name:
            query = query.filter(Beneficiary.full_name.ilike(f"%{full_name}%"))
        if status:
            query = query.filter(Beneficiary.status == status)
        if bo_enrolled is not None:
            query = query.filter(Beneficiary.bo_enrolled == bo_enrolled)

        return query.scalar() or 0

    def create(self, request: BeneficiaryCreateRequest) -> Beneficiary:
        """Create new beneficiary."""
        beneficiary = Beneficiary(
            full_name=request.full_name,
            address=request.address,
            phone=request.phone,
            family_phone=request.family_phone,
            description=request.description,
            group_id=request.group_id,
            status=request.status,
            bo_enrolled=request.bo_enrolled,
            current_info=request.current_info,
        )
        self.session.add(beneficiary)
        return beneficiary

    def update(
        self, beneficiary: Beneficiary, request: BeneficiaryUpdateRequest
    ) -> Beneficiary:
        """Update beneficiary."""
        fields = request.model_fields_set
        if "full_name" in fields and request.full_name is not None:
            beneficiary.full_name = request.full_name
        if "address" in fields and request.address is not None:
            beneficiary.address = request.address
        if "phone" in fields:
            beneficiary.phone = request.phone
        if "family_phone" in fields:
            beneficiary.family_phone = request.family_phone
        if "description" in fields and request.description is not None:
            beneficiary.description = request.description
        if "group_id" in fields and request.group_id != beneficiary.group_id:
            # Volunteer assignments belong to the group; same rule as the Groups view.
            self.session.query(BeneficiaryAssignment).filter(
                BeneficiaryAssignment.beneficiary_id == beneficiary.id
            ).delete(synchronize_session=False)
            beneficiary.group_id = request.group_id
        if "status" in fields and request.status is not None:
            beneficiary.status = request.status
        if "bo_enrolled" in fields and request.bo_enrolled is not None:
            beneficiary.bo_enrolled = request.bo_enrolled
        if "current_info" in fields and request.current_info is not None:
            beneficiary.current_info = request.current_info
        return beneficiary

    def delete(self, beneficiary: Beneficiary) -> None:
        """Delete beneficiary."""
        self.session.delete(beneficiary)
