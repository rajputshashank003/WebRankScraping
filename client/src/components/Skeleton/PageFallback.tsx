import Spinner from "../Spinner/Spinner";

// Suspense fallback while a lazy screen loads
export default function PageFallback() {
    return (
        <div className="grid min-h-screen place-items-center bg-canvas">
            <Spinner className="size-7 border-[3px] text-brand" />
        </div>
    );
}
