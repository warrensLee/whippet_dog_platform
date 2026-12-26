import { useEffect, useMemo, useRef, useState } from "react";
import { DogResults } from "./MeetResultTypes";

type CalculationsSectionProps = {
    title: string
    results: Record<string, DogResults>;
    onChange: (cwaNumber: string, dog: DogResults) => void;
    onDpcLegChange: (cwaNumber: string, checked: boolean) => void;
    onHcLegChange: (cwaNumber: string, checked: boolean) => void;
    setCalculationErrors: (error: boolean) => void
};

export default function CalculationsSection({ title, results, onChange, onDpcLegChange, onHcLegChange, setCalculationErrors }: CalculationsSectionProps) {
    const sorted = Object.keys(results).map((cwa) => { return { cwaNumber: cwa, result: results[cwa] } }).sort((a, b) => {
        if (a.result.meetPlacement !== b.result.meetPlacement) return a.result.meetPlacement - b.result.meetPlacement;
        return b.result.meetPoints - a.result.meetPoints;
    });

    function handleNumericPropChange(cwaNumber: string, dog: DogResults, key: keyof DogResults, value: string) {
        const newValue = (Number.isNaN(Number(value)) || value.endsWith('.') || value.endsWith("0")) ? value : Number(value)
        onChange(cwaNumber, { ...dog, [key]: newValue });
    }

    const [activeCWANumber, setActiveCWANumber] = useState<string | null>(null)
    const activeDogElement = useRef<HTMLTableRowElement | null>(null)
    const placementErrors = useMemo(() => {
        const errors: string[] = []
        const seenDogs: Record<string, string> = {}
        for (const cwaNumber in results) {
            const dog = results[cwaNumber]
            if (seenDogs[dog.meetPlacement] != undefined) {
                errors.push(cwaNumber, seenDogs[dog.meetPlacement])
                continue
            }
            seenDogs[dog.meetPlacement] = cwaNumber
            if (dog.meetPlacement == 0 || !Number.isInteger(Number(dog.meetPlacement))) {
                errors.push(cwaNumber)
                continue
            }
            if (Number(dog.meetPlacement) > Object.keys(results).length || Number(dog.meetPlacement) <= 0) {
                errors.push(cwaNumber)
                continue
            }
        }
        return errors
    }, [results])

    useEffect(() => {
        setCalculationErrors(placementErrors.length > 0)
    }, [placementErrors, setCalculationErrors])
    return (
        <div className="rounded-2xl border border-black/10 bg-[#F8F9FA] p-5 mb-4">
            <h3 className="font-bold text-[#12301D] text-lg mb-4">{title}</h3>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-black/20">
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D]">Place</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D]">Dog</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D] w-20">Meet Pts</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D] w-20">Show Pts</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D] w-16">ARX</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D] w-16">NARX</th>
                            <th className="text-left py-3 px-2 font-semibold text-[#12301D] w-20">DPC Pts</th>
                            <th className="text-center py-3 px-2 font-semibold text-[#12301D] w-16">DPC Leg</th>
                            <th className="text-center py-3 px-2 font-semibold text-[#12301D] w-16">HC Leg</th>
                            <th className="text-center py-3 px-2 font-semibold text-[#12301D] w-16">Incident</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.length === 0 && (
                            <tr>
                                <td colSpan={12} className="py-6 text-center text-gray-400 text-sm">
                                    No results to display yet.
                                </td>
                            </tr>
                        )}
                        {sorted.map((result) => {
                            const dog = result.result
                            const cwaNumber = result.cwaNumber
                            return (
                                <tr key={cwaNumber} className="border-b border-black/5 last:border-0 hover:bg-white/50" ref={activeCWANumber == cwaNumber ? activeDogElement : undefined}>
                                    <td className="py-2 px-2 text-center font-semibold text-[#12301D]">
                                        <input
                                            type="text"
                                            value={dog.meetPlacement || ""}
                                            onChange={(e) => {
                                                onChange(cwaNumber, { ...dog, "meetPlacement": Number(e.target.value) });

                                                requestAnimationFrame(() => {
                                                    if (activeDogElement.current == null) {
                                                        return
                                                    }
                                                    activeDogElement.current.scrollIntoView({
                                                        behavior: "instant",
                                                        block: "center",
                                                    });
                                                })
                                            }}
                                            onFocus={() => setActiveCWANumber(cwaNumber)}
                                            onBlur={() => setActiveCWANumber(null)}
                                            className={`w-[8ch] rounded-lg border bg-white px-2 py-1.5 text-sm text-[#12301D] text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30 ${placementErrors.find((x) => x == cwaNumber) !== undefined ? "border-red-400" : "border-black/10"}`}
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <span className="font-medium text-[#12301D]">{dog.callName}</span>
                                        {dog.callName !== dog.registeredName && (
                                            <span className="block text-xs text-gray-500">{dog.registeredName}</span>
                                        )}
                                        <span className={`inline-block ml-1 text-xs px-1.5 py-0.5 rounded ${dog.entryType === "PUPPY" ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"}`}>
                                            {dog.entryType}
                                        </span>
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.meetPoints}
                                            onChange={(e) => handleNumericPropChange(cwaNumber, dog, "meetPoints", e.target.value)}
                                            className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-[#12301D] text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.showPoints}
                                            onChange={(e) => handleNumericPropChange(cwaNumber, dog, "showPoints", e.target.value)}
                                            className={`w-full rounded-lg border px-2 py-1.5 text-sm text-right outline-none focus:ring-2 ${dog.shown ? "border-black/10 bg-white text-[#12301D] focus:ring-[#2E6B3F]/30" : "border-transparent bg-gray-100 text-gray-400"}`}
                                            disabled={!dog.shown}
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.ARXEarned}
                                            onChange={(e) => handleNumericPropChange(cwaNumber, dog, "ARXEarned", e.target.value)}
                                            className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.NARXEarned}
                                            onChange={(e) => handleNumericPropChange(cwaNumber, dog, "NARXEarned", e.target.value)}
                                            className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.dpcPoints}
                                            onChange={(e) => handleNumericPropChange(cwaNumber, dog, "dpcPoints", e.target.value)}
                                            className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-[#12301D] text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        />
                                    </td>
                                    <td className="py-2 px-2 text-center">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(dog.dpcLeg)}
                                            onChange={(e) => onDpcLegChange(cwaNumber, e.target.checked)}
                                            className="w-4 h-4 accent-[#2E6B3F]"
                                        />
                                    </td>
                                    <td className="py-2 px-2 text-center">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(dog.hcWinner)}
                                            onChange={(e) => onHcLegChange(cwaNumber, e.target.checked)}
                                            className="w-4 h-4 accent-[#2E6B3F]"
                                        />
                                    </td>
                                    <td className="py-2 px-2">
                                        <input
                                            type="text"
                                            value={dog.incident}
                                            onChange={(e) => onChange(cwaNumber, { ...dog, incident: e.target.value })}
                                            className="w-[10ch] rounded-lg border border-black/10 bg-white px-2 py-1.5 text-sm text-[#12301D] text-right outline-none focus:ring-2 focus:ring-[#2E6B3F]/30"
                                        />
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
