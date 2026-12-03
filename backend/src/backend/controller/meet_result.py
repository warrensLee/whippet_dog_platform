from backend.database import get_conn
from backend import database
from backend.classes import race_result
from typing import cast
from flask import Blueprint, jsonify, request
from mysql.connector import Error
from datetime import datetime, timezone
from backend.classes.meet_result import MeetResult
from backend.classes.dog import Dog
from backend.classes.dog_title import DogTitle
from backend.classes.user_role import UserRole
from backend.classes.race_result import RaceResult
from backend.classes.meet import Meet
from backend.utils.auth_helpers import current_editor_id, current_role, require_scope
from backend.utils.error_handler import handle_error
from backend.database import fetch_one, fetch_all, execute

meet_result_bp = Blueprint("meet_result", __name__, url_prefix="/api/meet_result")

def _is_judge_or_secretary(meet_number: str) -> bool:
    meet = Meet.find_by_identifier(meet_number)
    if not meet:
        return False
    pid = current_editor_id()
    if not pid:
        return False
    return meet.judge == pid or meet.race_secretary == pid

def _get_race_entries(meet_number: str, program: str, race_number: str):
    rows = fetch_all(
        """
        SELECT
            rr.CWANumber AS CWANumber,
            rr.Placement AS Placement,
            rr.MeetPoints AS MeetPoints,
            rr.AOMEarned AS AOMEarned,
            rr.DPCPoints AS DPCPoints,
            rr.Box AS Box,
            rr.Incident AS Incident,
            d.CallName AS CallName,
            d.RegisteredName AS RegisteredName
        FROM RaceResults rr
        LEFT JOIN Dog d ON d.CWANumber = rr.CWANumber
        WHERE rr.MeetNumber = %s
          AND rr.Program = %s
          AND rr.RaceNumber = %s
        ORDER BY
            CASE
                WHEN rr.Placement IS NULL THEN 9999
                ELSE rr.Placement
            END,
            d.RegisteredName,
            d.CallName
        """,
        (meet_number, program, race_number),
    ) or []

    return rows


@meet_result_bp.get("/edit_result_view/<meet_number>")
def edit_result_view(meet_number):
    try:
        combined_rows = fetch_all(
            """
            SELECT 
                rr.Program,
                rr.RaceNumber,
                rr.Box,
                rr.Placement,
                rr.Incident,
                mr.CWANumber,
                mr.EntryType,
                mr.ARXEarned,
                mr.NARXEarned,
                mr.DPCPoints as meetDPC,
                mr.HCLegEarned,
                mr.Shown,
                mr.ShowPoints,
                mr.ShowPlacement,
                mr.Grade,
                mr.Average,
                mr.MeetPlacement,
                mr.MeetPoints,
                mr.AOMEarned,
                mr.DPCLeg,
                dd.RegisteredName,
                 dd.CallName,
                 dd.Birthdate,
                 dd.ARXPoints,
                 dd.NARXPoints,
                 dd.DPCPoints AS dogDPC
            FROM MeetResults mr
            LEFT JOIN Dog dd
                ON dd.CWANumber = mr.CWANumber
            LEFT JOIN RaceResults rr
                ON rr.CWANumber = mr.CWANumber 
                AND rr.MeetNumber = mr.MeetNumber
            WHERE mr.MeetNumber = %s
            ORDER BY rr.Program ASC, rr.RaceNumber ASC
            """,
            (meet_number,),
        ) or []

        if not combined_rows:
            return jsonify({"ok": True, "data": {"dogs": {}, "programs": []}}), 200

        dog_data = {}
        race_data = []
        for row in combined_rows:
            cwa_number = row.get("CWANumber")
            
            if cwa_number not in dog_data:
                dog_data[cwa_number] = {
                    "registeredName": row.get("RegisteredName") or "",
                    "callName": row.get("CallName") or "",
                    "shown": bool(row.get("Shown") == "1"),
                    "showPoints":float(row.get("ShowPoints") or 0),
                    "showPlace": row.get("ShowPlacement") or "N/A",
                    "grade": row.get("Grade") or "",
                    "average": float(row.get("Average") or 0),
                    "dpcPoints": int(row.get("meetDPC") or 0),
                    "NARXEarned": float(row.get("NARXEarned") or 0),
                    "ARXEarned": float(row.get("ARXEarned") or 0),
                    "hcWinner": bool(row.get("HCLegEarned") == "1"),
                    "entryType": row.get("EntryType") or "",
                    "meetPlacement": int(row.get("MeetPlacement") or 0),
                    "meetPoints": float(row.get("MeetPoints") or 0),
                    "dpcLeg": row.get("DPCLeg") == "1",
                    "aomEarned": float(row.get("AOMEarned") or 0) if row.get("AOMEarned") is not None else 0,
                    "birthdate": row.get("Birthdate") or "",
                }
            
            # Skip rows where the dog has no race (rr fields are NULL from LEFT JOIN)
            program = row.get("Program")
            race = row.get("RaceNumber")
            if not program or not race:
                continue
        
            race = int(race)
            program = int(program)

            if len(race_data) < int(race):
                race_data.append([])

            if len(race_data[program-1]) < race:
                race_data[program-1].append([])
            
            race_data[program-1][race-1].append({
                "cwaNumber": cwa_number or "",
                "box": row.get("Box") or None,
                "placement": row.get("Placement") if row.get("Placement") != 0 else "AOM",
                "incident": row.get("Incident") or ""
            })
        

        return jsonify({"ok": True, "data": { "dogs": dog_data, "programs": race_data} }), 200

    except Error as e:
        return handle_error(e, "Database error")


