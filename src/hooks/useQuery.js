import { useSearchParams } from "next/navigation";

// window params passed by the main process (?id=…&name=…&color=…); needs a <Suspense> above it
const useQuery = () => Object.fromEntries(useSearchParams().entries());

export default useQuery;
