ALTER TABLE MeetResults
    ADD COLUMN Incident VARCHAR(20) DEFAULT NULL;

UPDATE MeetResults mr
INNER JOIN RaceResults rr
    ON mr.MeetNumber = rr.MeetNumber
    AND mr.CWANumber = rr.CWANumber
    AND rr.incident IS NOT NULL
SET mr.Incident = rr.Incident;

ALTER TABLE RaceResults
    DROP COLUMN Incident;