@meet_result_bp.post("/edit_result_view/<meet_number>")
@require_scope("edit_meet_scope", "edit meet results")
def bulk_update_edit_result_view(meet_number):
    if cast(UserRole,current_role()).edit_meet_scope == UserRole.SELF and not _is_judge_or_secretary(meet_number):
        return jsonify({"ok": False, "error": "You can only edit meet results for meets where you are a judge or race secretary"}), 403

    data = request.get_json(silent=True) or {}
    dogs = data.get("dogs", {})
    programs = data.get("programs",[]) 
    editor_id = current_editor_id()
    now = datetime.now(timezone.utc)

    try:
        cwa_numbers = [entry for entry in dogs.keys() if entry]

        all_in_meet = fetch_all(
            "SELECT DISTINCT CWANumber FROM MeetResults WHERE MeetNumber = %s",
            (meet_number,),
        ) or []
        all_in_meet_set = {x for x in [row["CWANumber"] for row in all_in_meet] + [n for n in cwa_numbers]}


        execute("DELETE FROM RaceResults WHERE MeetNumber = %s", (meet_number,))
        execute("DELETE FROM MeetResults WHERE MeetNumber = %s", (meet_number,))

        for programIdx in range(len(programs)):
            program = programs[programIdx]
            for raceIdx in range(len(program)):
                race = program[raceIdx]
                for raceEntry in race:
                    result = RaceResult(meet_number,raceEntry["cwaNumber"],programIdx+1,raceIdx+1,raceEntry["box"] if "box" in raceEntry else None,raceEntry["placement"],0,0,0,raceEntry["incident"] if "incident" in raceEntry else None,editor_id,now)
                    result.save()
        for cwaNumber, dog in dogs.items():
            new_result = MeetResult(meet_number, cwaNumber, dog["average"], dog["grade"], dog["meetPlacement"], 0, 0, dog["meetPoints"], dog["ARXEarned"], dog["NARXEarned"], dog["shown"], dog["showPlace"] if "showPlace" in dog and dog["showPlace"] != "N/A" else None, dog["showPoints"], dog["dpcLeg"], 0, 1 if dog["hcWinner"] else 0, dog["AOMEarned"] if "AOMEarned" in dog else 0, dog["dpcPoints"], dog["entryType"], editor_id, now)
            new_result.save()

        for cwa in all_in_meet_set:
            dog = Dog.find_by_identifier(cwa)
            if dog:
                dog.update_from_meet_results()
                DogTitle.sync_titles_for_dog(dog, None, None)


        return jsonify({"ok": True}), 200

    except Error as e:
        return handle_error(e, "Database error")


@meet_result_bp.get("/final_by_meet/<meet_number>")
def list_final_meet_results_for_meet(meet_number):
    try:
        rows = MeetResult.list_final_results_for_meet(meet_number)

        data = []

        for index, row in enumerate(rows, 1):
            data.append({
                "cwaNumber": row.get("CWANumber"),
                "meetPlacement": row.get("MeetPlacement"),
                "grade": row.get("Grade"),
                "callName": row.get("CallName"),
                "registeredName": row.get("RegisteredName"),
                "entryType": row.get("EntryType"),
                "meetPoints": float(row.get("MeetPoints") or 0),
                "arxEarned": float(row.get("ARXEarned") or 0),
                "narxEarned": float(row.get("NARXEarned") or 0),
                "incident": row.get("Incident"),
                "hcScore": float(row.get("HCScore") or 0),
                "matchPoints": float(row.get("MatchPoints") or 0),
                "dpcPoints": float(row.get("DPCPoints") or 0),
                "shown": row.get("Shown") == "1",
                "showPlacement": row.get("ShowPlacement"),
                "showPoints": float(row.get("ShowPoints") or 0),
                "HCLegEarned": bool(row.get("HCLegEarned") == "1")
            })

        return jsonify({"ok": True, "data": data}), 200
    except Error as e:
        return handle_error(e, "Database error")


@meet_result_bp.get("/by_race/<meet_number>/<program>/<race_number>")
def get_race_entries(meet_number, program, race_number):
    try:
        rows = _get_race_entries(meet_number, program, race_number)

        if not rows:
            return jsonify({"ok": False, "error": "Race does not exist or has no entries"}), 404

        entries = []
        for row in rows:
            dog_name = row.get("CallName") or row.get("RegisteredName") or row.get("CWANumber")

            entries.append({
                "cwaNumber": row.get("CWANumber"),
                "dogName": dog_name,
                "registeredName": row.get("RegisteredName"),
                "callName": row.get("CallName"),
                "placement": row.get("Placement"),
                "meetPoints": row.get("MeetPoints"),
                "aomEarned": row.get("AOMEarned"),
                "dpcPoints": row.get("DPCPoints"),
                "box": row.get("Box"),
                "incident": row.get("Incident"),
            })

        return jsonify({
            "ok": True,
            "data": {
                "meetNumber": meet_number,
                "program": program,
                "raceNumber": race_number,
                "entries": entries,
            }
        }), 200

    except Error as e:
        return handle_error(e, "Database error")
    except Exception as e:
        return handle_error(e, "Server error")