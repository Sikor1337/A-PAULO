"""Group and assignment repositories for PI domain."""

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.infrastructure.sql.repository import SQLRepository
from app.modules.pi.models.beneficiary import Beneficiary
from app.modules.pi.models.group import BeneficiaryAssignment, Group
from app.modules.pi.models.volunteer import Volunteer


class GroupRepository(SQLRepository):
    """Repository for Group model database operations."""

    def __init__(self, session: Session):
        self.session = session

    def get_by_id(self, group_id: int) -> Group | None:
        """Get group by ID."""
        return self.session.query(Group).filter(Group.id == group_id).first()

    def list_all(
        self, skip: int = 0, limit: int = 100, name: str | None = None
    ) -> list[Group]:
        """List groups with optional filters."""
        query = self.session.query(Group)

        if name:
            query = query.filter(Group.name.ilike(f"%{name}%"))

        return query.order_by(Group.name).offset(skip).limit(limit).all()

    def count(self, name: str | None = None) -> int:
        """Count groups with optional filters."""
        query = self.session.query(func.count(Group.id))

        if name:
            query = query.filter(Group.name.ilike(f"%{name}%"))

        return query.scalar() or 0

    def create(self, **kwargs) -> Group:
        """Create new group."""
        group = Group(**kwargs)
        self.session.add(group)
        return group

    def update(self, group: Group, **kwargs) -> Group:
        """Update group."""
        for key, value in kwargs.items():
            if hasattr(group, key):
                setattr(group, key, value)
        return group

    def delete(self, group: Group) -> None:
        """Delete group."""
        self.session.delete(group)

    def get_beneficiary(self, beneficiary_id: int) -> Beneficiary | None:
        return self.session.get(Beneficiary, beneficiary_id)

    def get_beneficiaries(self, beneficiary_ids: set[int]) -> dict[int, Beneficiary]:
        """Load beneficiaries by id in one query (identity map is preserved)."""
        if not beneficiary_ids:
            return {}
        rows = (
            self.session.query(Beneficiary)
            .filter(Beneficiary.id.in_(beneficiary_ids))
            .all()
        )
        return {row.id: row for row in rows}

    def detail(self, group: Group) -> dict:
        leader = (
            self.session.query(Volunteer)
            .filter(Volunteer.id == group.leader_id)
            .first()
            if group.leader_id
            else None
        )
        beneficiaries = (
            self.session.query(Beneficiary)
            .filter(Beneficiary.group_id == group.id)
            .order_by(Beneficiary.full_name)
            .all()
        )
        assignments: dict[int, list[dict]] = {item.id: [] for item in beneficiaries}
        beneficiary_ids = [item.id for item in beneficiaries]
        if beneficiary_ids:
            rows = (
                self.session.query(BeneficiaryAssignment, Volunteer)
                .join(Volunteer, Volunteer.id == BeneficiaryAssignment.volunteer_id)
                .filter(BeneficiaryAssignment.beneficiary_id.in_(beneficiary_ids))
                .order_by(BeneficiaryAssignment.beneficiary_id, Volunteer.full_name)
                .all()
            )
            for assignment, volunteer in rows:
                assignments[assignment.beneficiary_id].append(
                    {
                        "id": volunteer.id,
                        "assignment_id": assignment.id,
                        "full_name": volunteer.full_name,
                        "is_main": assignment.is_main,
                        "volunteer_info": assignment.volunteer_info or "",
                    }
                )
        return {
            "id": group.id,
            "name": group.name,
            "leader_id": group.leader_id,
            "leader_name": leader.full_name if leader else None,
            "color": group.color,
            "beneficiaries": [
                {
                    "id": item.id,
                    "full_name": item.full_name,
                    "current_info": item.current_info or "",
                    "volunteers": assignments[item.id],
                }
                for item in beneficiaries
            ],
            "created_at": group.created_at,
            "updated_at": group.updated_at,
        }

    def volunteer_infos_for(
        self, beneficiary_ids: set[int]
    ) -> dict[tuple[int, int], str]:
        """Current volunteer_info per (beneficiary_id, volunteer_id) pair."""
        if not beneficiary_ids:
            return {}
        rows = (
            self.session.query(
                BeneficiaryAssignment.beneficiary_id,
                BeneficiaryAssignment.volunteer_id,
                BeneficiaryAssignment.volunteer_info,
            )
            .filter(BeneficiaryAssignment.beneficiary_id.in_(beneficiary_ids))
            .all()
        )
        return {(row[0], row[1]): row[2] or "" for row in rows}

    def replace_assignments(self, group: Group, rows: list[dict]) -> None:
        submitted_ids = {row["beneficiary"] for row in rows}
        current_ids = {
            item.id
            for item in self.session.query(Beneficiary)
            .filter(Beneficiary.group_id == group.id)
            .all()
        }
        removed_ids = current_ids - submitted_ids
        if removed_ids:
            self.session.query(Beneficiary).filter(
                Beneficiary.id.in_(removed_ids)
            ).update({"group_id": None}, synchronize_session=False)
            self.session.query(BeneficiaryAssignment).filter(
                BeneficiaryAssignment.beneficiary_id.in_(removed_ids)
            ).delete(synchronize_session=False)

        submitted = self.get_beneficiaries(submitted_ids)
        for beneficiary_id in submitted_ids:
            if beneficiary_id not in submitted:
                raise LookupError(f"beneficiary:{beneficiary_id}")
        volunteer_ids = {
            volunteer_row["id"]
            for row in rows
            for volunteer_row in row.get("volunteers", [])
        }
        known_volunteers = (
            {
                item[0]
                for item in self.session.query(Volunteer.id)
                .filter(Volunteer.id.in_(volunteer_ids))
                .all()
            }
            if volunteer_ids
            else set()
        )
        for row in rows:
            beneficiary_id = row["beneficiary"]
            for volunteer_row in row.get("volunteers", []):
                if volunteer_row["id"] not in known_volunteers:
                    raise LookupError(f"volunteer:{volunteer_row['id']}")
        if submitted_ids:
            self.session.query(BeneficiaryAssignment).filter(
                BeneficiaryAssignment.beneficiary_id.in_(submitted_ids)
            ).delete(synchronize_session=False)
        for row in rows:
            beneficiary_id = row["beneficiary"]
            beneficiary = submitted[beneficiary_id]
            beneficiary.group_id = group.id
            if row.get("current_info") is not None:
                beneficiary.current_info = row["current_info"]
            main_volunteer = row.get("main_volunteer")
            for volunteer_row in row.get("volunteers", []):
                self.session.add(
                    BeneficiaryAssignment(
                        beneficiary_id=beneficiary_id,
                        volunteer_id=volunteer_row["id"],
                        is_main=main_volunteer == volunteer_row["id"],
                        volunteer_info=volunteer_row.get("volunteer_info", ""),
                    )
                )


