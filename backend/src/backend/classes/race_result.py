'''
Docstring for race_result

TODO: write docstring
'''

from backend.database import fetch_all, fetch_one, execute
from mysql.connector import Error
import math

def _text(value):
    if value is None:
        return ""
    return str(value).strip()

def _get_dog_class():
    """Helper to avoid circular imports."""
    from backend.classes.dog import Dog
    return Dog

class RaceResult:

    def __init__(self, meet_number, cwa_number, program, race_number, box,
                 placement, meet_points, aom_earned, dpc_points, last_edited_by, last_edited_at):
        self.meet_number = meet_number
        self.cwa_number = cwa_number
        self.program = program
        self.race_number = race_number
        self.box = box
        self.placement = placement
        self.meet_points = meet_points
        self.aom_earned = aom_earned
        self.dpc_points = dpc_points
        self.last_edited_by = last_edited_by
        self.last_edited_at = last_edited_at

    @classmethod
    def from_request_data(cls, data):
        """Create a RaceResult instance from request JSON data."""
        return cls(
            meet_number=(data.get("meetNumber") or "").strip(),
            cwa_number=(data.get("cwaNumber") or "").strip(),
            program=(data.get("program") or "").strip(),
            race_number=(data.get("raceNumber") or "").strip(),
            box=_text(data.get("box")),
            placement=_text(data.get("placement")),
            aom_earned=(data.get("aomEarned") or "").strip() or "0.00",
            dpc_points=(data.get("dpcPoints") or "").strip() or "0.00",
            meet_points=(data.get("meetPoints") or "").strip() or "0.00",
            last_edited_by=data.get("lastEditedBy"),
            last_edited_at=data.get("lastEditedAt")
        )
    
    @classmethod
    def from_db_row(cls, row):
        """Create a RaceResult instance from a database row."""
        if not row:
            return None
        placement = row.get("Placement")
        aom_earned = row.get("AOMEarned")
        if str(placement) == "0" and aom_earned and float(aom_earned) > 0:
            placement = "AOM"
        return cls(
            meet_number=row.get("MeetNumber"),
            cwa_number=row.get("CWANumber"),
            program=row.get("Program"),
            race_number=row.get("RaceNumber"),
            box=row.get("Box"),
            placement=placement,
            meet_points=row.get("MeetPoints"),
            aom_earned=aom_earned,
            dpc_points=row.get("DPCPoints"),
            last_edited_by=row.get("LastEditedBy"),
            last_edited_at=row.get("LastEditedAt")
        )

    @classmethod
    def find_by_identifier(cls, meet_number, cwa_number, program, race_number):
        """Find a race result by meet_number, cwa_number, program, and race number."""
        row = fetch_one(
            """
            SELECT MeetNumber, CWANumber, Program, RaceNumber, Box,
                   Placement, MeetPoints, AOMEarned, DPCPoints,
                   LastEditedBy, LastEditedAt
            FROM RaceResults
            WHERE MeetNumber = %s AND CWANumber = %s AND Program = %s AND RaceNumber = %s
            LIMIT 1
            """,
            (meet_number, cwa_number, program, race_number),
        )
        return cls.from_db_row(row)

    @classmethod
    def exists(cls, meet_number, cwa_number, program, race_number):
        """Check if a race result with given ID already exists."""
        existing = fetch_one(
            """
            SELECT MeetNumber, CWANumber, Program, RaceNumber
            FROM RaceResults
            WHERE MeetNumber = %s AND CWANumber = %s AND Program = %s AND RaceNumber = %s
            LIMIT 1
            """,
            (meet_number, cwa_number, program, race_number),
        )
        return existing is not None

    def validate(self):
        """Validate required fields. Returns list of errors (empty if valid)."""
        errors = []
        if not self.meet_number:
            errors.append("Meet number is required")
        if not self.cwa_number:
            errors.append("CWA number is required")
        if not self.program:
            errors.append("Program is required")
        if not self.race_number:
            errors.append("Race number is required")
        if not self.meet_points:
            errors.append("Meet points is required")
        if len(self.meet_number) > 20:
            errors.append("Meet number must be 20 characters or less")
        if len(self.cwa_number) > 10:
            errors.append("CWA number must be 10 characters or less")
        if len(self.program) > 1:
            errors.append("Program must be 1 character")
        if len(self.race_number) > 10:
            errors.append("Race number must be 10 characters or less")
        return errors

    def save(self):
        """Save race result to database. Returns True on success, raises Error on failure."""
        try:
            placement_val = 0 if str(self.placement).upper() == "AOM" else self.placement
            execute(
                """
                INSERT INTO RaceResults (
                    MeetNumber, CWANumber, Program, RaceNumber, Box,
                    Placement, MeetPoints, AOMEarned, DPCPoints,
                    LastEditedBy, LastEditedAt
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    self.meet_number,
                    self.cwa_number,
                    self.program,
                    self.race_number,
                    self.box,
                    placement_val,
                    self.meet_points,
                    self.aom_earned,
                    self.dpc_points,
                    self.last_edited_by,
                    self.last_edited_at,
                ),
            )
            return True
        except Error as e:
            raise e

    def update(self):
        """Update race result in database. Returns True on success, raises Error on failure."""
        try:
            placement_val = 0 if str(self.placement).upper() == "AOM" else self.placement
            execute(
                """
                UPDATE RaceResults
                SET
                    Box = %s,
                    Placement = %s,
                    MeetPoints = %s,
                    AOMEarned = %s,
                    DPCPoints = %s,
                    LastEditedBy = %s,
                    LastEditedAt = %s
                WHERE MeetNumber = %s AND CWANumber = %s AND Program = %s AND RaceNumber = %s
                """,
                (
                    self.box, placement_val, self.meet_points, self.aom_earned, self.dpc_points,
                    self.last_edited_by, self.last_edited_at,
                    self.meet_number, self.cwa_number, self.program , self.race_number
                ),      
            )
            return True
        except Error as e:
            raise e
    
    def delete(self, meet_number, cwa_number, program, race_number):
        """Delete race result from backend.database. Returns True on success, raises Error on failure."""
        try:
            execute(
                """
                DELETE FROM RaceResults
                WHERE MeetNumber = %s AND CWANumber = %s AND Program = %s AND RaceNumber = %s
                """,
                (meet_number, cwa_number, program, race_number),
            )
            return True
        except Error as e:
            raise e
    
    @classmethod
    def list_race_results_for_dog(cls, cwa_number):
        query = """
            SELECT *
            FROM RaceResults
            WHERE CWANumber = %s
        """
        rows = fetch_all(query, (cwa_number,))
        return [cls.from_db_row(row) for row in rows]


    @classmethod
    def delete_all_for_dog(cls, cwa_number):
        query = """
            DELETE FROM RaceResults
            WHERE CWANumber = %s
        """
        execute(query, (cwa_number,))

    def to_session_dict(self):
        """Convert to minimal dictionary for session storage."""
        return {
            "MeetNumber": self.meet_number,
            "CWA_Number": self.cwa_number,
            "Program": self.program,
            "RaceNumber": self.race_number,
        }

    def to_dict(self):
        """Convert to dictionary for JSON responses."""
        placement_val = "AOM" if str(self.placement).upper() == "AOM" or (str(self.placement) == "0" and self.aom_earned and float(self.aom_earned) > 0) else self.placement
        data = {
            "meetNumber": self.meet_number,
            "cwaNumber": self.cwa_number,
            "program": self.program,
            "raceNumber": self.race_number,
            "box": self.box,
            "placement": placement_val,
            "meetPoints": self.meet_points,
            "dpcPoints": self.dpc_points,
            "lastEditedBy": self.last_edited_by,
            "lastEditedAt": self.last_edited_at.isoformat() if self.last_edited_at else None
        }
        return data