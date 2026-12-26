import { useState, useEffect } from "react";
import {
    MeetResult,
    DogResults,
    Grade,
    Program,
    EntryType,
    calculateAom
} from "./MeetResultTypes";
import RegistrationSection from "./RegistrationSection";
import ProgramSection from "./ProgramSection";
import CalculationsSection from "./CalculationsSection";
import DogSearchDialog, { SearchDogResult } from "./DogSearchDialog";


export default function MeetResultEditor({
    value,
    onChange,
    setResultsValid,
}: {
    value: MeetResult;
    onChange: (results: MeetResult) => void;
    setResultsValid?: (valid: boolean) => void;
}) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [adultCalculationError, setAdultCalculationError] = useState(false)
    const [puppyCalculationError, setPuppyCalculationError] = useState(false)
    const [registrationErrors, setRegistrationErrors] = useState(false)



    useEffect(() => {
        if (setResultsValid) {
            setResultsValid(!adultCalculationError && !puppyCalculationError && !registrationErrors);
        }
    }, [value, setResultsValid, adultCalculationError, puppyCalculationError, registrationErrors]);

    function handleAddDog(dog: SearchDogResult) {
        const exists = value.dogs[dog.cwaNumber] != undefined
        if (exists) {
            setError("This dog is already in the results");
            return;
        }

        const newDog: DogResults = {
            incident: undefined,
            shown: false,
            callName: dog.callName,
            grade: dog.grade as Grade,
            average: 0,
            registeredName: dog.registeredName,
            showPoints: 0,
            entryType: "REG",
            showPlace: "N/A",
            dpcPoints: 0,
            NARXEarned: 0,
            ARXEarned: 0,
            hcWinner: false,
            meetPlacement: 0,
            meetPoints: 1,
            AOMEarned: 0,
            dpcLeg: false,
            birthdate: "",
        };
        const updatedDogs = { ...value.dogs }
        const cwaNumber = dog.cwaNumber
        updatedDogs[cwaNumber] = newDog
        onChange({ programs: value.programs, dogs: updatedDogs });
    }

    function getDogsWithEntryType(type: EntryType): Record<string, DogResults> {
        const newRecord: Record<string, DogResults> = {}
        for (const dog in value.dogs) {
            if (value.dogs[dog].entryType === type) {
                newRecord[dog] = value.dogs[dog]
            }
        }
        return newRecord
    }

    function handleDogChange(dog: Record<string, DogResults>) {
        onChange({ dogs: dog, programs: value.programs })
    }

    function handleChangeDog(cwaNum: string, dog: DogResults) {
        const updatedDogs = { ...value.dogs }
        updatedDogs[cwaNum] = dog
        onChange({ dogs: updatedDogs, programs: value.programs })
    }

    function handleHcLegChange(cwaNumber: string, checked: boolean) {
        const updatedDogs = { ...value.dogs }
        for (const x in updatedDogs) {
            if (x == cwaNumber) {
                updatedDogs[x] = { ...updatedDogs[x], hcWinner: checked }
            } else {
                updatedDogs[x] = { ...updatedDogs[x], hcWinner: false }
            }

        }
        onChange({ programs: value.programs, dogs: updatedDogs })
    }

    function handleDpcLegChange(cwaNumber: string, checked: boolean) {
        const updatedDogs = { ...value.dogs }
        for (const x in updatedDogs) {
            if (x == cwaNumber) {
                updatedDogs[x] = { ...updatedDogs[x], dpcLeg: checked }
            } else {
                updatedDogs[x] = { ...updatedDogs[x], dpcLeg: false }
            }

        }
        onChange({ programs: value.programs, dogs: updatedDogs })
    }

    function handleRemoveDog(cwaNumber: string) {
        const updatedDogs = { ...value.dogs }
        delete updatedDogs[cwaNumber]
        onChange({ programs: value.programs, dogs: updatedDogs });
    }
    function handleAddProgram() {
        onChange({ dogs: value.dogs, programs: [...value.programs, []] })
    }


    return (
        <div className="overflow-hidden rounded-2xl border border-black/10 bg-[#F8F9FA]">
            <RegistrationSection results={value.dogs} programs={value.programs} onChange={handleDogChange} onRemoveDog={handleRemoveDog} setHasErrors={setRegistrationErrors} />

            <div className="p-4">
                <button
                    onClick={() => {
                        setSearchOpen(true);
                    }}
                    className="rounded-full bg-[#2E6B3F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#255733] w-full"
                >
                    + Add Dogs to Meet
                </button>
            </div>

            <div className="px-5 pt-2">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-[#12301D] text-lg">Programs</h3>

                </div>
            </div>

            {value.programs.length === 0 && (
                <p className="text-center text-gray-400 text-sm py-6 px-5">
                    No programs defined.
                </p>
            )}

            {value.programs.map((program, idx) => (
                <ProgramSection
                    key={idx}
                    value={program}
                    programName={String(idx + 1)}
                    results={value.dogs}
                    onRemoveProgram={() => {
                        onChange({ programs: value.programs.toSpliced(idx, 1), dogs: value.dogs })
                    }}
                    onMoveProgram={(direction: "up" | "down") => {
                        const updatedPrograms = [...value.programs]
                        const tmp = value.programs[idx]
                        if (direction == "up") {
                            updatedPrograms[idx] = value.programs[idx - 1];
                            updatedPrograms[idx - 1] = tmp;
                        } else {
                            updatedPrograms[idx] = value.programs[idx + 1];
                            updatedPrograms[idx + 1] = tmp;
                        }
                        onChange({ dogs: value.dogs, programs: updatedPrograms })
                    }}
                    onChangeProgram={(program: Program) => {
                        const updatedPrograms = [...value.programs]
                        updatedPrograms[idx] = program
                        onChange(calculateAom({ programs: updatedPrograms, dogs: value.dogs }))
                    }}
                    canMoveUp={idx != 0} canMoveDown={idx < value.programs.length - 1} />
            ))}
            <button
                onClick={handleAddProgram}
                className="w-full rounded-full bg-[#2E6B3F] px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-[#255733]"
            >
                + Add Program
            </button>
            <CalculationsSection title="Final Results" results={getDogsWithEntryType("REG")} onChange={handleChangeDog} onDpcLegChange={handleDpcLegChange} onHcLegChange={handleHcLegChange} setCalculationErrors={setAdultCalculationError} />
            <CalculationsSection title="Puppy Results" results={getDogsWithEntryType("PUPPY")} onChange={handleChangeDog} onDpcLegChange={handleDpcLegChange} onHcLegChange={handleHcLegChange} setCalculationErrors={setPuppyCalculationError} />

            {/* Dog Search Dialog */}
            <DogSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} onAddDog={handleAddDog} dogsInMeet={Object.keys(value.dogs)} />

            {error && (
                <div className="m-4 rounded-lg bg-red-50 px-4 py-3 text-red-700 text-sm">
                    {error}
                </div>
            )}
        </div>
    );
}
