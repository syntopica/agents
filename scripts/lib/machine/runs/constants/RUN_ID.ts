// What createRunId writes; pruning never touches anything else in the folder.
export const RUN_ID = /^\d{4}(?:-\d{2}){2}T\d{2}(?:-\d{2}){2}-[\da-z]+$/
