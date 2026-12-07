import times from "lodash/times";
import AppHeader from "../../../components/AppHeader/AppHeader";
import Shimmer from "../../../components/Skeleton/Shimmer";

export default function DetailSkeleton() {
    return (
        <div className="min-h-screen bg-canvas">
            <AppHeader />
            <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <Shimmer className="h-4 w-28" />
                <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row">
                    <div className="space-y-3">
                        <Shimmer className="h-9 w-72" />
                        <Shimmer className="h-4 w-96 max-w-full" />
                    </div>
                    <div className="flex gap-2">
                        {times(3, (i) => <Shimmer key={i} className="h-11 w-32" />)}
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {times(4, (i) => <Shimmer key={i} className="h-28 rounded-3xl" />)}
                </div>
                <Shimmer className="mt-6 h-96 rounded-3xl" />
            </main>
        </div>
    );
}
