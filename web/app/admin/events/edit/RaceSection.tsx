import { DogResults, Race, RaceResult } from "./MeetResultTypes";
import { useState, useMemo, useRef } from "react";
type RaceSectionProps = {
    raceNumber: string;
    raceResults: Race;
    results: Record<string, DogResults>;
    onChangeRace: (race: Race) => void;
    onRemoveRace: (raceNumber: string) => void;
    onMoveRace: (direction: "up" | "down") => void;
    canMoveDown: boolean
    canMoveUp: boolean
};

export default function RaceSection({
    raceNumber,
    raceResults,
    results,
    onChangeRace,
    onRemoveRace,
    onMoveRace,
    canMoveDown,
    canMoveUp
}: RaceSectionProps) {
    const [showAddDog, setShowAddDog] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const searchInputRef = useRef<HTMLInputElement>(null);

    const inRaceCwaNumbers = useMemo(() => new Set(raceResults.map(d => d.cwaNumber)), [raceResults]);
    const availableDogs = useMemo(() => Object.keys(results).filter(d => !inRaceCwaNumbers.has(d)), [results, inRaceCwaNumbers]);

    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return availableDogs;
        const q = searchQuery.toLowerCase();
        return availableDogs.filter(dog =>
            results[dog].callName.toLowerCase().includes(q) ||
            results[dog].registeredName.toLowerCase().includes(q) ||
            dog.includes(q)
        );
    }, [searchQuery, availableDogs, results]);

    function onRaceDogChange(result: RaceResult) {
        onChangeRace([...raceResults.filter((r) => result.cwaNumber != r.cwaNumber), result])
    }
    const sortedResults = useMemo(() =>
        [...raceResults].sort((da, db) => {
            return (da.placement == "AOM" ? Infinity : da.placement) - (db.placement == "AOM" ? Infinity : db.placement)
        })
        , [raceResults])



    function handlePlacementChange(result: RaceResult, value: number | "AOM") {
        onRaceDogChange({ ...result, placement: value });
    }

    function getPlacementOptions(): (number | "AOM")[] {
        const count = raceResults.length;
        const opts: (number | "AOM")[] = [];
        for (let i = 1; i <= count; i++) opts.push(i);
        opts.push("AOM")
        return opts;
    }

    function handleBoxChange(result: RaceResult, value: number | undefined) {
        onRaceDogChange({ ...result, box: value });
    }

    function handleIncidentChange(result: RaceResult, value: string | undefined) {
        onRaceDogChange({ ...result, incident: value });
    }

    function handleSelectDog(cwaNumber: string) {
        const highestPlacement = Math.max(...raceResults.map((r) => (r.placement == "AOM") ? 0 : r.placement), 0)
        onChangeRace([...raceResults, {
            cwaNumber: cwaNumber,
            box: undefined,
            placement: highestPlacement + 1,
            incident: undefined
        }])
        setSearchQuery("");
    }

    return (
        <div className="rounded-xl border border-black/10 bg-white p-4 mb-3">
            <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-[#12301D] text-base">Race {raceNumber}</h4>
                <div className="flex gap-2 items-center">
                    <button
                        onClick={() => onMoveRace("up")}
                        disabled={!canMoveUp}
                        className="rounded-full w-7 h-7 flex items-center justify-center bg-gray-200 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move race up"
                    >
                        ↑
                    </button>
                    <button
                        onClick={() => onMoveRace("down")}
                        disabled={!canMoveDown}
                        className="rounded-full w-7 h-7 flex items-center justify-center bg-gray-200 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move race down"
                    >
                        ↓
                    </button>
                    <button
                        onClick={() => onRemoveRace(raceNumber)}
                        className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-700"
                    >
                        Delete Race
                    </button>
                    <button
                        onClick={() => {
                            setShowAddDog(!showAddDog);
                            setSearchQuery("");
                            if (!showAddDog) {
                                setTimeout(() => searchInputRef.current?.focus(), 0);
                            }
                        }}
                        className="rounded-full bg-[#2E6B3F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#255733]"
                    >
                        {showAddDog ? "Cancel" : "+ Add Dog"}
                    </button>
                </div>
            </div>

            {showAddDog && (
                <div className="mb-3 relative">
                    <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                        }}
                        onKeyDown={(e) => {
                            if (e.key == "Enter") {
                                e.preventDefault()
                                if (searchResults.length > 0)
                                    handleSelectDog(searchResults[0])
                            }
                        }}
                        placeholder="Search by call name, registered name, or CWA number. Enter quick adds the first result"
                        className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                    />
                    {searchQuery && searchResults.length > 0 && (
                        <ul className="absolute z-10 mt-1 w-full rounded-lg border border-black/10 bg-white shadow-lg max-h-60 overflow-y-auto">
                            {searchResults.map((cwaNumber, idx) => (
                                <li
                                    key={cwaNumber}
                                    onClick={() => handleSelectDog(cwaNumber)}
                                    className={`px-3 py-2 text-sm cursor-pointer transition bg-gray-10 hover:bg-gray-200` + (idx == 0 ? "border-black border-2" : "")}
                                >
                                    <div className="font-medium text-[#12301D]">
                                        {results[cwaNumber].callName}
                                        {results[cwaNumber].callName !== results[cwaNumber].registeredName && (
                                            <span className="text-gray-500 ml-1">({results[cwaNumber].registeredName})</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500">CWA: {cwaNumber}</div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {availableDogs.length === 0 && !searchQuery && (
                        <p className="mt-2 text-xs text-gray-400">All dogs already in this race</p>
                    )}
                    {searchQuery && searchResults.length === 0 && (
                        <p className="mt-2 text-xs text-gray-400">No dogs found</p>
                    )}
                    <button
                        onClick={() => {
                            setShowAddDog(false);
                            setSearchQuery("");
                        }}
                        className="mt-2 rounded-full bg-[#2E6B3F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#255733]"
                    >
                        Close
                    </button>
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-black/10">
                            <th className="text-left py-2 px-2 font-medium text-[#12301D]">Dog</th>
                            <th className="text-left py-2 px-2 font-medium text-[#12301D] w-20">CWA</th>
                            <th className="text-left py-2 px-2 font-medium text-[#12301D] w-16">Box</th>
                            <th className="text-left py-2 px-2 font-medium text-[#12301D] w-20">Place</th>
                            <th className="text-left py-2 px-2 font-medium text-[#12301D]">Incident</th>
                            <th className="text-left py-2 px-2 font-medium text-[#12301D] w-8"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {raceResults.length === 0 && !showAddDog && (
                            <tr>
                                <td colSpan={6} className="py-4 text-center text-gray-400 text-sm">
                                    No dogs in this race yet
                                </td>
                            </tr>
                        )}
                        {sortedResults.map(dog => (
                            <tr key={dog.cwaNumber} className="border-b border-black/5 last:border-0 hover:bg-gray-50">
                                <td className="py-2 px-2">
                                    <span className="font-medium text-[#12301D]">{results[dog.cwaNumber].callName}</span>
                                    {results[dog.cwaNumber].callName !== results[dog.cwaNumber].registeredName && (
                                        <span className="block text-xs text-gray-500">{results[dog.cwaNumber].registeredName}</span>
                                    )}
                                </td>
                                <td className="py-2 px-2 text-xs text-gray-600">{dog.cwaNumber}</td>
                                <td className="py-2 px-2">
                                    <input
                                        type="number"
                                        min="1"
                                        value={dog.box || ""}
                                        onChange={(e) => handleBoxChange(dog, e.target.value == "" ? undefined : Number(e.target.value))}
                                        className="w-14 rounded border border-black/10 px-2 py-1 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                    />
                                </td>
                                <td className="py-2 px-2">
                                    <select
                                        value={dog.placement}
                                        onChange={(e) => handlePlacementChange(dog, (e.target.value == "AOM") ? "AOM" : Number(e.target.value))}
                                        className="w-full rounded border border-black/10 px-2 py-1 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                    >
                                        {getPlacementOptions().map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2 px-2">
                                    <input
                                        value={dog.incident}
                                        onChange={(e) => handleIncidentChange(dog, e.target.value)}
                                        className="w-full rounded border border-black/10 px-2 py-1 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                    />
                                </td>
                                <td className="py-2 px-2">
                                    <button
                                        onClick={() => onChangeRace(raceResults.filter((r) => r.cwaNumber != dog.cwaNumber))}
                                        className="text-red-500 hover:text-red-700 text-sm"
                                    >
                                        ×
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