class BeneficiaryAssignmentRepository(SQLRepository):
    """Repository for BeneficiaryAssignment model database operations."""

    def __init__(self, session: Session):
        self.session = session

    def get_by_id(self, assignment_id: int) -> BeneficiaryAssignment | None:
        """Get assignment by ID."""
        return (
            self.session.query(BeneficiaryAssignment)
            .filter(BeneficiaryAssignment.id == assignment_id)
            .first()
        )

    def get_by_beneficiary_volunteer(
        self, beneficiary_id: int, volunteer_id: int
    ) -> BeneficiaryAssignment | None:
        """Get assignment by beneficiary and volunteer IDs."""
        return (
            self.session.query(BeneficiaryAssignment)
            .filter(
                BeneficiaryAssignment.beneficiary_id == beneficiary_id,
                BeneficiaryAssignment.volunteer_id == volunteer_id,
            )
            .first()
        )

    def get_beneficiary(self, beneficiary_id: int) -> Beneficiary | None:
        return self.session.get(Beneficiary, beneficiary_id)

    def get_volunteer(self, volunteer_id: int) -> Volunteer | None:
        return self.session.get(Volunteer, volunteer_id)

    def group_id_for_beneficiary(self, beneficiary_id: int) -> int | None:
        return (
            self.session.query(Beneficiary.group_id)
            .filter(Beneficiary.id == beneficiary_id)
            .scalar()
        )

    def list_all(self, skip: int = 0, limit: int = 100) -> list[BeneficiaryAssignment]:
        """List all assignments."""
        return (
            self.session.query(BeneficiaryAssignment)
            .order_by(BeneficiaryAssignment.created_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def create(self, **kwargs) -> BeneficiaryAssignment:
        """Create new assignment."""
        assignment = BeneficiaryAssignment(**kwargs)
        self.session.add(assignment)
        return assignment

    def update(
        self, assignment: BeneficiaryAssignment, **kwargs
    ) -> BeneficiaryAssignment:
        """Update assignment."""
        for key, value in kwargs.items():
            if hasattr(assignment, key):
                setattr(assignment, key, value)
        return assignment

    def delete(self, assignment: BeneficiaryAssignment) -> None:
        self.session.delete(assignment)
