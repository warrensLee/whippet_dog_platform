export type RaceResult = {
    cwaNumber: string,
    box: number | undefined,
    placement: number | "AOM",

}
export type Race = RaceResult[]

export type Program = Race[]

export type ShowPlace = 1 | 2 | 3 | 4 | "AOM1" | "AOM2" | "AOM3" | "N/A";

export type Grade = "A" | "B" | "C" | "D" | "F" | "FTE"

export type EntryType = "REG" | "PUPPY"
export type DogResults = {
    incident: string | undefined
    registeredName: string
    callName: string
    shown: boolean;
    showPoints: number;
    showPlace: ShowPlace
    grade: Grade,
    average: number;
    dpcPoints: number;
    ARXEarned: number;
    NARXEarned: number;
    hcWinner: boolean;
    entryType: EntryType;
    meetPlacement: number;
    meetPoints: number;
    dpcLeg: boolean;
    birthdate: string
    AOMEarned: number
}

export type MeetResult = {
    dogs: Record<string, DogResults>
    programs: Program[]
}

export function calculateAom(results: MeetResult): MeetResult {
    const newResults = { dogs: { ...results.dogs }, programs: [...results.programs] }
    for (const cwaNumber in newResults.dogs) {
        newResults.dogs[cwaNumber] = { ...newResults.dogs[cwaNumber], AOMEarned: 0 }
    }
    for (const program of results.programs) {
        for (const race of program) {
            for (const result of race) {
                if (result.placement == "AOM" && !(results.dogs[result.cwaNumber].incident && results.dogs[result.cwaNumber].incident!.trim())) {
                    const dog = newResults.dogs[result.cwaNumber]
                    newResults.dogs[result.cwaNumber] = { ...dog, AOMEarned: (dog.AOMEarned || 0) + 0.5 }
                }
            }
        }
    }

    return newResults
}