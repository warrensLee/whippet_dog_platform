import { DogResults, Program } from "./MeetResultTypes";
import RaceSection from "./RaceSection";
import { useState } from "react";

type ProgramSectionProps = {
    programName: string;
    value: Program,
    results: Record<string, DogResults>;
    onChangeProgram: (program: Program) => void;
    onRemoveProgram: () => void;
    onMoveProgram: (direction: "up" | "down") => void;
    canMoveUp: boolean,
    canMoveDown: boolean
};

export default function ProgramSection({
    programName,
    value,
    results,
    canMoveUp,
    canMoveDown,
    onRemoveProgram,
    onChangeProgram,
    onMoveProgram,
}: ProgramSectionProps) {
    const [collapsed, setCollapsed] = useState(false);
    const title = `Program ${programName}`;

    return (
        <div className="rounded-2xl border border-black/10 bg-[#F8F9FA] p-5 mb-4">
            <div className="flex items-center justify-between mb-4">
                <h3
                    className="font-bold text-[#12301D] text-lg cursor-pointer select-none hover:text-[#2E6B3F]"
                    onClick={() => setCollapsed(!collapsed)}
                >
                    {title} {collapsed ? "▸" : "▾"}
                </h3>
                <div className="flex gap-2 items-center">
                    <button
                        onClick={() => onMoveProgram("up")}
                        disabled={!canMoveUp}
                        className="rounded-full w-7 h-7 flex items-center justify-center bg-gray-200 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move program up"
                    >
                        ↑
                    </button>
                    <button
                        onClick={() => onMoveProgram("down")}
                        disabled={!canMoveDown}
                        className="rounded-full w-7 h-7 flex items-center justify-center bg-gray-200 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move program down"
                    >
                        ↓
                    </button>
                    <button
                        onClick={() => onRemoveProgram()}
                        className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-700"
                    >
                        Delete Program
                    </button>

                </div>
            </div>

            {!collapsed && (
                <>
                    {value.length === 0 && (
                        <p className="text-center text-gray-400 text-sm py-6">
                            No races in {title.toLowerCase()} yet. Click &quot;+ Add Race&quot; to start.
                        </p>
                    )}

                    {value.map((race, idx) => {

                        return (
                            <RaceSection
                                key={`${programName}-${idx}`}
                                raceNumber={String(idx + 1)}
                                results={results}
                                onRemoveRace={() => {
                                    onChangeProgram(value.toSpliced(idx, 1));
                                }}
                                onMoveRace={(direction) => {
                                    const updatedValue = [...value];
                                    const tmp = value[idx];
                                    if (direction == "up") {
                                        updatedValue[idx] = updatedValue[idx - 1];
                                        updatedValue[idx - 1] = tmp;
                                    } else if (direction == "down") {
                                        updatedValue[idx] = updatedValue[idx + 1];
                                        updatedValue[idx + 1] = tmp;
                                    }
                                    onChangeProgram(updatedValue)
                                }}
                                raceResults={race}
                                onChangeRace={(race) => {
                                    onChangeProgram(value.toSpliced(idx, 1, race));
                                }}
                                canMoveDown={idx < value.length - 1}
                                canMoveUp={idx > 0} />
                        );
                    })}
                    <button
                        onClick={() => onChangeProgram([...value, []])}
                        className="w-full rounded-full bg-[#2E6B3F] px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-[#255733]"
                    >
                        + Add Race
                    </button>
                </>

            )}
        </div>
    );
}
