import { HydrationBoundary, dehydrate, QueryClient } from "@tanstack/react-query";
import { fetchCategories, fetchWorkshopLevels, fetchWorkshops } from "@/lib/api/services";
import WorkshopsPageClient from "./_WorkshopsPageClient";

// Server-prefetch the default catalog view (same query keys/defaults the
// client uses) so first paint has data instead of a client waterfall.
// Prefetch failures degrade to the client's existing loading/empty states.
export default async function WorkshopsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
  });

  const defaultParams = { page: 1, limit: 9, sort: "-createdAt" };

  await Promise.all([
    queryClient.prefetchQuery({ queryKey: ["public-categories"], queryFn: fetchCategories }),
    queryClient.prefetchQuery({ queryKey: ["public-levels"], queryFn: fetchWorkshopLevels }),
    queryClient.prefetchQuery({
      queryKey: ["public-workshops", defaultParams],
      queryFn: () => fetchWorkshops(defaultParams),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <WorkshopsPageClient />
    </HydrationBoundary>
  );
}
