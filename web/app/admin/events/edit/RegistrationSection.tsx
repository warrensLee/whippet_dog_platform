import { useEffect, useMemo } from "react";
import { DogResults, Program, ShowPlace } from "./MeetResultTypes";

type RegistrationSectionProps = {
    results: Record<string, DogResults>;
    programs: Program[]
    onChange: (dog: Record<string, DogResults>) => void;
    onRemoveDog?: (cwaNumber: string) => void;
    setHasErrors?: (hasErrors: boolean) => void;
};



export default function RegistrationSection({ results, programs, onChange, onRemoveDog, setHasErrors }: RegistrationSectionProps) {
    function handleRemoveClick(cwaNumber: string) {
        if (onRemoveDog) {
            onRemoveDog(cwaNumber);
        }
    }

    const dogsInRaces = useMemo(() => {
        const dogsInRaces = new Set();
        for (const program of programs) {
            for (const race of program) {
                for (const result of race) {
                    dogsInRaces.add(result.cwaNumber)
                }
            }
        }
        return dogsInRaces;
    }, [programs])

    function isValidAverage(value: unknown): boolean {
        if (value === "" || value === null || value === undefined || value === "0") return true;
        const str = String(value).trim();
        if (str === "") return true;
        return !isNaN(Number(str)) && isFinite(Number(str));
    }

    function getShowPlacementOptions(): ShowPlace[] {
        const count = Math.min(Object.values(results).filter((r) => r.shown).length, 4)
        const opts: ShowPlace[] = [];
        for (let i = 1; i <= count; i++) opts.push(i as ShowPlace);
        opts.push("AOM1");
        opts.push("AOM2");
        opts.push("AOM3");
        opts.push("N/A");
        return opts;
    }

    function handlePropertyChange(cwaNumber: string, dog: DogResults, key: keyof DogResults, value: DogResults[keyof DogResults]) {
        const updatedDogs = { ...results }
        if (key === "showPlace" && (value === "" || value === "0")) {
            updatedDogs[cwaNumber] = { ...dog, showPlace: value as ShowPlace, showPoints: 0 }
        } else if (key === "shown" && value === false) {
            updatedDogs[cwaNumber] = { ...dog, shown: false, showPoints: 0, showPlace: "N/A" };
        } else if (key === "shown" && value === true) {
            updatedDogs[cwaNumber] = { ...dog, shown: true, showPoints: 0, showPlace: "N/A" };
        } else {
            updatedDogs[cwaNumber] = { ...dog, [key]: value }
        }
        onChange(updatedDogs)
    }

    useEffect(() => {
        if (!setHasErrors) return;
        const hasErrors = Object.values(results).some(dog => !isValidAverage(dog.average));
        setHasErrors(hasErrors);
    }, [results, setHasErrors]);

    return (
        <div className="rounded-2xl border border-black/10 bg-[#F8F9FA] p-5 mb-4">
            <h3 className="font-bold text-[#12301D] text-lg mb-4">Registration &amp; Show Results</h3>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-black/20">
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D]">Dog</th>
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D] w-20">CWA</th>
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D] w-24">Grade</th>
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D] w-20">Average</th>
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D] w-28">Entry Type</th>
                            <th className="text-center py-3 px-3 font-semibold text-[#12301D] w-16">Shown</th>
                            <th className="text-left py-3 px-3 font-semibold text-[#12301D] w-20">Show Place</th>
                            <th className="text-center py-3 px-3 font-semibold text-[#12301D] w-16"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.keys(results).length === 0 && (
                            <tr>
                                <td colSpan={8} className="py-6 text-center text-gray-400 text-sm">
                                    No dogs registered for this meet yet.
                                </td>
                            </tr>
                        )}
                        {Object.keys(results).map((cwaNumber) => {
                            const dog = results[cwaNumber]
                            return (
                                <tr key={cwaNumber} className="border-b border-black/5 last:border-0 hover:bg-white/50">
                                    <td className="py-3 px-3">
                                        <span className="font-medium text-[#12301D]">{dog.callName}</span>
                                        {dog.callName !== dog.registeredName && (
                                            <span className="block text-xs text-gray-500">{dog.registeredName}</span>
                                        )}
                                    </td>
                                    <td className="py-3 px-3 text-xs text-gray-600 font-mono">{cwaNumber}</td>
                                    <td className="py-3 px-3">
                                        <select
                                            value={dog.grade}
                                            onChange={(e) => handlePropertyChange(cwaNumber, dog, "grade", e.target.value)}
                                            className="w-full rounded-lg border border-black/10 bg-white px-1 py-1.5 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        >
                                            <option value="A">A</option>
                                            <option value="B">B</option>
                                            <option value="C">C</option>
                                            <option value="D">D</option>
                                            <option value="FTE">FTE</option>
                                        </select>
                                    </td>
                                    <td className="py-3 px-3">
                                        <input
                                            value={dog.average}
                                            onChange={(e) => {
                                                const newValue = (Number.isNaN(Number(e.target.value)) || e.target.value.endsWith('.') || e.target.value.endsWith("0")) ? e.target.value : Number(e.target.value)
                                                handlePropertyChange(cwaNumber, dog, "average", newValue)
                                            }
                                            }
                                            className={`w-full rounded-lg px-2 py-1.5 text-sm text-[#12301D] text-right outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${isValidAverage(dog.average) ? "border border-black/10 bg-white focus:ring-2 focus:ring-[#2E6B3F]/30" : "border border-red-400 bg-red-50"}`}
                                        />
                                    </td>
                                    <td className="py-3 px-3">
                                        <select
                                            value={dog.entryType}
                                            onChange={(e) => handlePropertyChange(cwaNumber, dog, "entryType", e.target.value as "REG" | "PUPPY")}
                                            className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        >
                                            <option value="PUPPY">PUPPY</option>
                                            <option value="REG">REG</option>
                                        </select>
                                    </td>
                                    <td className="py-3 px-3 text-center">
                                        <input
                                            type="checkbox"
                                            checked={dog.shown}
                                            onChange={(e) => handlePropertyChange(cwaNumber, dog, "shown", e.target.checked)}
                                            className="w-4 h-4 accent-[#2E6B3F]"
                                        />
                                    </td>
                                    <td className="py-3 px-1">
                                        <select
                                            value={dog.shown ? dog.showPlace : "N/A"}
                                            disabled={!dog.shown}
                                            onChange={(e) => handlePropertyChange(cwaNumber, dog, "showPlace", e.target.value)}
                                            className={"w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm text-[#12301D] outline-none focus:ring-2 focus:ring-[#2E6B3F]/30 " + (dog.shown ? "bg-white" : "bg-gray-100")}
                                        >
                                            {getShowPlacementOptions().map((s) => <option key={s} value={s}>{s}</option>)}
                                            {!dog.shown && <option key="N/A" value="N/A"></option>}
                                        </select>
                                    </td>
                                    <td className="py-3 px-3 text-center">
                                        {onRemoveDog && (
                                            <button
                                                onClick={() => handleRemoveClick(cwaNumber)} disabled={dogsInRaces.has(cwaNumber)}
                                                className="text-red-500 hover:text-red-700 text-sm font-bold transition disabled:text-gray-200"
                                            >
                                                ×
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
